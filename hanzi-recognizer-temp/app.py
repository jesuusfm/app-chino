from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sys
import os

# Añadir el router del backend al path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend', 'routers'))

app = Flask(__name__, static_folder='.')
CORS(app)

recognizer = None
classes = []

def init_model():
    global recognizer, classes
    from pytorch_recognizer import PyTorchRecognizer
    recognizer = PyTorchRecognizer()
    classes = list(recognizer.idx_to_char.values())
    print(f"✅ Modelo PyTorch cargado — {len(classes)} clases: {classes}")

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/classes', methods=['GET'])
def get_classes():
    return jsonify({'classes': classes})

@app.route('/recognize', methods=['POST'])
def recognize():
    try:
        data = request.json
        # strokes: [[[x, y], [x, y], ...], [...]]  — lista de listas de puntos
        strokes_raw = data.get('strokes', [])

        if not strokes_raw:
            return jsonify({'error': 'No se proporcionaron trazos'}), 400

        # Convertir [[x, y], ...] → [{'x': x, 'y': y}, ...] por cada trazo
        strokes = [
            [{'x': p[0], 'y': p[1]} for p in stroke]
            for stroke in strokes_raw
        ]

        results = recognizer.recognize(strokes, top_k=10)

        return jsonify({'predictions': results, 'success': True})

    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'model_loaded': recognizer is not None, 'classes': classes})

if __name__ == '__main__':
    print("Cargando modelo PyTorch (10 clases)…")
    init_model()
    print("Servidor listo → http://localhost:5001")
    app.run(debug=False, host='0.0.0.0', port=5001)

