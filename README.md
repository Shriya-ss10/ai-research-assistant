Project: AI Research Assistant App (Agent)

## Prerequisites
- Python 3.8+ installed
- Ollama installed and running locally on http://localhost:11434
- Model `llama3.2:3b` pulled in Ollama (`ollama pull llama3.2:3b`)

## Setup
1. Clone the repository
2. Create virtual environment:
   ```
   python -m venv venv
   ```
3. Activate virtual environment:
   - PowerShell: `.\venv\Scripts\Activate.ps1`
   - Command Prompt: `venv\Scripts\activate.bat`
   - macOS/Linux: `source venv/bin/activate`
4. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

## Running the Application

### Start Ollama first:
- Make sure Ollama is running on http://localhost:11434

### Backend:
- FastAPI + local LLM via Ollama (llama3.2:3b)
- Run with:
  ```
  uvicorn main:app --reload
  ```
- API endpoint:
  POST /research
  Body: { "topic": "..." }
- FastAPI - Swagger UI:
  http://127.0.0.1:8000/docs

### Frontend:
- Static HTML/CSS/JS
- Run with:
  ```
  cd frontend
  python -m http.server 8080
  ```
- Access at:
  http://localhost:8080

## Dependencies
- Installed via requirements.txt
- Use: `pip install -r requirements.txt`

## LLM Setup
- Uses Ollama running locally
- No OpenAI or external paid APIs
- Ollama must be running on:
  http://localhost:11434