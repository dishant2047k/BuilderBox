"""
FastAPI routes – all endpoints for the Builder School system.
Includes auth (register/login) and persistent storage for sessions/chats.
"""
import uuid
import secrets
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, Field
from typing import Optional

from agents.startup_agent import (
    agent_analyze_idea,
    agent_mentor_chat,
    agent_generate_prototype,
    agent_get_session_state,
)
from utils.llm_factory import get_provider_info
from utils.memory_store import clear_session
from utils.persistent_store import (
    create_user,
    authenticate_user,
    save_session,
    get_user_sessions,
    get_session as db_get_session,
    delete_session as db_delete_session,
    save_chat_message,
    get_chat_messages,
)

router = APIRouter(prefix="/api/v1")

# Simple in-memory token store (token -> user dict)
_tokens: dict[str, dict] = {}


def _require_auth(authorization: Optional[str]) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    token = authorization[7:]
    user = _tokens.get(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


# ── Models ───────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    password: str = Field(..., min_length=6)

class LoginRequest(BaseModel):
    username: str
    password: str

class IdeaRequest(BaseModel):
    idea: str = Field(..., min_length=10)
    student_class: int = Field(..., ge=6, le=12)
    idea_type: str = Field(...)
    session_id: Optional[str] = None

class MentorRequest(BaseModel):
    session_id: str
    message: str = Field(..., min_length=1)

class PrototypeRequest(BaseModel):
    session_id: str


# ── Auth ─────────────────────────────────────────────────────────────────────

@router.post("/auth/register")
async def register(req: RegisterRequest):
    user = create_user(req.username, req.password)
    if not user:
        raise HTTPException(status_code=409, detail="Username already taken")
    token = secrets.token_hex(32)
    _tokens[token] = user
    return {"token": token, "user_id": user["user_id"], "username": user["username"]}

@router.post("/auth/login")
async def login(req: LoginRequest):
    user = authenticate_user(req.username, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = secrets.token_hex(32)
    _tokens[token] = user
    return {"token": token, "user_id": user["user_id"], "username": user["username"]}

@router.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        _tokens.pop(authorization[7:], None)
    return {"message": "Logged out"}


# ── User Storage ─────────────────────────────────────────────────────────────

@router.get("/my/sessions")
async def list_my_sessions(authorization: Optional[str] = Header(None)):
    user = _require_auth(authorization)
    sessions = get_user_sessions(user["user_id"])
    return {"sessions": sessions}

@router.get("/my/sessions/{session_id}")
async def get_my_session(session_id: str, authorization: Optional[str] = Header(None)):
    user = _require_auth(authorization)
    session = db_get_session(session_id, user["user_id"])
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session["chat_history"] = get_chat_messages(session_id)
    return session

@router.delete("/my/sessions/{session_id}")
async def delete_my_session(session_id: str, authorization: Optional[str] = Header(None)):
    user = _require_auth(authorization)
    if not db_delete_session(session_id, user["user_id"]):
        raise HTTPException(status_code=404, detail="Session not found")
    clear_session(session_id)
    return {"message": "Session deleted"}


# ── Core AI Endpoints ─────────────────────────────────────────────────────────

@router.get("/health")
async def health():
    info = get_provider_info()
    return {"status": "ok", "provider": info["provider"], "model": info["model"]}

@router.post("/idea/analyze")
async def analyze_idea(req: IdeaRequest, authorization: Optional[str] = Header(None)):
    session_id = req.session_id or str(uuid.uuid4())
    try:
        analysis = agent_analyze_idea(
            session_id=session_id,
            idea=req.idea,
            student_class=req.student_class,
            idea_type=req.idea_type,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

    if authorization and authorization.startswith("Bearer "):
        try:
            user = _require_auth(authorization)
            save_session(session_id, user["user_id"], {
                "idea": req.idea,
                "student_class": req.student_class,
                "idea_type": req.idea_type,
                "idea_analysis": analysis,
                "prototype": {},
                "current_step": 2,
            })
        except HTTPException:
            pass

    return {"session_id": session_id, "analysis": analysis}

@router.post("/mentor/chat")
async def mentor_chat(req: MentorRequest, authorization: Optional[str] = Header(None)):
    try:
        reply = agent_mentor_chat(session_id=req.session_id, message=req.message)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Mentor chat failed: {str(e)}")

    if authorization and authorization.startswith("Bearer "):
        try:
            user = _require_auth(authorization)
            save_chat_message(req.session_id, "user", req.message)
            save_chat_message(req.session_id, "mentor", reply)
            session = db_get_session(req.session_id, user["user_id"])
            if session:
                session["current_step"] = 3
                save_session(req.session_id, user["user_id"], session)
        except HTTPException:
            pass

    return {"session_id": req.session_id, "reply": reply}

@router.post("/prototype/generate")
async def generate_prototype(req: PrototypeRequest, authorization: Optional[str] = Header(None)):
    try:
        prototype = agent_generate_prototype(session_id=req.session_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prototype generation failed: {str(e)}")

    if authorization and authorization.startswith("Bearer "):
        try:
            user = _require_auth(authorization)
            session = db_get_session(req.session_id, user["user_id"])
            if session:
                session["prototype"] = prototype
                session["current_step"] = 4
                save_session(req.session_id, user["user_id"], session)
        except HTTPException:
            pass

    return {"session_id": req.session_id, "prototype": prototype}

@router.get("/session/{session_id}")
async def get_session(session_id: str):
    state = agent_get_session_state(session_id)
    return state

@router.delete("/session/{session_id}")
async def reset_session(session_id: str):
    clear_session(session_id)
    return {"message": "Session cleared", "session_id": session_id}

@router.get("/provider")
async def get_provider():
    return get_provider_info()


# ── Prototype Preview (serves raw HTML) ─────────────────────────────────────

from fastapi.responses import HTMLResponse

@router.get("/prototype/{session_id}/preview", response_class=HTMLResponse)
async def preview_prototype(session_id: str):
    """Serve the generated prototype HTML directly — renders in browser/iframe."""
    state = agent_get_session_state(session_id)
    proto = state.get("prototype", {})
    html = proto.get("html") or proto.get("code")
    if not html:
        return HTMLResponse(
            content="<html><body style='font-family:sans-serif;padding:40px;background:#0d1422;color:#6b7a96'>"
                    "<h2>⚙️ No prototype generated yet</h2>"
                    "<p>Go back and click <b>Generate Prototype</b> first.</p></body></html>",
            status_code=404,
        )
    return HTMLResponse(content=html)
