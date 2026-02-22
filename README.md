# 🚀 Builder School in a Box

AI-native venture building infrastructure that helps school students (grades 6–12) go from idea to working prototype.

## Architecture

```
Idea Input → Structured Analysis → Mentor Q&A → Prototype Generation
```

Built with: **FastAPI + LangChain + React/Vite + Chrome Extension**

---

## Quick Start

### 1. Get a free API key

| Provider | Free Tier | Link |
|----------|-----------|------|
| **Groq** (recommended) | 14,400 req/day, blazing fast | https://console.groq.com |
| **Gemini** | 60 req/min, 1500 req/day | https://aistudio.google.com |
| **Ollama** | Unlimited, fully local | https://ollama.com |

### 2. Run setup

```bash
git clone <your-repo>
cd builder-school
chmod +x setup.sh && ./setup.sh
```

### 3. Configure backend

```bash
# Edit backend/.env
LLM_PROVIDER=groq
GROQ_API_KEY=your_key_here
```

### 4. Start services

**Terminal 1 – Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

**Terminal 2 – Frontend:**
```bash
cd frontend
npm run dev
```
App: http://localhost:5173

### 5. Chrome Extension

1. Open `chrome://extensions/`
2. Enable **Developer Mode** (top right toggle)
3. Click **Load unpacked** → select the `chrome-extension/` folder
4. Click the 🚀 icon in your toolbar to toggle the sidebar

---

## Switching LLM Providers

Edit `backend/.env`:

```bash
# Groq (free, fast) – RECOMMENDED FOR HACKATHON
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama3-8b-8192   # or llama3-70b-8192 for better quality

# Gemini (free)
LLM_PROVIDER=gemini
GOOGLE_API_KEY=AIza...

# Ollama (local, no key)
LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2  # after: ollama pull llama3.2

# OpenAI
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

No code changes needed – just restart the backend.

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `POST /api/v1/idea/analyze` | POST | Step 1+2: Analyze startup idea |
| `POST /api/v1/mentor/chat` | POST | Step 3: Chat with AI mentor |
| `POST /api/v1/prototype/generate` | POST | Step 4: Generate prototype code |
| `GET /api/v1/session/{id}` | GET | Get session state |
| `DELETE /api/v1/session/{id}` | DELETE | Reset session |
| `GET /api/v1/health` | GET | Health + provider info |

Full interactive docs: http://localhost:8000/docs

---

## Prototype Generation

| Idea Type | Output | Language |
|-----------|--------|----------|
| App or Website | `index.html` – complete landing page | HTML/CSS/JS |
| AI Tool | `app.py` – Streamlit demo app | Python |
| Marketplace | SQL schema + HTML frontend + FastAPI routes | Multi-file |

---

## Project Structure

```
builder-school/
├── backend/                 FastAPI + LangChain
│   ├── agents/              Orchestrator agent
│   ├── chains/              idea_chain, mentor_chain, prototype_chain
│   ├── prompts/             ChatPromptTemplates
│   ├── api/                 FastAPI routes
│   └── utils/               LLM factory + session memory
├── frontend/                React + Vite + Tailwind
│   └── src/components/      IdeaForm, IdeaOutput, MentorChat, PrototypeView
└── chrome-extension/        Sidebar that persists across tab switches
```
