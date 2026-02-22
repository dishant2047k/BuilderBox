"""
FastAPI entry point.
Run: uvicorn main:app --reload --port 8000
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import router

app = FastAPI(
    title="Builder School in a Box – AI Backend",
    description="AI-powered startup builder for school students",
    version="1.0.0",
)

# Allow frontend (React on 5173) and Chrome extension to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Restrict to specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/")
async def root():
    return {"message": "Builder School API is running. Docs at /docs"}
