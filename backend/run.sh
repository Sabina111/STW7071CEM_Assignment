#!/usr/bin/env bash
# Sets up and starts the Coventry BioScholar backend API.
# Usage: bash run.sh   (from inside the backend/ folder, or from anywhere —
# the script cd's to its own location first)
set -e

cd "$(dirname "$0")"

echo "== Coventry BioScholar backend =="

# 1. Create a virtual environment if one doesn't exist yet
if [ ! -d "venv" ]; then
  echo "-> Creating virtual environment (venv/)..."
  python3 -m venv venv || python -m venv venv
fi

# 2. Activate it (works on Linux/macOS/WSL/Git-Bash; PowerShell users see README.md)
# shellcheck disable=SC1091
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate

# 3. Install/update dependencies
echo "-> Installing dependencies from requirements.txt (first run downloads PyTorch + a ~420MB SBERT model, can take several minutes)..."
pip install --upgrade pip --quiet
pip install -r requirements.txt

# 4. Start the API server
echo "-> Starting API on http://localhost:8000 (docs at http://localhost:8000/docs)"
echo "   First request/startup will build the Whoosh index and fit the BERTopic model — this can take a minute or two."
uvicorn app.main:app --reload --port 8000
