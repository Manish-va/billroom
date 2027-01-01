import argparse
import base64
import binascii
from contextlib import closing
from datetime import date
from decimal import Decimal, InvalidOperation
import hashlib
import hmac
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import ipaddress
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import sys
from threading import BoundedSemaphore, Thread
import time
from urllib.parse import quote, urlsplit
from urllib.error import URLError

from receipt_reader import ReceiptReaderError, extract_receipt
from purchase_exports import ExportError, MAX_PURCHASES, write_excel, write_payment_pdf
from cloud_storage import ObjectStorage, PostgresDatabase
import workspaces


ROOT = Path(__file__).resolve().parent
for dependency_folder in ("deps", "cloud-deps", "export-deps"):
    local_dependencies = ROOT / ".billroom" / dependency_folder
    if local_dependencies.is_dir():
        sys.path.insert(0, str(local_dependencies))
STATIC = {"/": ("index.html", "text/html"), "/index.html": ("index.html", "text/html"),
          "/styles.css": ("styles.css", "text/css"), "/app.js": ("app.js", "text/javascript"),
          "/attachment-images.js": ("attachment-images.js", "text/javascript"),
          "/receive.js": ("receive.js", "text/javascript"),
          "/receipt_scan.mjs": ("receipt_scan.mjs", "text/javascript")}
RECEIPT_ASSETS = ROOT / "receipt-assets"
RECEIPT_ASSET_TYPES = {".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
                       ".gz": "application/gzip", ".ttf": "font/ttf", ".pfb": "application/octet-stream"}
COOKIE = "billroom_session"
SESSION_SECONDS = 7 * 24 * 3600
WORKSPACE_RETENTION = 30 * 24 * 3600
FILE_LIMIT = 8 * 1024 * 1024
BODY_LIMIT = 40 * 1024 * 1024
TRANSFER_SECONDS = 10 * 60
TRANSFER_COUNTS = 5
TRANSFER_BYTES = 24 * 1024 * 1024
TRANSFER_LABELS = {"bill": "Bill images or PDFs", "product": "Product photos",
                   "payment": "Payment receipt images or PDFs"}
AUTH_SLOTS = BoundedSemaphore(3)
RESET_MAIL_SLOTS = BoundedSemaphore(3)
EXPORT_SLOT = BoundedSemaphore(1)
IMAGE_PREVIEW_SLOT = BoundedSemaphore(1)
FILE_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif",
              "image/avif", "image/heic", "image/heif", "image/bmp", "image/tiff"}
SAFE_ID = re.compile(r"[-a-zA-Z0-9_]{1,80}\Z")

SCHEMA = """
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    salt TEXT NOT NULL, password TEXT NOT NULL, owner INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
    expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invites (
    token TEXT PRIMARY KEY, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY, draft INTEGER NOT NULL, body TEXT NOT NULL,
    author INTEGER NOT NULL REFERENCES users(id), editor INTEGER REFERENCES users(id),
    revision INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY, record_id TEXT NOT NULL REFERENCES records(id),
    name TEXT NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS attachment_record ON attachments(record_id);
CREATE TABLE IF NOT EXISTS transfers (
    token TEXT PRIMARY KEY, session TEXT NOT NULL, kind TEXT NOT NULL,
    expires INTEGER NOT NULL, uploaded INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS transfer_files (
    id INTEGER PRIMARY KEY, token TEXT NOT NULL REFERENCES transfers(token) ON DELETE CASCADE,
    name TEXT NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS transfer_file_token ON transfer_files(token);
CREATE TABLE IF NOT EXISTS storage_cleanup (
    id TEXT PRIMARY KEY
);
"""


class Problem(Exception):
    def __init__(self, status, message, code=None):
        self.status = status
        self.message = message
        self.code = code


def database(path):
    if isinstance(path, str):
        return PostgresDatabase(path)
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def password_hash(password, salt):
    if not AUTH_SLOTS.acquire(blocking=False):
        raise Problem(429, "Sign-in is busy. Try again in a moment.")
    try:
        return hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=32768, r=8, p=1,
                              maxmem=64 * 1024 * 1024).hex()
    finally:
        AUTH_SLOTS.release()


def text(value, limit=160):
    if not isinstance(value, str) or len(value) > limit:
        raise Problem(400, "A text field contains an invalid value or is too long.")
    return value.strip()


def entries(value, limit):
    if not isinstance(value, list) or len(value) > limit or any(not isinstance(item, dict) for item in value):
        raise Problem(400, "A list contains invalid entries or exceeds its limit.")
    return value


def decimal(value, minimum="0", required=False):
    value = text(value, 32)
    if not value and not required:
        return ""
    try:
        number = Decimal(value)
    except InvalidOperation:
        number = Decimal("NaN")
    if not number.is_finite() or not Decimal(minimum) <= number <= Decimal("999999999"):
        raise Problem(400, "Check the quantity and amount fields.")
    if Decimal(minimum) != Decimal("0.001") and number != number.quantize(Decimal("0.01")):
        raise Problem(400, "Amounts can have up to two decimal places.")
    return value


def date_value(value):
    value = text(value, 10)
    if value:
        try:
            if date.fromisoformat(value).isoformat() != value:
                raise ValueError
        except ValueError:
            raise Problem(400, "Enter a valid date.")
    return value


def decode_file(file):
    name = text(file.get("name", ""), 255)
    mime = text(file.get("type", ""), 40)
    data = file.get("data")
    if not name or mime not in FILE_TYPES or not isinstance(data, str):
        raise Problem(400, "Choose a PDF or supported image file.")
    try:
        blob = base64.b64decode(data, validate=True)
    except (ValueError, binascii.Error):
        raise Problem(400, "An attachment could not be read.")
    if not blob or len(blob) > FILE_LIMIT:
        raise Problem(413, "Each attachment must be between 1 byte and 8 MB.")
    if mime == "application/pdf" and not blob.startswith(b"%PDF-"):
        raise Problem(400, "The selected PDF has an invalid file header.")
    return name, mime, blob


def record_json(row, viewer_id, allow_edit=True):
    body = json.loads(row["body"])
    body.setdefault("reimbursementStatus", "not_reimbursed")
    own = allow_edit and row["author"] == viewer_id
    body.update(id=row["id"], revision=row["revision"], addedBy=row["author_name"],
                editedBy=row["editor_name"], canEdit=own, canDelete=own)
    return body


