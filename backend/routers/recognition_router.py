"""
Router para reconocimiento de caracteres chinos
"""

from fastapi import APIRouter, HTTPException, File, UploadFile
from pydantic import BaseModel
from typing import List, Dict
from .pytorch_recognizer import get_pytorch_recognizer
from PIL import Image
import io
import numpy as np

router = APIRouter(prefix="/recognize", tags=["recognition"])

class Point(BaseModel):
    x: float
    y: float

class RecognizeRequest(BaseModel):
    strokes: List[List[Point]]
    top_k: int = 5

class RecognitionResult(BaseModel):
    character: str
    confidence: float
    ordinal: int

@router.post("/chinese-image", response_model=List[RecognitionResult])
async def recognize_chinese_image(image: UploadFile = File(...)):
    """
    Reconoce un carácter chino a partir de una imagen PNG del canvas
    
    - **image**: Imagen PNG del canvas
    """
    try:
        # Leer imagen
        contents = await image.read()
        pil_image = Image.open(io.BytesIO(contents))
        
        # Convertir a escala de grises
        gray_image = pil_image.convert('L')
        
        # Crear trazos simulados desde la imagen (simplificado)
        # Para mejor rendimiento, el frontend debería enviar los trazos directamente
        img_array = np.array(gray_image)
        
        # Obtener reconocedor PyTorch
        rec = get_pytorch_recognizer()
        
        # Por ahora, devolver mensaje de que se debe usar el endpoint de trazos
        raise HTTPException(
            status_code=400, 
            detail="Por favor usa el endpoint /recognize/chinese con los trazos directamente"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en reconocimiento de imagen: {str(e)}")

@router.post("/chinese", response_model=List[RecognitionResult])
async def recognize_chinese(request: RecognizeRequest):
    """
    Reconoce un carácter chino a partir de trazos dibujados
    
    - **strokes**: Lista de trazos, cada trazo es una lista de puntos (x, y)
    - **top_k**: Número de resultados a devolver (por defecto 5)
    """
    try:
        # Convertir Pydantic models a dicts
        strokes = [[{"x": p.x, "y": p.y} for p in stroke] for stroke in request.strokes]
        
        # Obtener reconocedor PyTorch
        rec = get_pytorch_recognizer()
        
        # Reconocer
        results = rec.recognize(strokes, top_k=request.top_k)
        
        return results
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en reconocimiento: {str(e)}")

@router.get("/health")
async def health_check():
    """Verifica que el modelo esté cargado"""
    try:
        rec = get_pytorch_recognizer()
        return {
            "status": "ok",
            "model_loaded": True,
            "model_type": "PyTorch",
            "num_classes": rec.checkpoint['num_classes'],
            "classes": list(rec.idx_to_char.values())
        }
    except Exception as e:
        return {
            "status": "error",
            "model_loaded": False,
            "error": str(e)
        }
