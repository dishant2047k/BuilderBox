"""
LLM Factory – swap providers via LLM_PROVIDER env var.
Supports: groq (free) | gemini (free) | openai | ollama (local)
"""
import os
from dotenv import load_dotenv
from langchain_core.language_models import BaseChatModel

load_dotenv()


def get_llm(streaming: bool = False) -> BaseChatModel:
    provider = os.getenv("LLM_PROVIDER", "groq").lower()

    if provider == "groq":
        from langchain_groq import ChatGroq
        return ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model=os.getenv("GROQ_MODEL", "llama3-8b-8192"),
            temperature=0.7,
            streaming=streaming,
        )

    elif provider == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model=os.getenv("GEMINI_MODEL", "gemini-1.5-flash"),
            google_api_key=os.getenv("GOOGLE_API_KEY"),
            temperature=0.7,
            streaming=streaming,
        )

    elif provider == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            api_key=os.getenv("OPENAI_API_KEY"),
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            temperature=0.7,
            streaming=streaming,
        )

    elif provider == "ollama":
        from langchain_ollama import ChatOllama
        return ChatOllama(
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
            model=os.getenv("OLLAMA_MODEL", "llama3.2"),
            temperature=0.7,
        )

    else:
        raise ValueError(f"Unknown LLM_PROVIDER: {provider}. Use groq|gemini|openai|ollama")


def get_provider_info() -> dict:
    provider = os.getenv("LLM_PROVIDER", "groq").lower()
    model_map = {
        "groq": os.getenv("GROQ_MODEL", "llama3-8b-8192"),
        "gemini": os.getenv("GEMINI_MODEL", "gemini-1.5-flash"),
        "openai": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        "ollama": os.getenv("OLLAMA_MODEL", "llama3.2"),
    }
    return {"provider": provider, "model": model_map.get(provider, "unknown")}
