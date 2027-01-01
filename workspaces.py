import hashlib
import hmac
import json
import os
import re
import secrets
import time
from email.headerregistry import Address
from email.errors import HeaderParseError
from urllib.request import Request, urlopen


SCHEMA = """
CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_id INTEGER REFERENCES users(id),
    kind TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workspace_members (
    workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    PRIMARY KEY (workspace_id, user_id)
);
CREATE TABLE IF NOT EXISTS workspace_migrations (
    name TEXT PRIMARY KEY
);
CREATE TABLE IF NOT EXISTS workspace_trash (
    workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    purge_after INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workspace_records (
    record_id TEXT PRIMARY KEY REFERENCES records(id) ON DELETE CASCADE,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id)
);
CREATE INDEX IF NOT EXISTS workspace_record_scope ON workspace_records(workspace_id);
CREATE TABLE IF NOT EXISTS workspace_transfers (
    token TEXT PRIMARY KEY REFERENCES transfers(token) ON DELETE CASCADE,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id)
);
CREATE TABLE IF NOT EXISTS workspace_invites (
    token TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    email TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS verified_email_accounts (
    user_id INTEGER PRIMARY KEY REFERENCES users(id), email TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS email_codes (
    challenge TEXT PRIMARY KEY, email TEXT NOT NULL, purpose TEXT NOT NULL,
    verifier TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS email_send_log (
    challenge TEXT PRIMARY KEY, email TEXT NOT NULL, sent INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS email_send_time ON email_send_log(sent);
CREATE TABLE IF NOT EXISTS invite_send_log (
    token TEXT PRIMARY KEY, sender_id INTEGER NOT NULL REFERENCES users(id),
    email TEXT NOT NULL, sent INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS invite_send_time ON invite_send_log(sent);
"""


def add_member(db, workspace_id, user_id):
    db.execute("""INSERT INTO workspace_members (workspace_id, user_id) VALUES (?, ?)
                  ON CONFLICT (workspace_id, user_id) DO NOTHING""", (workspace_id, user_id))


def create_workspace(db, workspace_id, name, user_id, kind):
    db.execute("INSERT INTO workspaces (id, name, owner_id, kind) VALUES (?, ?, ?, ?)",
               (workspace_id, name, user_id, kind))
    if user_id is not None:
        add_member(db, workspace_id, user_id)


def add_personal_workspace(db, user_id):
    create_workspace(db, f"personal-{user_id}", "Personal", user_id, "personal")


def initialize_workspaces(db):
    with db:
        db.execute("BEGIN IMMEDIATE")
        if db.execute("SELECT 1 FROM workspace_migrations WHERE name = 'initial-workspaces'").fetchone():
            return
        db.execute("INSERT INTO workspace_migrations VALUES ('initial-workspaces')")
        if db.execute("SELECT 1 FROM workspaces WHERE id = 'robotics'").fetchone():
            return
        legacy_users = db.execute("SELECT id, owner FROM users ORDER BY id").fetchall()
        owner = next((user["id"] for user in legacy_users if user["owner"]), None)
        create_workspace(db, "robotics", "Robotics", owner, "shared")
        for user in legacy_users:
            add_member(db, "robotics", user["id"])
            add_personal_workspace(db, user["id"])
        db.execute("INSERT INTO workspace_records SELECT id, 'robotics' FROM records")
        db.execute("DELETE FROM invites")


def memberships(db, user_id):
    return db.execute("""
        SELECT workspaces.*, workspace_trash.purge_after FROM workspaces
        JOIN workspace_members ON workspace_members.workspace_id = workspaces.id
        LEFT JOIN workspace_trash ON workspace_trash.workspace_id = workspaces.id
        WHERE user_id = ? AND (purge_after IS NULL OR (owner_id = ? AND purge_after > ?))
        ORDER BY CASE workspaces.id WHEN 'robotics' THEN 0 ELSE 1 END, kind, name, workspaces.id
    """, (user_id, user_id, int(time.time()))).fetchall()


def purge_expired(db, now, cloud_storage):
    expired = db.execute("SELECT workspace_id FROM workspace_trash WHERE purge_after <= ? LIMIT 10",
                         (now,)).fetchall()
    for row in expired:
        workspace_id = row["workspace_id"]
        if cloud_storage:
            db.execute("""
                INSERT INTO storage_cleanup (id)
                SELECT attachments.id FROM attachments JOIN workspace_records
                ON attachments.record_id = workspace_records.record_id WHERE workspace_id = ?
                ON CONFLICT (id) DO NOTHING
            """, (workspace_id,))
        db.execute("DELETE FROM attachments WHERE record_id IN (SELECT record_id FROM workspace_records WHERE workspace_id = ?)",
                   (workspace_id,))
        db.execute("DELETE FROM records WHERE id IN (SELECT record_id FROM workspace_records WHERE workspace_id = ?)",
                   (workspace_id,))
        db.execute("DELETE FROM transfers WHERE token IN (SELECT token FROM workspace_transfers WHERE workspace_id = ?)",
                   (workspace_id,))
        db.execute("DELETE FROM workspace_invites WHERE workspace_id = ?", (workspace_id,))
        db.execute("DELETE FROM workspace_members WHERE workspace_id = ?", (workspace_id,))
        db.execute("DELETE FROM workspaces WHERE id = ?", (workspace_id,))


