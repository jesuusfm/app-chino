"""
Reconocimiento de caracteres chinos usando PyTorch
Modelo: hanzi_model_10classes.pth
"""

import torch
import torch.nn as nn
import numpy as np
from PIL import Image, ImageDraw
import os

class HanziNet(nn.Module):
    """Red neuronal para reconocimiento de caracteres chinos"""
    def __init__(self, input_size, num_classes):
        super(HanziNet, self).__init__()
        
        # Arquitectura con BatchNorm: 65536 → 1024 → 512 → 256 → num_classes
        self.fc1 = nn.Linear(input_size, 1024)
        self.bn1 = nn.BatchNorm1d(1024)
        self.fc2 = nn.Linear(1024, 512)
        self.bn2 = nn.BatchNorm1d(512)
        self.fc3 = nn.Linear(512, 256)
        self.bn3 = nn.BatchNorm1d(256)
        self.fc4 = nn.Linear(256, num_classes)
        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(0.4)  # Match training dropout
    
    def forward(self, x):
        # Flatten si es necesario
        if len(x.shape) > 2:
            x = x.view(x.size(0), -1)
        
        x = self.fc1(x)
        x = self.bn1(x)
        x = self.relu(x)
        x = self.dropout(x)
        
        x = self.fc2(x)
        x = self.bn2(x)
        x = self.relu(x)
        x = self.dropout(x)
        
        x = self.fc3(x)
        x = self.bn3(x)
        x = self.relu(x)
        x = self.dropout(x)
        
        x = self.fc4(x)
        return x

class PyTorchRecognizer:
    def __init__(self, model_path=None):
        if model_path is None:
            current_dir = os.path.dirname(__file__)
            model_path = os.path.join(current_dir, '..', '..', 'ml-model', 'hanzi_model_10classes.pth')
        
        # Cargar checkpoint
        self.checkpoint = torch.load(model_path, map_location=torch.device('cpu'))
        
        # Crear modelo
        self.model = HanziNet(
            self.checkpoint['input_size'],
            self.checkpoint['num_classes']
        )
        
        # Cargar pesos
        self.model.load_state_dict(self.checkpoint['model_state_dict'])
        self.model.eval()
        
        # Obtener mapeos
        self.char_to_idx = self.checkpoint['char_to_idx']
        self.idx_to_char = self.checkpoint['idx_to_char']
        
        print(f"✅ Modelo PyTorch cargado")
        print(f"✅ {self.checkpoint['num_classes']} clases: {list(self.idx_to_char.values())}")
        print(f"✅ Input size: {self.checkpoint['input_size']}")
    
    def preprocess_strokes(self, strokes, image_size=256):
        """
        Convierte trazos en una imagen de 256x256
        """
        # Crear imagen en blanco (fondo blanco)
        img = Image.new('L', (image_size, image_size), color=255)
        draw = ImageDraw.Draw(img)
        
        if not strokes or len(strokes) == 0:
            return img
        
        # Obtener límites de todos los puntos
        all_points = []
        for stroke in strokes:
            all_points.extend(stroke)
        
        if not all_points:
            return img
        
        xs = [p['x'] for p in all_points]
        ys = [p['y'] for p in all_points]
        
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        
        # Calcular escala manteniendo aspecto
        range_x = max_x - min_x if max_x > min_x else 1
        range_y = max_y - min_y if max_y > min_y else 1
        max_range = max(range_x, range_y)
        
        # Centrar y dejar margen mínimo (5% del tamaño) - similar a las muestras
        margin = image_size * 0.05
        scale = (image_size - 2 * margin) / max_range
        offset_x = (image_size - range_x * scale) / 2
        offset_y = (image_size - range_y * scale) / 2
        
        # Dibujar cada trazo
        for stroke in strokes:
            if len(stroke) < 2:
                continue
            
            # Normalizar y escalar puntos
            points = []
            for p in stroke:
                x = (p['x'] - min_x) * scale + offset_x
                y = (p['y'] - min_y) * scale + offset_y
                points.append((x, y))
            
            # Dibujar línea con grosor similar a las muestras de entrenamiento
            draw.line(points, fill=0, width=12)
        
        return img
    
    def recognize(self, strokes, top_k=5):
        """
        Reconoce caracteres a partir de trazos
        """
        try:
            # Preprocesar trazos
            img = self.preprocess_strokes(strokes)
            
            # Convertir a array numpy y normalizar
            img_array = np.array(img, dtype=np.float32) / 255.0
            
            # Aplanar a vector de 65536 (256x256)
            img_flat = img_array.flatten()
            
            # Convertir a tensor de PyTorch
            input_tensor = torch.from_numpy(img_flat).unsqueeze(0)  # (1, 65536)
            
            # Inferencia
            with torch.no_grad():
                output = self.model(input_tensor)
                # Aplicar softmax para obtener probabilidades
                probs = torch.softmax(output, dim=1)[0]
            
            # Convertir a numpy
            probs = probs.numpy()
            
            print(f"🔍 Probabilidades: {probs}", flush=True)
            print(f"🔍 Top valor: {np.max(probs)}, Índice: {np.argmax(probs)}", flush=True)
            
            # Obtener top-k resultados
            top_indices = np.argsort(probs)[-top_k:][::-1]
            
            print(f"🔍 Top {top_k} índices: {top_indices}", flush=True)
            print(f"🔍 idx_to_char keys type: {type(list(self.idx_to_char.keys())[0])}", flush=True)
            print(f"🔍 idx_to_char keys: {list(self.idx_to_char.keys())}", flush=True)
            
            results = []
            for idx in top_indices:
                # Probar tanto int como string
                idx_int = int(idx)
                idx_str = str(idx)
                
                print(f"🔍 Buscando índice {idx_int} (int) o '{idx_str}' (str)...", flush=True)
                
                character = None
                if idx_int in self.idx_to_char:
                    character = self.idx_to_char[idx_int]
                elif idx_str in self.idx_to_char:
                    character = self.idx_to_char[idx_str]
                
                if character:
                    confidence = float(probs[idx])
                    
                    print(f"  ✓ {character}: {confidence:.4f}", flush=True)
                    
                    results.append({
                        'character': character,
                        'confidence': confidence,
                        'ordinal': ord(character)
                    })
                else:
                    print(f"  ✗ No encontrado en idx_to_char", flush=True)
            
            return results
            
        except Exception as e:
            print(f"❌ Error en reconocimiento: {e}")
            import traceback
            traceback.print_exc()
            return []

# Singleton
_recognizer = None

def get_pytorch_recognizer():
    global _recognizer
    if _recognizer is None:
        _recognizer = PyTorchRecognizer()
    return _recognizer