class BillroomHandler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(20)

    def respond(self, status, content, mime, headers=(), cache="no-store"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", cache)
        for key, value in headers:
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(content)

    def json_response(self, status, data, headers=()):
        self.respond(status, json.dumps(data).encode(), "application/json; charset=utf-8", headers)

    def read_json(self):
        if self.headers.get("X-Billroom-Request") != "1" or self.headers.get_content_type() != "application/json":
            raise Problem(415, "Expected a Billroom JSON request.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise Problem(400, "Invalid request length.")
        if not 0 < size <= BODY_LIMIT:
            raise Problem(413, "Choose fewer or smaller attachments.")
        try:
            body = json.loads(self.rfile.read(size))
        except (ValueError, UnicodeError):
            raise Problem(400, "Invalid JSON request.")
        if not isinstance(body, dict):
            raise Problem(400, "The request must contain a JSON object.")
        return body

    def token(self):
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        return cookie[COOKIE].value if COOKIE in cookie else ""

    def session_cookie(self, token="", age=0):
        secure = "; Secure" if self.server.secure_cookie else ""
        return ("Set-Cookie", f"{COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}{secure}")

    def current_user(self, db):
        return db.execute("""
            SELECT users.* FROM users JOIN sessions ON sessions.user_id = users.id
            WHERE sessions.token = ? AND sessions.expires > ?
        """, (digest(self.token()), int(time.time()))).fetchone()

    def create_session(self, db, user_id):
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        db.execute("DELETE FROM sessions WHERE expires <= ? OR token = ?", (now, digest(self.token())))
        db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (digest(token), user_id, now + SESSION_SECONDS))
        return self.session_cookie(token, SESSION_SECONDS)

    def register(self, db, body):
        name = text(body.get("name", ""), 80)
        email = workspaces.normalize_email(text(body.get("email", ""), 160))
        password = body.get("password", "")
        invite = text(body.get("invite", ""), 100)
        if not name or not email:
            raise Problem(400, "Enter your name and a valid email.")
        if not isinstance(password, str) or not 12 <= len(password) <= 160:
            raise Problem(400, "Use a password between 12 and 160 characters.")
        now = int(time.time())
        salt = secrets.token_hex(16)
        hashed = password_hash(password, salt)
        cookie = None
        workspace_id = ""
        with db:
            db.execute("BEGIN IMMEDIATE")
            first = not db.execute("SELECT 1 FROM users LIMIT 1").fetchone()
            if first and self.server.setup_token:
                setup_token = text(body.get("setupToken", ""), 160)
                if not hmac.compare_digest(setup_token.encode(), self.server.setup_token.encode()):
                    raise Problem(403, "Enter the workspace setup code from the deployment settings.")
            if self.consume_email_code(db, body, email, "signup"):
                if db.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
                    raise Problem(409, "That email already has an account. Sign in to continue.")
                new_user = db.execute("""
                    INSERT INTO users (name, email, salt, password, owner) VALUES (?, ?, ?, ?, ?) RETURNING id
                """, (name, email, salt, hashed, int(first))).fetchone()
                user_id = new_user["id"]
                workspaces.note_verified_email(db, user_id, email)
                workspaces.add_personal_workspace(db, user_id)
                if first:
                    db.execute("UPDATE workspaces SET owner_id = ? WHERE id = 'robotics'", (user_id,))
                    workspaces.add_member(db, "robotics", user_id)
                if invite:
                    workspace_id = self.claim_invite(db, invite, email, user_id, now)
                cookie = self.create_session(db, user_id)
        if not cookie:
            raise Problem(400, "The verification code is incorrect or expired. Request a new code if needed.")
        self.json_response(201, {"ok": True, "workspace": workspace_id}, (cookie,))

    def send_code(self, db, email, purpose):
        if not email:
            raise Problem(400, "Enter a valid email address.")
        if not workspaces.mail_configured():
            raise Problem(503, "Verification email is unavailable until the email sender is configured.")
        challenge, code = workspaces.prepare_code(db, email, purpose)
        if not challenge:
            raise Problem(429, "Too many email code requests. Wait before trying again.")
        try:
            workspaces.send_email_code(email, code)
        except (OSError, ValueError):
            with db:
                db.execute("DELETE FROM email_codes WHERE challenge = ?", (challenge,))
            raise Problem(502, "Could not send the verification email. Try again in a minute.") from None
        self.json_response(200, {"challenge": challenge})

    def consume_email_code(self, db, body, email, purpose):
        challenge = text(body.get("challenge", ""), 80)
        code = text(body.get("otp", ""), 16)
        return bool(workspaces.mail_configured() and re.fullmatch(r"[0-9]{6}", code) and
                    workspaces.consume_code(db, challenge, code, email, purpose))

    def request_password_reset(self, db, body):
        email = workspaces.normalize_email(text(body.get("email", ""), 160))
        if not email:
            raise Problem(400, "Enter a valid email address.")
        if not workspaces.mail_configured():
            raise Problem(503, "Password reset email is unavailable until the email sender is configured.")
        challenge, code = workspaces.prepare_code(db, email, "password-reset")
        account = db.execute("SELECT id, email FROM users WHERE email = ?", (email,)).fetchone()
        if code and account and workspaces.verified_email(db, account) and RESET_MAIL_SLOTS.acquire(blocking=False):
            def deliver():
                try:
                    workspaces.send_email(email, "Reset your Billroom password",
                                          f"Your password reset code is {code}. It expires in 10 minutes. "
                                          "If you did not request a reset, you can ignore this message.")
                except (OSError, ValueError):
                    self.log_error("Could not deliver a password reset email")
                finally:
                    RESET_MAIL_SLOTS.release()
            Thread(target=deliver, daemon=True).start()
        self.json_response(200, {"challenge": challenge or secrets.token_urlsafe(24)})

    def reset_password(self, db, body):
        email = workspaces.normalize_email(text(body.get("email", ""), 160))
        password = body.get("password")
        if not isinstance(password, str) or not 12 <= len(password) <= 160:
            raise Problem(400, "Use a password between 12 and 160 characters.")
        if body.get("confirmPassword") != password:
            raise Problem(400, "The passwords do not match.")
        changed = False
        with db:
            db.execute("BEGIN IMMEDIATE")
            account = db.execute("SELECT id, email FROM users WHERE email = ?", (email,)).fetchone()
            valid = self.consume_email_code(db, body, email, "password-reset")
            if valid and account and workspaces.verified_email(db, account):
                salt = secrets.token_hex(16)
                hashed = password_hash(password, salt)
                db.execute("UPDATE users SET salt = ?, password = ? WHERE id = ?", (salt, hashed, account["id"]))
                db.execute("DELETE FROM email_codes WHERE email = ? AND purpose = 'password-reset'", (email,))
                db.execute("DELETE FROM transfers WHERE session IN (SELECT token FROM sessions WHERE user_id = ?)",
                           (account["id"],))
                db.execute("DELETE FROM sessions WHERE user_id = ?", (account["id"],))
                changed = True
        if not changed:
            raise Problem(400, "The reset code is incorrect or expired. Request a new code if needed.")
        self.json_response(200, {"ok": True})

    def verify_existing_email(self, db, body, user):
        self.require_current_password(body, user)
        with db:
            db.execute("BEGIN IMMEDIATE")
            latest = self.current_user(db)
            if not latest or latest["id"] != user["id"] or latest["password"] != user["password"]:
                raise Problem(403, "Sign in again before verifying your email.")
            verified = self.consume_email_code(db, body, user["email"], "account")
            if verified:
                workspaces.note_verified_email(db, user["id"], user["email"])
        if not verified:
            raise Problem(400, "The verification code is incorrect or expired. Request a new code if needed.")
        self.state(db, user)

    def require_current_password(self, body, user):
        password = body.get("currentPassword")
        if not isinstance(password, str) or not 12 <= len(password) <= 160 or not hmac.compare_digest(
                password_hash(password, user["salt"]), user["password"]):
            raise Problem(403, "Enter your current Billroom password to verify this email.")

    def claim_invite(self, db, code, email, user_id, now):
        invite = db.execute("""DELETE FROM workspace_invites
            WHERE token = ? AND email = ? AND expires > ?
              AND workspace_id NOT IN (SELECT workspace_id FROM workspace_trash)
            RETURNING workspace_id""",
                            (digest(code), email, now)).fetchone()
        if not invite:
            raise Problem(403, "This invite has expired or was issued to a different email.")
        workspaces.add_member(db, invite["workspace_id"], user_id)
        return invite["workspace_id"]

    def workspace_context(self, db, user, requested=""):
        available = workspaces.memberships(db, user["id"])
        current = (next((item for item in available if item["id"] == requested), None) if requested else
                   next((item for item in available if item["purge_after"] is None), None))
        if not current:
            raise Problem(403, "You do not have access to this workspace.", "workspace_unavailable")
        return current

    def require_active_workspace(self, db):
        workspace = db.execute("""SELECT purge_after FROM workspaces LEFT JOIN workspace_trash
            ON workspace_trash.workspace_id = workspaces.id WHERE workspaces.id = ?""", (self.workspace["id"],)).fetchone()
        if not workspace:
            raise Problem(403, "You do not have access to this workspace.", "workspace_unavailable")
        if workspace["purge_after"] is not None:
            raise Problem(409, "This workspace is in Trash. The creator can restore it before making changes.")

    def change_workspace_trash(self, db, user, body, restore):
        workspace_id = text(body.get("id", ""), 80)
        if not SAFE_ID.fullmatch(workspace_id):
            raise Problem(400, "Choose a workspace.")
        with db:
            db.execute("BEGIN IMMEDIATE")
            now = int(time.time())
            workspace = self.workspace_context(db, user, workspace_id)
            if workspace["kind"] != "shared" or workspace["owner_id"] != user["id"]:
                raise Problem(403, "Only the shared workspace creator can move it to Trash or restore it.")
            if restore:
                db.execute("DELETE FROM workspace_trash WHERE workspace_id = ? AND purge_after > ?",
                           (workspace_id, now))
            elif workspace["purge_after"] is None:
                db.execute("INSERT INTO workspace_trash VALUES (?, ?)", (workspace_id, now + WORKSPACE_RETENTION))
                db.execute("DELETE FROM transfers WHERE token IN (SELECT token FROM workspace_transfers WHERE workspace_id = ?)",
                           (workspace_id,))
        next_workspace = workspace_id if restore else (
            f"personal-{user['id']}" if self.workspace["id"] == workspace_id else self.workspace["id"]
        )
        self.workspace = self.workspace_context(db, user, next_workspace)
        self.state(db, user)

    def login(self, db, body):
        email = text(body.get("email", ""), 160).lower()
        password = body.get("password", "")
        if not isinstance(password, str) or len(password) > 160:
            raise Problem(400, "Enter your email and password.")
        user = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        hashed = password_hash(password, user["salt"] if user else "0" * 32)
        if not user or not hmac.compare_digest(hashed, user["password"]):
            raise Problem(401, "Email or password is incorrect.")
        with db:
            db.execute("BEGIN IMMEDIATE")
            current = db.execute("SELECT password FROM users WHERE id = ?", (user["id"],)).fetchone()
            if not current or not hmac.compare_digest(user["password"], current["password"]):
                raise Problem(401, "Email or password is incorrect.")
            cookie = self.create_session(db, user["id"])
        self.json_response(200, {"ok": True}, (cookie,))

    def state(self, db, user):
        if user is None:
            first = not db.execute("SELECT 1 FROM users LIMIT 1").fetchone()
            self.json_response(200, {"user": None, "first": first,
                                     "setupRequired": bool(first and self.server.setup_token),
                                     "emailConfigured": workspaces.mail_configured()})
            return
        workspace = self.workspace_context(db, user, self.workspace["id"])
        editable = workspace["purge_after"] is None
        records = db.execute("""
            SELECT records.*, author.name author_name, editor.name editor_name FROM records
            JOIN workspace_records ON record_id = records.id
            JOIN workspaces ON workspaces.id = workspace_records.workspace_id
            LEFT JOIN workspace_trash ON workspace_trash.workspace_id = workspaces.id
            JOIN users author ON author.id = records.author
            LEFT JOIN users editor ON editor.id = records.editor
            WHERE workspaces.id = ? AND (draft = 0 OR records.author = ?)
              AND (purge_after IS NULL OR (workspaces.owner_id = ? AND purge_after > ?))
            ORDER BY updated DESC, records.id DESC
        """, (workspace["id"], user["id"], user["id"], int(time.time()))).fetchall()
        self.json_response(200, {
            "user": {"name": user["name"], "email": user["email"], "verified": workspaces.verified_email(db, user)},
            "workspace": workspace["id"],
            "workspaces": [{"id": item["id"], "name": item["name"], "kind": item["kind"],
                            "owner": item["owner_id"] == user["id"], "purgeAfter": item["purge_after"]}
                           for item in workspaces.memberships(db, user["id"])],
            "emailConfigured": workspaces.mail_configured(),
            "purchases": [record_json(row, user["id"], editable) for row in records if not row["draft"]],
            "drafts": [record_json(row, user["id"], editable) for row in records if row["draft"]],
            "scanner": bool(os.environ.get("OPENAI_API_KEY")),
            "release": os.environ.get("RENDER_GIT_COMMIT"),
        })

    def create_transfer(self, db, body):
        kind = text(body.get("kind", ""), 16)
        if kind not in TRANSFER_LABELS:
            raise Problem(400, "Choose an attachment type.")
        origin = self.server.transfer_origin
        if not origin:
            raise Problem(503, "Phone uploads need a shared Billroom address. See the setup guide for local Wi-Fi or HTTPS.")
        try:
            import qrcode
            from qrcode.image.svg import SvgPathFillImage
        except ImportError:
            raise Problem(503, "Install the QR dependency from requirements.txt and restart Billroom.")
        token = secrets.token_urlsafe(24)
        url = f"{origin}/receive/{token}"
        expires = int(time.time()) + TRANSFER_SECONDS
        qr = qrcode.make(url, image_factory=SvgPathFillImage)
        image = io.BytesIO()
        qr.save(image)
        owner = digest(self.token())
        with db:
            db.execute("BEGIN IMMEDIATE")
            self.require_active_workspace(db)
            db.execute("DELETE FROM transfers WHERE expires <= ?", (int(time.time()),))
            count = db.execute(
                "SELECT COUNT(*) AS active_count FROM transfers WHERE session = ?", (owner,)
            ).fetchone()["active_count"]
            if count >= 10:
                raise Problem(429, "Too many active upload links. Close an existing transfer or wait for it to expire.")
            db.execute("INSERT INTO transfers (token, session, kind, expires) VALUES (?, ?, ?, ?)",
                       (digest(token), owner, kind, expires))
            db.execute("INSERT INTO workspace_transfers (token, workspace_id) VALUES (?, ?)",
                       (digest(token), self.workspace["id"]))
        self.json_response(201, {"token": token, "url": url, "expires": expires,
                                 "qr": base64.b64encode(image.getvalue()).decode()})

    def find_transfer(self, db, token, owned=False):
        row = db.execute("SELECT * FROM transfers WHERE token = ? AND expires > ?",
                         (digest(token), int(time.time()))).fetchone()
        if not row or (owned and row["session"] != digest(self.token())):
            raise Problem(404, "This upload link has expired or was cancelled.")
        return row

    def transfer_guest(self, db, path, method, body):
        token = path.removeprefix("/api/receive/")
        row = self.find_transfer(db, token)
        if row["uploaded"]:
            raise Problem(409, "This link has already received its files.")
        if method == "GET":
            return self.json_response(200, {"label": TRANSFER_LABELS[row["kind"]],
                                            "imagesOnly": row["kind"] == "product"})
        files = entries(body.get("files"), TRANSFER_COUNTS)
        if not files:
            raise Problem(400, "Choose at least one image or PDF.")
        blobs = [decode_file(file) for file in files]
        if sum(len(blob) for _, _, blob in blobs) > TRANSFER_BYTES:
            raise Problem(413, "A batch can contain up to 24 MB of files.")
        if row["kind"] == "product" and any(not mime.startswith("image/") for _, mime, _ in blobs):
            raise Problem(400, "This link accepts product photos only.")
        with db:
            db.execute("BEGIN IMMEDIATE")
            row = self.find_transfer(db, token)
            if row["uploaded"]:
                raise Problem(409, "This link has already received its files.")
            db.executemany("INSERT INTO transfer_files (token, name, mime, data) VALUES (?, ?, ?, ?)",
                           [(row["token"], name, mime, blob) for name, mime, blob in blobs])
            db.execute("UPDATE transfers SET uploaded = 1 WHERE token = ?", (row["token"],))
        return self.json_response(201, {"received": len(blobs)})

    def transfer_owner(self, db, token, method):
        row = self.find_transfer(db, token, owned=True)
        if not db.execute("SELECT 1 FROM workspace_transfers WHERE token = ? AND workspace_id = ?",
                          (row["token"], self.workspace["id"])).fetchone():
            raise Problem(404, "This upload link has expired or was cancelled.")
        if method == "POST":
            with db:
                db.execute("DELETE FROM transfers WHERE token = ?", (row["token"],))
            return self.json_response(200, {"ok": True})
        files = []
        if row["uploaded"]:
            for file in db.execute("SELECT name, mime, data FROM transfer_files WHERE token = ? ORDER BY id", (row["token"],)):
                files.append({"name": file["name"], "type": file["mime"],
                              "data": base64.b64encode(file["data"]).decode()})
        return self.json_response(200, {"files": files})

    def save_record(self, db, user, payload):
        record_id = text(payload.get("id", ""), 80)
        if not SAFE_ID.fullmatch(record_id):
            raise Problem(400, "Invalid purchase ID.")
        draft = payload.get("draft") is True
        record = payload.get("record")
        if not isinstance(record, dict):
            raise Problem(400, "Missing purchase details.")
        items = entries(record.get("items"), 150)
        if not items:
            raise Problem(400, "Add at least one product.")
        payments = entries(record.get("payments"), 100)
        present_files = set()
        incoming_files = []
        storage = self.server.storage
        with db:
            db.execute("BEGIN IMMEDIATE")
            self.require_active_workspace(db)
            existing = db.execute("""SELECT records.*, workspace_id FROM records
                JOIN workspace_records ON record_id = records.id WHERE records.id = ?""", (record_id,)).fetchone()
            if existing and (existing["workspace_id"] != self.workspace["id"] or existing["author"] != user["id"]):
                raise Problem(403, "Only the creator can edit this purchase in its workspace.")
            revision = existing["revision"] if existing else 0
            if payload.get("revision") != revision or (existing and not existing["draft"] and draft):
                raise Problem(409, "This purchase was updated elsewhere. Refresh before making changes.")
            if not existing:
                db.execute("INSERT INTO records VALUES (?, ?, '{}', ?, NULL, 0, ?)",
                           (record_id, int(draft), user["id"], int(time.time())))
                db.execute("INSERT INTO workspace_records (record_id, workspace_id) VALUES (?, ?)",
                           (record_id, self.workspace["id"]))

            def attachments(files):
                output = []
                for file in entries(files, 20):
                    file_id = file.get("id")
                    if file_id:
                        data = db.execute("SELECT id, name, mime FROM attachments WHERE id = ? AND record_id = ?",
                                          (text(file_id, 80), record_id)).fetchone()
                        if not data:
                            raise Problem(400, "An attachment no longer belongs to this record.")
                        name, mime = data["name"], data["mime"]
                    else:
                        name, mime, blob = decode_file(file)
                        file_id = secrets.token_hex(20)
                        db.execute("INSERT INTO attachments VALUES (?, ?, ?, ?, ?)",
                                   (file_id, record_id, name, mime, b"" if storage else blob))
                        if storage:
                            incoming_files.append((file_id, mime, blob))
                    present_files.add(file_id)
                    output.append({"id": file_id, "name": name, "type": mime})
                return output

            clean = {
                "shop": text(record.get("shop", "")),
                "date": date_value(record.get("date", "")),
                "reference": text(record.get("reference", "")),
                "notes": text(record.get("notes", ""), 5000),
                "total": decimal(record.get("total", "")),
                "reimbursementStatus": "reimbursed" if record.get("reimbursementStatus") == "reimbursed" else "not_reimbursed",
                "paymentOverride": record["paymentOverride"] if record.get("paymentOverride") in ("paid", "unpaid", "paid_default") else "",
                "bills": attachments(record.get("bills", [])),
                "items": [{
                    "name": text(item.get("name", "")),
                    "quantity": decimal(item.get("quantity", ""), "0.001", required=not draft),
                    "unit": text(item.get("unit", "")),
                    "price": decimal(item.get("price", "")),
                    "kind": item["kind"] if item.get("kind") in ("product", "service") else "unknown",
                    "photos": attachments(item.get("photos", [])),
                } for item in items],
                "payments": [{
                    "amount": decimal(payment.get("amount", ""), "0.01"),
                    "date": date_value(payment.get("date", "")),
                    "method": text(payment.get("method", "")),
                    "reference": text(payment.get("reference", "")),
                    "reviewRequired": payment.get("reviewRequired") is True,
                    "receiptStatus": payment["receiptStatus"] if payment.get("receiptStatus") in
                    ("successful", "pending", "failed", "not_payment", "unreadable") else "",
                    "receipts": attachments(payment.get("receipts", [])),
                } for payment in payments],
            }
            if not draft and any(not item["name"] for item in clean["items"]):
                raise Problem(400, "Each product needs a name.")
            if draft and record.get("scan") in ("sample", "upload", "live"):
                clean["scan"] = record["scan"]
            old_files = db.execute("SELECT id FROM attachments WHERE record_id = ?", (record_id,)).fetchall()
            removed = [(file["id"],) for file in old_files if file["id"] not in present_files]
            db.executemany("DELETE FROM attachments WHERE id = ?", removed)
            if storage:
                db.executemany("INSERT INTO storage_cleanup (id) VALUES (?) ON CONFLICT DO NOTHING", removed)
            editor = user["id"] if existing and not existing["draft"] else None
            db.execute("""UPDATE records SET draft = ?, body = ?, revision = ?, updated = ?, editor = ?
                          WHERE id = ?""",
                       (int(draft), json.dumps(clean), revision + 1, time.time_ns(), editor, record_id))
            if incoming_files:
                uploaded = []
                try:
                    for file_id, mime, blob in incoming_files:
                        uploaded.append(file_id)
                        storage.upload(file_id, mime, blob)
                except Exception:
                    for file_id in uploaded:
                        try:
                            storage.delete(file_id)
                        except Exception:
                            self.log_error("Could not clean up an unfinished file upload")
                    raise Problem(502, "File storage could not save this attachment. Try again.")
        self.state(db, user)

    def delete_record(self, db, user, payload):
        record_id = text(payload.get("id", ""), 80)
        if not SAFE_ID.fullmatch(record_id):
            raise Problem(400, "Invalid purchase ID.")
        with db:
            db.execute("BEGIN IMMEDIATE")
            self.require_active_workspace(db)
            record = db.execute("""SELECT author, revision FROM records JOIN workspace_records ON record_id = id
                WHERE id = ? AND workspace_id = ?""", (record_id, self.workspace["id"])).fetchone()
            if record:
                if record["author"] != user["id"]:
                    raise Problem(403, "Only the purchase creator can delete it.")
                if payload.get("revision") != record["revision"]:
                    raise Problem(409, "This purchase changed. Refresh before deleting it.")
                if self.server.storage:
                    db.execute("""
                        INSERT INTO storage_cleanup (id)
                        SELECT id FROM attachments WHERE record_id = ?
                        ON CONFLICT (id) DO NOTHING
                    """, (record_id,))
                db.execute("DELETE FROM attachments WHERE record_id = ?", (record_id,))
                db.execute("DELETE FROM records WHERE id = ?", (record_id,))
        self.state(db, user)

    def export_purchases(self, db, user, body):
        ids = body.get("ids")
        if (not isinstance(ids, list) or not 1 <= len(ids) <= MAX_PURCHASES or
                any(not isinstance(value, str) or not SAFE_ID.fullmatch(value) for value in ids)):
            raise Problem(400, f"Select between 1 and {MAX_PURCHASES} saved purchases to export.")
        format_type = body.get("format")
        if format_type not in ("xlsx", "pdf"):
            raise Problem(400, "Choose Excel or PDF for the export.")
        ids = list(dict.fromkeys(ids))
        placeholders = ",".join("?" for _ in ids)
        records = db.execute(f"""
            SELECT records.*, author.name author_name, editor.name editor_name
            FROM records JOIN users author ON author.id = records.author
            LEFT JOIN users editor ON editor.id = records.editor
            JOIN workspace_records ON record_id = records.id
            JOIN workspaces ON workspaces.id = workspace_records.workspace_id
            LEFT JOIN workspace_trash ON workspace_trash.workspace_id = workspaces.id
            WHERE workspaces.id = ? AND records.draft = 0 AND records.id IN ({placeholders})
              AND (purge_after IS NULL OR (workspaces.owner_id = ? AND purge_after > ?))
            ORDER BY records.updated DESC, records.id DESC
        """, [self.workspace["id"], *ids, user["id"], int(time.time())]).fetchall()
        if len(records) != len(ids):
            raise Problem(409, "Some selected purchases are unavailable. Refresh and select them again.")
        purchases = [record_json(row, user["id"]) for row in records]

        def load_proof(record_id, file_id):
            file = db.execute("SELECT mime, data FROM attachments WHERE id = ? AND record_id = ?",
                              (file_id, record_id)).fetchone()
            if not file:
                raise OSError("Missing payment attachment")
            data = self.server.storage.read(file_id) if self.server.storage else file["data"]
            return data, file["mime"]

        if not EXPORT_SLOT.acquire(blocking=False):
            raise Problem(429, "Another export is running. Try again in a moment.")
        try:
            if format_type == "xlsx":
                content = write_excel(purchases)
                mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                filename = "billroom-purchases.xlsx"
            else:
                content = write_payment_pdf(purchases, load_proof)
                mime = "application/pdf"
                filename = "billroom-payments.pdf"
        except ExportError as error:
            raise Problem(400, str(error)) from None
        finally:
            EXPORT_SLOT.release()
        self.respond(200, content, mime, (("Content-Disposition", f'attachment; filename="{filename}"'),))

    def preview_image(self, body):
        _, mime, blob = decode_file(body)
        if mime not in {"image/heic", "image/heif", "image/tiff"}:
            raise Problem(400, "This image type does not need a converted preview.")
        if not IMAGE_PREVIEW_SLOT.acquire(blocking=False):
            raise Problem(429, "Another image preview is being prepared. Try again in a moment.")
        try:
            from PIL import Image, ImageOps
            from pillow_heif import register_heif_opener

            register_heif_opener()
            try:
                with Image.open(io.BytesIO(blob), formats=["HEIF", "TIFF"]) as source:
                    if source.width * source.height > 40_000_000:
                        raise Problem(400, "This image is too large to preview.")
                    image = ImageOps.exif_transpose(source)
                    image.thumbnail((3000, 3000), Image.Resampling.LANCZOS)
                    if "A" in image.getbands() or "transparency" in image.info:
                        alpha = image.convert("RGBA")
                        background = Image.new("RGB", image.size, "white")
                        background.paste(alpha, mask=alpha.getchannel("A"))
                        image = background
                    output = io.BytesIO()
                    image.convert("RGB").save(output, format="JPEG", quality=92)
            except (OSError, ValueError, Image.DecompressionBombError):
                raise Problem(400, "This image could not be previewed.") from None
        except ImportError:
            raise Problem(503, "Image preview conversion is unavailable.") from None
        finally:
            IMAGE_PREVIEW_SLOT.release()
        self.respond(200, output.getvalue(), "image/jpeg")

    def handle_route(self, method):
        host = self.headers.get("Host", "").lower()
        if host not in self.server.allowed_hosts:
            raise Problem(403, "Unrecognized host.")
        path = urlsplit(self.path).path
        if method == "GET" and path == "/health" and not self.server.upload_only:
            return self.json_response(200, {"ok": True})
        guest_page = path.startswith("/receive/")
        guest_assets = {"/styles.css", "/receive.js", "/attachment-images.js"}
        guest_api = path.startswith("/api/receive/")
        if self.server.upload_only and not (guest_page or path in guest_assets or guest_api):
            raise Problem(404, "This address is for receipt uploads.")
        if method == "GET" and path.startswith("/receipt-assets/"):
            asset = (RECEIPT_ASSETS / path.removeprefix("/receipt-assets/")).resolve()
            mime = RECEIPT_ASSET_TYPES.get(asset.suffix)
            if not asset.is_relative_to(RECEIPT_ASSETS) or not mime or not asset.is_file():
                raise Problem(404, "Receipt reader asset not found.")
            return self.respond(200, asset.read_bytes(), mime, cache="public, max-age=86400")
        if method == "GET" and (path in STATIC or guest_page):
            name, mime = ("receive.html", "text/html") if guest_page else STATIC[path]
            self.respond(200, (ROOT / name).read_bytes(), mime + "; charset=utf-8")
            return
        if not path.startswith("/api/"):
            raise Problem(404, "Page not found.")
        body = self.read_json() if method == "POST" else {}
        with closing(database(self.server.db_path)) as db:
            if guest_api:
                return self.transfer_guest(db, path, method, body)
            if method == "POST" and path == "/api/register":
                return self.register(db, body)
            if method == "POST" and path == "/api/register/code":
                return self.send_code(db, workspaces.normalize_email(text(body.get("email", ""), 160)), "signup")
            if method == "POST" and path == "/api/login":
                return self.login(db, body)
            if method == "POST" and path == "/api/password/code":
                return self.request_password_reset(db, body)
            if method == "POST" and path == "/api/password/reset":
                return self.reset_password(db, body)
            user = self.current_user(db)
            if method == "GET" and path == "/api/state" and not user:
                return self.state(db, user)
            if not user:
                raise Problem(401, "Sign in to continue.")
            self.workspace = self.workspace_context(db, user, self.headers.get("X-Billroom-Workspace", ""))
            if method == "GET" and path == "/api/state":
                return self.state(db, user)
            if method == "POST" and path in ("/api/workspaces/trash", "/api/workspaces/restore"):
                return self.change_workspace_trash(db, user, body, path.endswith("/restore"))
            if method == "POST" and path == "/api/workspaces/create":
                name = text(body.get("name", ""), 80)
                if not name:
                    raise Problem(400, "Enter a workspace name.")
                workspace_id = secrets.token_urlsafe(18)
                with db:
                    db.execute("BEGIN IMMEDIATE")
                    count = db.execute("SELECT COUNT(*) AS count FROM workspaces WHERE owner_id = ? AND kind = 'shared'",
                                       (user["id"],)).fetchone()["count"]
                    if count >= 20:
                        raise Problem(400, "You can own up to 20 shared workspaces.")
                    workspaces.create_workspace(db, workspace_id, name, user["id"], "shared")
                self.workspace = self.workspace_context(db, user, workspace_id)
                return self.state(db, user)
            if method == "POST" and path == "/api/account/email-code":
                return self.send_code(db, workspaces.normalize_email(user["email"]), "account")
            if method == "POST" and path == "/api/account/verify-email":
                return self.verify_existing_email(db, body, user)
            if method == "POST" and path == "/api/workspaces/join":
                code = text(body.get("invite", ""), 100)
                workspace_id = None
                if not workspaces.verified_email(db, user):
                    self.require_current_password(body, user)
                with db:
                    db.execute("BEGIN IMMEDIATE")
                    if not self.current_user(db):
                        raise Problem(403, "Sign in again before joining.")
                    if workspaces.verified_email(db, user) or self.consume_email_code(db, body, user["email"], "account"):
                        workspaces.note_verified_email(db, user["id"], user["email"])
                        workspace_id = self.claim_invite(db, code, user["email"], user["id"], int(time.time()))
                if not workspace_id:
                    raise Problem(400, "Verify your email with the code sent to your inbox before joining.")
                self.workspace = self.workspace_context(db, user, workspace_id)
                return self.state(db, user)
            if method == "POST" and path == "/api/transfers":
                return self.create_transfer(db, body)
            if path.startswith("/api/transfers/"):
                return self.transfer_owner(db, path.rsplit("/", 1)[-1], method)
            if method == "GET" and path.startswith("/api/files/"):
                file = db.execute("""
                    SELECT attachments.* FROM attachments JOIN records ON records.id = attachments.record_id
                    JOIN workspace_records ON workspace_records.record_id = records.id
                    JOIN workspaces ON workspaces.id = workspace_records.workspace_id
                    LEFT JOIN workspace_trash ON workspace_trash.workspace_id = workspaces.id
                    WHERE attachments.id = ? AND workspaces.id = ? AND (records.draft = 0 OR records.author = ?)
                      AND (purge_after IS NULL OR (workspaces.owner_id = ? AND purge_after > ?))
                """, (path.rsplit("/", 1)[-1], self.workspace["id"], user["id"], user["id"], int(time.time()))).fetchone()
                if not file:
                    raise Problem(404, "File not found.")
                disposition = "inline; filename*=UTF-8''" + quote(file["name"], safe="")
                try:
                    content = self.server.storage.read(file["id"]) if self.server.storage else file["data"]
                except Exception:
                    raise Problem(502, "File storage could not open this attachment.")
                return self.respond(200, content, file["mime"], (("Content-Disposition", disposition),))
            if method == "POST" and path == "/api/save":
                return self.save_record(db, user, body)
            if method == "POST" and path == "/api/delete":
                return self.delete_record(db, user, body)
            if method == "POST" and path == "/api/export":
                return self.export_purchases(db, user, body)
            if method == "POST" and path == "/api/preview-image":
                return self.preview_image(body)
            if method == "POST" and path == "/api/profile":
                name = text(body.get("name", ""), 80)
                if not name:
                    raise Problem(400, "Enter a display name.")
                with db:
                    db.execute("UPDATE users SET name = ? WHERE id = ?", (name, user["id"]))
                return self.state(db, self.current_user(db))
            if method == "POST" and path == "/api/invite":
                if self.workspace["owner_id"] != user["id"] or self.workspace["kind"] != "shared":
                    raise Problem(403, "Only a shared workspace owner can create an invite.")
                email = workspaces.normalize_email(text(body.get("email", ""), 160))
                if not email:
                    raise Problem(400, "Enter a valid email address for the invite.")
                code = secrets.token_urlsafe(18)
                token = digest(code)
                now = int(time.time())
                by_email = body.get("sendEmail") is True
                if by_email and (not workspaces.mail_configured() or not (self.server.transfer_origin or "").startswith("https://")):
                    raise Problem(503, "Email invites need a configured email sender and a public HTTPS Billroom address.")
                with db:
                    db.execute("BEGIN IMMEDIATE")
                    self.require_active_workspace(db)
                    if by_email and not workspaces.reserve_invite_email(db, token, user["id"], email, now):
                        raise Problem(429, "Too many email invites. You can still create a link to share.")
                    db.execute("DELETE FROM workspace_invites WHERE expires <= ? OR (workspace_id = ? AND email = ?)",
                               (now, self.workspace["id"], email))
                    db.execute("INSERT INTO workspace_invites VALUES (?, ?, ?, ?)", (token, self.workspace["id"], email, now + 24 * 3600))
                sent = False
                if by_email:
                    link = f"{self.server.transfer_origin}/#invite={code}"
                    try:
                        workspaces.send_email(email, "You're invited to a Billroom workspace",
                            f"{user['name']} invited you to join {self.workspace['name']} in Billroom.\n\n"
                            f"Open this link and sign in or create an account with {email}:\n{link}\n\n"
                            "This link works once and expires after 24 hours.")
                        sent = True
                    except (OSError, ValueError):
                        self.log_error("Could not deliver a workspace invite email")
                return self.json_response(201, {"code": code, "emailSent": sent})
            if method == "POST" and path == "/api/logout":
                with db:
                    db.execute("DELETE FROM sessions WHERE token = ?", (digest(self.token()),))
                return self.json_response(200, {"ok": True}, (self.session_cookie(),))
            if method == "POST" and path == "/api/scan":
                if not os.environ.get("OPENAI_API_KEY"):
                    raise Problem(503, "Receipt extraction is not configured.")
                files = entries(body.get("files"), 8)
                if not files:
                    raise Problem(400, "Choose a receipt first.")
                for file in files:
                    decode_file(file)
                    if file["type"] not in {"application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"}:
                        raise Problem(400, "Scanning supports PDF, JPEG, PNG, WebP, and GIF files.")
                try:
                    result = extract_receipt(files, payment=body.get("payment") is True)
                except ReceiptReaderError as error:
                    raise Problem(502, str(error)) from None
                except (URLError, TimeoutError, ValueError):
                    raise Problem(502, "The receipt reader could not complete the scan. You can still enter details manually.")
                return self.json_response(200, result)
        raise Problem(404, "Endpoint not found.")

    def dispatch(self, method):
        try:
            self.handle_route(method)
        except Problem as error:
            body = {"error": error.message}
            if error.code:
                body["code"] = error.code
            self.json_response(error.status, body)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            pass
        except (ValueError, OverflowError):
            self.json_response(400, {"error": "Invalid request data."})
        except Exception:
            self.log_error("Unexpected request failure")
            self.json_response(500, {"error": "The server could not complete that request."})

    def do_GET(self):
        self.dispatch("GET")

    def do_POST(self):
        self.dispatch("POST")

    def log_request(self, code="-", size="-"):
        if self.path.startswith(("/receive/", "/api/receive/", "/api/transfers/")):
            self.log_message("%s [receipt transfer] %s", self.command, code)
        else:
            super().log_request(code, size)


class BillroomServer(ThreadingHTTPServer):
    next_cleanup = 0

    def service_actions(self):
        now = int(time.time())
        if now < self.next_cleanup:
            return
        self.next_cleanup = now + 60
        Thread(target=self.cleanup, args=(now,), daemon=True).start()

    def cleanup(self, now):
        try:
            with closing(database(self.db_path)) as db, db:
                db.execute("BEGIN IMMEDIATE")
                db.execute("DELETE FROM transfers WHERE expires <= ?", (now,))
                workspaces.purge_expired(db, now, self.storage is not None)
                removed = db.execute("SELECT id FROM storage_cleanup LIMIT 10").fetchall() if self.storage else []
            for file in removed:
                self.storage.delete(file["id"])
                with closing(database(self.db_path)) as db, db:
                    db.execute("DELETE FROM storage_cleanup WHERE id = ?", (file["id"],))
        except Exception:
            print("Scheduled Billroom cleanup could not finish. It will retry.", file=sys.stderr)


def main():
    args = argparse.ArgumentParser(description="Run the Billroom workspace.")
    args.add_argument("--port", type=int)
    args.add_argument("--data-dir", type=Path, default=ROOT / ".billroom")
    args.add_argument("--lan-ip", help="Optional IPv4 address for the upload-only Wi-Fi listener")
    args.add_argument("--cloud", action="store_true", help="Use PostgreSQL and private object storage")
    options = args.parse_args()
    cloud = options.cloud or os.environ.get("RENDER") == "true"
    storage = None
    setup_token = None
    if cloud:
        from dotenv import load_dotenv

        load_dotenv(ROOT / ".env")
        required = ("BILLROOM_DATABASE_URL", "BILLROOM_S3_ENDPOINT", "BILLROOM_S3_REGION",
                    "BILLROOM_S3_BUCKET", "BILLROOM_S3_ACCESS_KEY", "BILLROOM_S3_SECRET_KEY",
                    "BILLROOM_SETUP_TOKEN")
        missing = [key for key in required if not os.environ.get(key)]
        if missing:
            args.error("Missing cloud settings: " + ", ".join(missing))
        setup_token = os.environ["BILLROOM_SETUP_TOKEN"]
        if len(setup_token) < 24:
            args.error("The cloud setup code must be at least 24 characters long")
        try:
            storage = ObjectStorage()
            storage.check()
            db_path = os.environ["BILLROOM_DATABASE_URL"]
            with closing(database(db_path)) as db:
                db.initialize(SCHEMA + workspaces.SCHEMA)
                workspaces.initialize_workspaces(db)
        except Exception:
            args.error("Could not initialize PostgreSQL or the private storage bucket. Check the connection settings.")
    else:
        try:
            from dotenv import dotenv_values
        except ImportError:
            pass
        else:
            local_settings = dotenv_values(ROOT / ".env")
            for key in ("OPENAI_API_KEY", "BILLROOM_RECEIPT_MODEL", "BILLROOM_RESEND_API_KEY", "BILLROOM_EMAIL_FROM"):
                if local_settings.get(key):
                    os.environ.setdefault(key, local_settings[key])
        options.data_dir.mkdir(parents=True, exist_ok=True)
        db_path = options.data_dir / "billroom.sqlite3"
        with closing(database(db_path)) as db:
            db.executescript(SCHEMA + workspaces.SCHEMA)
            workspaces.initialize_workspaces(db)
    lan_ip = None
    if options.lan_ip:
        try:
            lan_ip = ipaddress.IPv4Address(options.lan_ip)
            if lan_ip.is_loopback or lan_ip.is_unspecified or lan_ip.is_multicast:
                raise ValueError
        except ValueError:
            args.error("--lan-ip must be the PC's Wi-Fi IPv4 address")
    host = "0.0.0.0" if cloud else "127.0.0.1"
    public_host = (os.environ.get("BILLROOM_PUBLIC_HOST") or
                   (os.environ.get("RENDER_EXTERNAL_HOSTNAME") if cloud else "") or "").lower()
    if cloud and (lan_ip or not public_host):
        args.error("Cloud mode needs an HTTPS public hostname and does not use --lan-ip")
    default_port = int(os.environ.get("PORT", "10000")) if cloud else 8000
    listen_port = options.port if options.port is not None else default_port
    with BillroomServer((host, listen_port), BillroomHandler) as server:
        server.db_path = db_path
        server.storage = storage
        server.setup_token = setup_token
        port = server.server_port
        server.allowed_hosts = {f"localhost:{port}", f"127.0.0.1:{port}"}
        server.upload_only = False
        if public_host:
            server.allowed_hosts.add(public_host)
        server.secure_cookie = cloud or os.environ.get("BILLROOM_SECURE_COOKIE") == "1"
        server.transfer_origin = f"https://{public_host}" if public_host else None
        upload_server = None
        if lan_ip:
            upload_server = ThreadingHTTPServer((str(lan_ip), port), BillroomHandler)
            upload_server.db_path = server.db_path
            upload_server.storage = None
            upload_server.setup_token = None
            upload_server.allowed_hosts = {f"{lan_ip}:{port}"}
            upload_server.upload_only = True
            server.transfer_origin = server.transfer_origin or f"http://{lan_ip}:{port}"
            Thread(target=upload_server.serve_forever, daemon=True).start()
            print(f"Wi-Fi upload listener is running at http://{lan_ip}:{port}", flush=True)
        print(f"Billroom is running at http://127.0.0.1:{port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            if upload_server:
                upload_server.shutdown()
                upload_server.server_close()


if __name__ == "__main__":
    main()
