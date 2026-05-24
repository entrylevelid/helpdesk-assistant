import uuid
import aiosqlite
from datetime import datetime, timezone
from typing import List, Dict

from app.models.schemas import ChatMessage
from app.config import settings


async def init_db():
    async with aiosqlite.connect(settings.chat_db_path) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                message TEXT NOT NULL,
                mode TEXT NOT NULL,
                timestamp TEXT NOT NULL
            )
        """)
        await db.execute(
            "CREATE INDEX IF NOT EXISTS idx_session ON chat_messages(session_id)"
        )
        await db.commit()


async def get_history(session_id: str) -> List[ChatMessage]:
    async with aiosqlite.connect(settings.chat_db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT * FROM chat_messages WHERE session_id = ? ORDER BY timestamp ASC",
            (session_id,),
        ) as cursor:
            rows = await cursor.fetchall()
    return [
        ChatMessage(
            id=row["id"],
            session_id=row["session_id"],
            role=row["role"],
            message=row["message"],
            mode=row["mode"],
            timestamp=datetime.fromisoformat(row["timestamp"]),
        )
        for row in rows
    ]


async def save_message(session_id: str, role: str, message: str, mode: str) -> ChatMessage:
    msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session_id,
        role=role,
        message=message,
        mode=mode,
        timestamp=datetime.now(timezone.utc),
    )
    async with aiosqlite.connect(settings.chat_db_path) as db:
        await db.execute(
            "INSERT INTO chat_messages (id, session_id, role, message, mode, timestamp) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (msg.id, msg.session_id, msg.role, msg.message, msg.mode, msg.timestamp.isoformat()),
        )
        await db.commit()
    return msg


async def delete_history(session_id: str) -> bool:
    async with aiosqlite.connect(settings.chat_db_path) as db:
        cursor = await db.execute(
            "DELETE FROM chat_messages WHERE session_id = ?",
            (session_id,),
        )
        await db.commit()
        return cursor.rowcount > 0


async def get_history_for_llm(session_id: str) -> List[Dict[str, str]]:
    messages = await get_history(session_id)
    return [{"role": msg.role, "message": msg.message} for msg in messages]
