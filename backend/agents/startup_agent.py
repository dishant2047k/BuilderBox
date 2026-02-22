"""
Startup Agent – orchestrates all 3 chains.
This is the core intelligence layer: it runs idea → mentor → prototype in sequence
and maintains session-level state.
"""
from dataclasses import dataclass, field
from typing import Optional

from chains.idea_chain import run_idea_chain
from chains.mentor_chain import run_mentor_chain
from chains.prototype_chain import run_prototype_chain


@dataclass
class StartupSession:
    """Holds all state for a student's session."""
    session_id: str
    idea: str = ""
    student_class: int = 9
    idea_type: str = "App or Website"

    # Set after idea_chain runs
    idea_analysis: dict = field(default_factory=dict)

    # Set after prototype_chain runs
    prototype: dict = field(default_factory=dict)

    # Step tracker: 1=idea input, 2=analysis done, 3=mentoring, 4=prototype done
    current_step: int = 1


# In-memory session store (replace with Redis for production)
_agent_sessions: dict[str, StartupSession] = {}


def get_or_create_session(session_id: str) -> StartupSession:
    if session_id not in _agent_sessions:
        _agent_sessions[session_id] = StartupSession(session_id=session_id)
    return _agent_sessions[session_id]


def agent_analyze_idea(
    session_id: str,
    idea: str,
    student_class: int,
    idea_type: str,
) -> dict:
    """Step 1+2: Analyze and structure the idea. Returns analysis dict."""
    session = get_or_create_session(session_id)
    session.idea = idea
    session.student_class = student_class
    session.idea_type = idea_type

    analysis = run_idea_chain(idea, student_class, idea_type)
    session.idea_analysis = analysis
    session.current_step = 2

    return analysis


def agent_mentor_chat(session_id: str, message: str) -> str:
    """Step 3: Send a message to the mentor. Returns mentor's reply."""
    session = get_or_create_session(session_id)

    if not session.idea_analysis:
        return "Please analyze your idea first before starting the mentor session."

    session.current_step = 3
    analysis = session.idea_analysis

    reply = run_mentor_chain(
        session_id=session_id,
        message=message,
        idea=session.idea,
        student_class=session.student_class,
        idea_type=session.idea_type,
        problem_statement=analysis.get("problem_statement", ""),
        target_user=analysis.get("target_user", ""),
    )
    return reply


def agent_generate_prototype(session_id: str) -> dict:
    """Step 4: Generate prototype. Uses stored session context."""
    session = get_or_create_session(session_id)

    if not session.idea_analysis:
        raise ValueError("Run idea analysis first.")

    analysis = session.idea_analysis
    prototype = run_prototype_chain(
        idea_type=session.idea_type,
        idea=session.idea,
        problem_statement=analysis.get("problem_statement", ""),
        target_user=analysis.get("target_user", ""),
        core_features=analysis.get("core_features", []),
        revenue_model=analysis.get("revenue_model", ""),
    )

    session.prototype = prototype
    session.current_step = 4
    return prototype


def agent_get_session_state(session_id: str) -> dict:
    """Return current session state (used by frontend to restore progress)."""
    session = get_or_create_session(session_id)
    return {
        "session_id": session.session_id,
        "idea": session.idea,
        "student_class": session.student_class,
        "idea_type": session.idea_type,
        "idea_analysis": session.idea_analysis,
        "prototype": session.prototype,
        "current_step": session.current_step,
    }
