from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import os
from openai import OpenAI
from dotenv import load_dotenv
from sqlalchemy.orm import Session

from database import get_db
from models import User
from auth import require_premium

load_dotenv()

router = APIRouter()

# Initialize DeepSeek client
client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

class WordExplanationRequest(BaseModel):
    hanzi: str

class WordExplanationResponse(BaseModel):
    hanzi: str
    explanation: str

@router.post("/word-explanation", response_model=WordExplanationResponse)
async def get_word_explanation(
    request: WordExplanationRequest,
    current_user: User = Depends(require_premium),
    db: Session = Depends(get_db)
):
    """
    🌟 PREMIUM FEATURE 🌟
    Get AI-powered explanation for a Chinese word including:
    - Example sentence
    - Radical explanation
    - Simple usage example
    
    Requires premium subscription.
    """
    if not os.getenv("DEEPSEEK_API_KEY"):
        raise HTTPException(status_code=500, detail="DeepSeek API key not configured")
    
    try:
        # Create a structured prompt template
        prompt = f"""Analiza "{request.hanzi}" siguiendo ESTE FORMATO EXACTO (copia la estructura):

📝 **Palabra: {request.hanzi}**

🔤 **Radicales:**
[Radical] - [significado]

💬 **Frase de ejemplo:**
- Chino: [frase]
- Pinyin: [pinyin]
- Español: [traducción]

📖 **Explicación:**
[2-3 líneas sobre uso]

✨ **Consejo:**
[tip para recordar]

PROHIBIDO: saludos, "aquí tienes", "claro", preguntas finales, emojis al final."""

        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {
                    "role": "system", 
                    "content": """Profesor HSK. Responde SOLO con el formato solicitado.
NUNCA añadas: saludos, introducciones, despedidas, preguntas finales.
Empieza con 📝, termina con el consejo.
Usa **negrita** en palabras clave."""
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.3,
            max_tokens=500
        )
        
        explanation = response.choices[0].message.content
        
        # Post-process to remove common unwanted patterns
        unwanted_phrases = [
            r"¡Claro!.*?\n+",
            r"Aquí tienes.*?\n+",
            r"Por supuesto.*?\n+",
            r"¿Te gustaría.*?$",
            r"¿Quieres.*?$",
            r"😊.*?$",
            r"🙂.*?$",
        ]
        
        import re
        for pattern in unwanted_phrases:
            explanation = re.sub(pattern, "", explanation, flags=re.IGNORECASE | re.MULTILINE)
        
        explanation = explanation.strip()
        
        return WordExplanationResponse(
            hanzi=request.hanzi,
            explanation=explanation
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calling DeepSeek API: {str(e)}")
