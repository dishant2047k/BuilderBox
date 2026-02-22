#!/bin/bash
set -e

echo "═══════════════════════════════════════════════"
echo "  Builder School in a Box – Setup Script"
echo "═══════════════════════════════════════════════"

# ── Backend ──────────────────────────────────────────────────────────────────
echo ""
echo "📦 Setting up Backend..."
cd backend

if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate

pip install --quiet -r requirements.txt

if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "⚠️  Created backend/.env — EDIT IT to add your API key!"
fi

deactivate
cd ..

# ── Frontend ─────────────────────────────────────────────────────────────────
echo ""
echo "📦 Setting up Frontend..."
cd frontend
npm install --silent
cd ..

echo ""
echo "═══════════════════════════════════════════════"
echo "  ✅ Setup complete!"
echo ""
echo "  START BACKEND:"
echo "    cd backend && source venv/bin/activate"
echo "    uvicorn main:app --reload --port 8000"
echo ""
echo "  START FRONTEND (new terminal):"
echo "    cd frontend && npm run dev"
echo ""
echo "  CHROME EXTENSION:"
echo "    Go to chrome://extensions/"
echo "    Enable Developer Mode → Load Unpacked → select chrome-extension/"
echo "═══════════════════════════════════════════════"
