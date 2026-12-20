
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app import reply

app = FastAPI(title="CodeVault AI API")

# Allow React frontend to communicate with Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    prompt: str


@app.get("/")
def home():
    return {"message": "CodeVault AI Backend is running!"}


@app.post("/api/ai/explain")
def explain_code(request: ChatRequest):
    try:
        answer = reply(request.prompt)

        return {
            "success": True,
            "answer": answer
        }

    except Exception as error:
        return {
            "success": False,
            "error": str(error)
        }
