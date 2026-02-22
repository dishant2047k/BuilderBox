"""
Session memory store using LangChain's in-memory chat history.
Each session_id gets its own ConversationBufferMemory.
"""
from typing import Dict
from langchain.memory import ConversationBufferMemory
from langchain_core.chat_history import InMemoryChatMessageHistory


# Global session store: { session_id: InMemoryChatMessageHistory }
_sessions: Dict[str, InMemoryChatMessageHistory] = {}


def get_session_history(session_id: str) -> InMemoryChatMessageHistory:
    """Get or create an InMemoryChatMessageHistory for the given session."""
    if session_id not in _sessions:
        _sessions[session_id] = InMemoryChatMessageHistory()
    return _sessions[session_id]


def clear_session(session_id: str) -> None:
    """Clear memory for a session (e.g. user starts fresh)."""
    if session_id in _sessions:
        _sessions[session_id].clear()


def get_memory_for_chain(session_id: str) -> ConversationBufferMemory:
    """
    Return a ConversationBufferMemory backed by the session's history.
    Use this for LangChain chains that take a `memory` parameter.
    """
    history = get_session_history(session_id)
    memory = ConversationBufferMemory(
        chat_memory=history,
        return_messages=True,
        memory_key="chat_history",
    )
    return memory


def get_all_sessions() -> list:
    """Return list of active session IDs."""
    return list(_sessions.keys())