def verified_email(db, user):
    return db.execute("SELECT 1 FROM verified_email_accounts WHERE user_id = ? AND email = ?",
                      (user["id"], user["email"])).fetchone() is not None


def note_verified_email(db, user_id, email):
    db.execute("""INSERT INTO verified_email_accounts (user_id, email) VALUES (?, ?)
                  ON CONFLICT (user_id) DO UPDATE SET email = excluded.email""", (user_id, email))


def normalize_email(raw):
    value = raw.strip().lower()
    try:
        parsed = Address(addr_spec=value)
        value.encode("ascii")
    except (ValueError, HeaderParseError):
        return ""
    if (parsed.addr_spec != value or not parsed.username or
            not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]", parsed.domain)):
        return ""
    return value


def mail_configured():
    return bool(os.environ.get("BILLROOM_RESEND_API_KEY") and os.environ.get("BILLROOM_EMAIL_FROM"))


def code_verifier(challenge, code):
    secret = os.environ["BILLROOM_RESEND_API_KEY"].encode()
    return hmac.new(secret, f"{challenge}:{code}".encode(), hashlib.sha256).hexdigest()


def send_email(email, subject, message):
    request = Request("https://api.resend.com/emails", method="POST", headers={
        "Authorization": f"Bearer {os.environ['BILLROOM_RESEND_API_KEY']}",
        "Content-Type": "application/json",
        "User-Agent": "Billroom",
    }, data=json.dumps({
        "from": os.environ["BILLROOM_EMAIL_FROM"],
        "to": [email],
        "subject": subject,
        "text": message,
    }).encode())
    with urlopen(request, timeout=10) as response:
        response.read()


def send_email_code(email, code):
    send_email(email, "Your Billroom verification code",
               f"Your Billroom verification code is {code}. It expires in 10 minutes.")


def reserve_invite_email(db, token, sender_id, email, now):
    db.execute("DELETE FROM invite_send_log WHERE sent <= ?", (now - 3600,))
    sent = db.execute("""
        SELECT COUNT(*) AS total,
               COUNT(CASE WHEN sender_id = ? THEN 1 END) AS by_sender,
               COUNT(CASE WHEN email = ? THEN 1 END) AS to_recipient
        FROM invite_send_log
    """, (sender_id, email)).fetchone()
    if sent["total"] >= 60 or sent["by_sender"] >= 20 or sent["to_recipient"] >= 5:
        return False
    db.execute("INSERT INTO invite_send_log VALUES (?, ?, ?, ?)", (token, sender_id, email, now))
    return True

def prepare_code(db, email, purpose):
    now = int(time.time())
    challenge = secrets.token_urlsafe(24)
    code = f"{secrets.randbelow(1_000_000):06d}"
    with db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("DELETE FROM email_send_log WHERE sent <= ?", (now - 3600,))
        db.execute("DELETE FROM email_codes WHERE expires <= ?", (now,))
        limits = db.execute("SELECT COUNT(*) AS count, MAX(sent) AS latest FROM email_send_log WHERE email = ?",
                            (email,)).fetchone()
        all_sends = db.execute("SELECT COUNT(*) AS count FROM email_send_log").fetchone()["count"]
        if limits["count"] >= 5 or (limits["latest"] or 0) > now - 60 or all_sends >= 60:
            return None, None
        db.execute("DELETE FROM email_codes WHERE email = ? AND purpose = ?", (email, purpose))
        db.execute("INSERT INTO email_send_log VALUES (?, ?, ?)", (challenge, email, now))
        db.execute("INSERT INTO email_codes VALUES (?, ?, ?, ?, ?, 0)",
                   (challenge, email, purpose, code_verifier(challenge, code), now + 600))
    return challenge, code


def consume_code(db, challenge, code, email, purpose):
    row = db.execute("""SELECT verifier FROM email_codes
                        WHERE challenge = ? AND email = ? AND purpose = ? AND expires > ? AND attempts < 5""",
                     (challenge, email, purpose, int(time.time()))).fetchone()
    if not row:
        return False
    if not hmac.compare_digest(row["verifier"], code_verifier(challenge, code)):
        db.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE challenge = ?", (challenge,))
        return False
    db.execute("DELETE FROM email_codes WHERE challenge = ?", (challenge,))
    return True
