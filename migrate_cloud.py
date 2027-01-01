"""Copy a complete existing Billroom workspace to an empty cloud database."""

import sys
from contextlib import closing
from pathlib import Path
import os
import sqlite3

from server import ROOT, SCHEMA, ObjectStorage, database
import workspaces


def migrate(source_path):
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
    dsn = os.environ["BILLROOM_DATABASE_URL"]
    storage = ObjectStorage()
    storage.check()
    source_uri = source_path.resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(source_uri, uri=True)) as source, closing(database(dsn)) as target:
        source.row_factory = sqlite3.Row
        source.execute("BEGIN")
        users = source.execute("SELECT id, email, name, salt, password, owner FROM users ORDER BY id").fetchall()
        if not users:
            print("The local database has no accounts. Create the first account on the hosted site.")
            return
        records = source.execute("SELECT id, draft, body, author, editor, revision, updated FROM records").fetchall()
        has_workspaces = source.execute("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'workspaces'").fetchone()
        target.initialize(SCHEMA + workspaces.SCHEMA)
        with target:
            target.execute("BEGIN IMMEDIATE")
            if target.execute("SELECT 1 FROM users LIMIT 1").fetchone():
                raise ValueError("The target already has an account. Existing workspaces cannot be merged automatically.")
            target.executemany("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)", [tuple(user) for user in users])
            target.execute("SELECT setval(pg_get_serial_sequence('billroom.users', 'id'), (SELECT MAX(id) FROM users))")
            target.executemany("INSERT INTO records VALUES (?, ?, ?, ?, ?, ?, ?)", [tuple(record) for record in records])
            target.execute("DELETE FROM workspaces WHERE id = 'robotics' AND owner_id IS NULL")
            if has_workspaces:
                for table, columns in (
                    ("workspaces", "id, name, owner_id, kind"),
                    ("workspace_members", "workspace_id, user_id"),
                    ("workspace_records", "record_id, workspace_id"),
                    ("verified_email_accounts", "user_id, email"),
                ):
                    rows = source.execute(f"SELECT {columns} FROM {table}").fetchall()
                    values = ", ".join("?" for _ in columns.split(","))
                    target.executemany(f"INSERT INTO {table} ({columns}) VALUES ({values})", [tuple(row) for row in rows])
                for table, columns in (("workspace_trash", "workspace_id, purge_after"),
                                       ("workspace_migrations", "name")):
                    if source.execute("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", (table,)).fetchone():
                        rows = source.execute(f"SELECT {columns} FROM {table}").fetchall()
                        values = ", ".join("?" for _ in columns.split(","))
                        target.executemany(f"INSERT INTO {table} ({columns}) VALUES ({values}) ON CONFLICT DO NOTHING",
                                            [tuple(row) for row in rows])
            count = 0
            for file in source.execute("SELECT id, record_id, name, mime, data FROM attachments ORDER BY id"):
                storage.upload(file["id"], file["mime"], file["data"])
                target.execute("INSERT INTO attachments VALUES (?, ?, ?, ?, ?)",
                               (file["id"], file["record_id"], file["name"], file["mime"], b""))
                count += 1
        workspaces.initialize_workspaces(target)
    print(f"Copied {len(users)} accounts, {len(records)} purchase records and {count} attachments.")


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) == 2 else ROOT / ".billroom" / "billroom.sqlite3"
    try:
        migrate(source)
    except ValueError as error:
        raise SystemExit(str(error))
    except Exception:
        raise SystemExit("Migration did not finish. Check the local database and cloud settings.")
