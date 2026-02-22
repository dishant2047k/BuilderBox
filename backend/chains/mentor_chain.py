"""
Step 3: Mentor conversational chain with session memory.
Uses RunnableWithMessageHistory for persistent per-session context.
"""
from langchain_core.runnables.history import RunnableWithMessageHistory
from langchain_core.output_parsers import StrOutputParser

from prompts.idea_prompts import mentor_prompt
from utils.llm_factory import get_llm
from utils.memory_store import get_session_history


def build_mentor_chain():
    """Build the mentor chain with message history support."""
    llm = get_llm()
    base_chain = mentor_prompt | llm | StrOutputParser()

    # Wrap with session history – injects chat_history automatically
    chain_with_history = RunnableWithMessageHistory(
        base_chain,
        get_session_history,          # callable: session_id → BaseChatMessageHistory
        input_messages_key="message",
        history_messages_key="chat_history",
    )
    return chain_with_history


def run_mentor_chain(
    session_id: str,
    message: str,
    idea: str,
    student_class: int,
    idea_type: str,
    problem_statement: str,
    target_user: str,
) -> str:
    """
    Send a message to the mentor. Memory is automatically persisted per session_id.
    Returns the mentor's text response.
    """
    chain = build_mentor_chain()

    response = chain.invoke(
        {
            "message": message,
            "idea": idea,
            "student_class": str(student_class),
            "idea_type": idea_type,
            "problem_statement": problem_statement,
            "target_user": target_user,
        },
        config={"configurable": {"session_id": session_id}},
    )
    return response
