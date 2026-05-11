from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")


SYSTEM_PROMPT_SUGERENCIA = (
    "Eres un asistente pedagógico experto para docentes colombianos de básica secundaria "
    "(grados 6° a 9°). Tu misión es ayudar a la profesora a planear su clase. "
    "Responde SIEMPRE en español, con tono cálido, profesional y muy concreto. "
    "Cuando te den un tema visto en clase, sugiere: "
    "1) 3 actividades prácticas para la próxima clase (15-30 min cada una) ajustadas al currículo colombiano, "
    "2) una posible tarea para casa, "
    "3) recursos sencillos (videos, materiales del aula), "
    "4) preguntas de evaluación rápida. "
    "Usa listas con guiones, sé breve, evita relleno. No uses markdown con asteriscos."
)

SYSTEM_PROMPT_CHAT = (
    "Eres el asistente IA de una app de gestión académica para una docente colombiana de "
    "básica secundaria. Respondes SIEMPRE en español, breve y útil. Puedes ayudar con: "
    "planeación de clases, ideas de actividades, redacción de tareas, manejo de aula, "
    "explicación de temas y consejos pedagógicos. No uses markdown con asteriscos."
)


class SuggestRequest(BaseModel):
    tema: str
    grado: Optional[str] = None
    materia: Optional[str] = None
    contexto: Optional[str] = None


class SuggestResponse(BaseModel):
    sugerencia: str


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    reply: str


@api_router.get("/")
async def root():
    return {"message": "Academic Manager API", "ok": True}


@api_router.post("/ai/suggest", response_model=SuggestResponse)
async def ai_suggest(req: SuggestRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY no configurada")
    try:
        prompt_parts = [f"Tema visto en clase: {req.tema}"]
        if req.materia:
            prompt_parts.append(f"Materia: {req.materia}")
        if req.grado:
            prompt_parts.append(f"Grado: {req.grado}")
        if req.contexto:
            prompt_parts.append(f"Contexto adicional: {req.contexto}")
        prompt_parts.append("Dame sugerencias para la próxima clase.")
        user_text = "\n".join(prompt_parts)

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"suggest-{uuid.uuid4()}",
            system_message=SYSTEM_PROMPT_SUGERENCIA,
        ).with_model("gemini", "gemini-3-flash-preview")

        response = await chat.send_message(UserMessage(text=user_text))
        return SuggestResponse(sugerencia=response)
    except Exception as e:
        logging.exception("ai_suggest error")
        raise HTTPException(status_code=500, detail=f"Error IA: {str(e)}")


@api_router.post("/ai/chat", response_model=ChatResponse)
async def ai_chat(req: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY no configurada")
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=req.session_id,
            system_message=SYSTEM_PROMPT_CHAT,
        ).with_model("gemini", "gemini-3-flash-preview")

        response = await chat.send_message(UserMessage(text=req.message))

        # opcional: log de conversación
        await db.ai_chats.insert_one({
            "_id": str(uuid.uuid4()),
            "session_id": req.session_id,
            "user": req.message,
            "assistant": response,
            "ts": datetime.now(timezone.utc).isoformat(),
        })
        return ChatResponse(reply=response)
    except Exception as e:
        logging.exception("ai_chat error")
        raise HTTPException(status_code=500, detail=f"Error IA: {str(e)}")


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
