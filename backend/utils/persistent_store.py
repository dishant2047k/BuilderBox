"""
Persistent storage using SQLite for users, sessions, chat history, and prototypes.
"""
import sqlite3
import json
import hashlib
import secrets
import os
from datetime import datetime
from typing import Optional, List, Dict

DB_PATH = os.environ.get("DB_PATH", "builder_school.db")


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create tables if they don't exist."""
    with get_conn() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            user_id    TEXT PRIMARY KEY,
            username   TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            session_id    TEXT PRIMARY KEY,
            user_id       TEXT NOT NULL,
            idea          TEXT DEFAULT '',
            student_class INTEGER DEFAULT 9,
            idea_type     TEXT DEFAULT 'App or Website',
            idea_analysis TEXT DEFAULT '{}',
            prototype     TEXT DEFAULT '{}',
            current_step  INTEGER DEFAULT 1,
            title         TEXT DEFAULT 'Untitled Idea',
            created_at    TEXT NOT NULL,
            updated_at    TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );

        CREATE TABLE IF NOT EXISTS chat_messages (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            role       TEXT NOT NULL,
            content    TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (session_id) REFERENCES sessions(session_id)
        );
        """)


def _hash_password(password: str, salt: str) -> str:
    return hashlib.sha256((salt + password).encode()).hexdigest()


# ── User Auth ────────────────────────────────────────────────────────────────

def create_user(username: str, password: str) -> Optional[Dict]:
    """Create a new user. Returns user dict or None if username taken."""
    user_id = secrets.token_hex(16)
    salt = secrets.token_hex(8)
    password_hash = salt + ":" + _hash_password(password, salt)
    created_at = datetime.utcnow().isoformat()

    try:
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO users (user_id, username, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (user_id, username.lower().strip(), password_hash, created_at),
            )
        return {"user_id": user_id, "username": username}
    except sqlite3.IntegrityError:
        return None


def authenticate_user(username: str, password: str) -> Optional[Dict]:
    """Authenticate user. Returns user dict or None."""
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE username = ?", (username.lower().strip(),)
        ).fetchone()

    if not row:
        return None

    salt, stored_hash = row["password_hash"].split(":", 1)
    if _hash_password(password, salt) == stored_hash:
        return {"user_id": row["user_id"], "username": row["username"]}
    return None


# ── Sessions ────────────────────────────────────────────────────────────────

def save_session(session_id: str, user_id: str, data: Dict):
    """Upsert a session for a user."""
    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT session_id FROM sessions WHERE session_id = ?", (session_id,)
        ).fetchone()

        # Generate title from idea
        idea = data.get("idea", "")
        title = idea[:50] + "..." if len(idea) > 50 else idea or "Untitled Idea"

        if existing:
            conn.execute("""
                UPDATE sessions SET
                    idea=?, student_class=?, idea_type=?, idea_analysis=?,
                    prototype=?, current_step=?, title=?, updated_at=?
                WHERE session_id=?
            """, (
                data.get("idea", ""),
                data.get("student_class", 9),
                data.get("idea_type", "App or Website"),
                json.dumps(data.get("idea_analysis", {})),
                json.dumps(data.get("prototype", {})),
                data.get("current_step", 1),
                title,
                now,
                session_id,
            ))
        else:
            conn.execute("""
                INSERT INTO sessions
                (session_id, user_id, idea, student_class, idea_type, idea_analysis, prototype, current_step, title, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id,
                user_id,
                data.get("idea", ""),
                data.get("student_class", 9),
                data.get("idea_type", "App or Website"),
                json.dumps(data.get("idea_analysis", {})),
                json.dumps(data.get("prototype", {})),
                data.get("current_step", 1),
                title,
                now,
                now,
            ))


def get_user_sessions(user_id: str) -> List[Dict]:
    """Get all sessions for a user, newest first."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM sessions WHERE user_id=? ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
    result = []
    for row in rows:
        d = dict(row)
        d["idea_analysis"] = json.loads(d["idea_analysis"] or "{}")
        d["prototype"] = json.loads(d["prototype"] or "{}")
        result.append(d)
    return result


def get_session(session_id: str, user_id: str) -> Optional[Dict]:
    """Get a specific session if it belongs to the user."""
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM sessions WHERE session_id=? AND user_id=?",
            (session_id, user_id),
        ).fetchone()
    if not row:
        return None
    d = dict(row)
    d["idea_analysis"] = json.loads(d["idea_analysis"] or "{}")
    d["prototype"] = json.loads(d["prototype"] or "{}")
    return d


def delete_session(session_id: str, user_id: str) -> bool:
    """Delete a session if it belongs to the user."""
    with get_conn() as conn:
        result = conn.execute(
            "DELETE FROM sessions WHERE session_id=? AND user_id=?",
            (session_id, user_id),
        )
        conn.execute("DELETE FROM chat_messages WHERE session_id=?", (session_id,))
    return result.rowcount > 0


# ── Chat History ────────────────────────────────────────────────────────────

def save_chat_message(session_id: str, role: str, content: str):
    """Append a chat message to a session."""
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO chat_messages (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
            (session_id, role, content, datetime.utcnow().isoformat()),
        )


def get_chat_messages(session_id: str) -> List[Dict]:
    """Get all chat messages for a session."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT role, content, created_at FROM chat_messages WHERE session_id=? ORDER BY id",
            (session_id,),
        ).fetchall()
    return [dict(r) for r in rows]


# Initialize on import
init_db()
