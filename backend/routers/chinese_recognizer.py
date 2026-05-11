"""
Reconocimiento de caracteres chinos usando el modelo TFLite
"""

import numpy as np
from PIL import Image
import io
import json
import os

# Importar TensorFlow
import tensorflow as tf

class ChineseCharacterRecognizer:
    def __init__(self, model_path=None, classes_path=None):
        if model_path is None:
            # Ruta relativa al modelo
            current_dir = os.path.dirname(__file__)
            model_path = os.path.join(current_dir, '..', '..', 'ml-model', 'cnn_chinese_hw', 
                                     'cnn_chinese_hw', 'data', 'hw_quant_model.tflite')
            classes_path = os.path.join(current_dir, '..', '..', 'ml-model', 'cnn_chinese_hw',
                                       'cnn_chinese_hw', 'data', 'hw_quant_classes.json')
        
        # Cargar modelo
        self.interpreter = tf.lite.Interpreter(model_path=model_path)
        self.interpreter.allocate_tensors()
        
        # Obtener detalles de input/output
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
        
        # Cargar mapeo de clases (ordinales a caracteres)
        with open(classes_path, 'r', encoding='utf-8') as f:
            self.classes = json.load(f)
        
        print(f"✅ Modelo cargado - Input shape: {self.input_details[0]['shape']}")
        print(f"✅ {len(self.classes)} clases de caracteres cargadas")
    
    def preprocess_strokes(self, strokes, image_size=28):
        """
        Convierte trazos en una imagen de 3 canales
        Optimizado para el modelo CNN
        """
        img = np.zeros((image_size, image_size, 3), dtype=np.uint8)
        
        if not strokes or len(strokes) == 0:
            return img.astype(np.float32) / 255.0
        
        # Normalizar coordenadas a espacio de imagen
        all_points = []
        for stroke in strokes:
            all_points.extend(stroke)
        
        if not all_points:
            return img.astype(np.float32) / 255.0
        
        xs = [p['x'] for p in all_points]
        ys = [p['y'] for p in all_points]
        
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        
        # Calcular escala manteniendo aspecto
        range_x = max_x - min_x if max_x > min_x else 1
        range_y = max_y - min_y if max_y > min_y else 1
        max_range = max(range_x, range_y)
        
        # Centrar y dejar margen
        margin = 2
        scale = (image_size - 2 * margin) / max_range
        offset_x = (image_size - range_x * scale) / 2
        offset_y = (image_size - range_y * scale) / 2
        
        # Dibujar trazos
        for stroke_idx, stroke in enumerate(strokes):
            for i in range(len(stroke)):
                # Normalizar y escalar punto
                x = int((stroke[i]['x'] - min_x) * scale + offset_x)
                y = int((stroke[i]['y'] - min_y) * scale + offset_y)
                
                # Asegurar límites
                x = max(0, min(image_size - 1, x))
                y = max(0, min(image_size - 1, y))
                
                # Dibujar punto con grosor
                for dx in range(-1, 2):
                    for dy in range(-1, 2):
                        px, py = x + dx, y + dy
                        if 0 <= px < image_size and 0 <= py < image_size:
                            # Canal 0: inicio de trazo
                            if i == 0:
                                img[py, px, 0] = 255
                            
                            # Canal 1: fin de trazo
                            if i == len(stroke) - 1:
                                img[py, px, 1] = 255
                            
                            # Canal 2: intensidad del trazo con fade
                            progress = i / max(len(stroke) - 1, 1)
                            intensity = int(255 * (1.0 - progress * 0.3))
                            img[py, px, 2] = max(img[py, px, 2], intensity)
                
                # Conectar puntos consecutivos
                if i > 0:
                    prev_x = int((stroke[i-1]['x'] - min_x) * scale + offset_x)
                    prev_y = int((stroke[i-1]['y'] - min_y) * scale + offset_y)
                    prev_x = max(0, min(image_size - 1, prev_x))
                    prev_y = max(0, min(image_size - 1, prev_y))
                    
                    # Interpolar puntos entre prev y actual
                    steps = max(abs(x - prev_x), abs(y - prev_y))
                    for step in range(steps):
                        t = step / max(steps, 1)
                        ix = int(prev_x + (x - prev_x) * t)
                        iy = int(prev_y + (y - prev_y) * t)
                        
                        if 0 <= ix < image_size and 0 <= iy < image_size:
                            progress = (i - 1 + t) / max(len(stroke) - 1, 1)
                            intensity = int(255 * (1.0 - progress * 0.3))
                            img[iy, ix, 2] = max(img[iy, ix, 2], intensity)
        
        # Normalizar a 0-1
        return img.astype(np.float32) / 255.0
    
    def recognize(self, strokes, top_k=5):
        """
        Reconoce caracteres a partir de trazos
        
        Args:
            strokes: Lista de trazos, cada trazo es una lista de dicts con 'x' y 'y'
            top_k: Número de resultados a devolver
            
        Returns:
            Lista de tuplas (carácter, confianza)
        """
        # Preprocesar
        img = self.preprocess_strokes(strokes)
        
        # Expandir dimensiones para batch
        input_data = np.expand_dims(img, axis=0).astype(np.float32)
        
        # Establecer tensor de entrada
        self.interpreter.set_tensor(self.input_details[0]['index'], input_data)
        
        # Ejecutar inferencia
        self.interpreter.invoke()
        
        # Obtener predicciones
        output_data = self.interpreter.get_tensor(self.output_details[0]['index'])[0]
        
        # Obtener top K resultados
        top_indices = np.argsort(output_data)[-top_k:][::-1]
        
        results = []
        for idx in top_indices:
            class_idx = int(idx)
            confidence = float(output_data[idx])
            
            # Obtener el ordinal Unicode de la clase
            if class_idx < len(self.classes):
                ordinal = self.classes[class_idx]
                character = chr(ordinal)  # Convertir ordinal a carácter
            else:
                ordinal = 0
                character = '?'
            
            results.append({
                'character': character,
                'confidence': confidence,
                'ordinal': ordinal
            })
        
        return results

# Instancia global
recognizer = None

def get_recognizer():
    """Obtiene o crea la instancia del reconocedor"""
    global recognizer
    if recognizer is None:
        recognizer = ChineseCharacterRecognizer()
    return recognizer
