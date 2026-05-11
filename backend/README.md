# HSK Learning Backend

API backend para el sistema de aprendizaje espaciado de vocabulario HSK.

## Instalación

```bash
pip install -r requirements.txt
```

## Ejecutar el servidor

```bash
python main.py
```

O usando uvicorn directamente:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## API Endpoints

### GET /api/daily-words
Obtiene 5 palabras nuevas del día + palabras que necesitan repaso
- Query params: `username` (default: "default")
- Retorna: Lista de palabras con información de repetición espaciada

### POST /api/submit-attempt
Registra un intento de recordar una palabra
- Body: `{ "word_id": int, "quality": int }` (quality: 0-5)
- Actualiza el algoritmo de repetición espaciada SM-2

### GET /api/stats
Estadísticas del usuario
- Total de palabras
- Palabras dominadas
- Precisión
- Racha de días

### GET /api/progress
Progreso del día actual

### DELETE /api/reset
Reinicia todo el progreso (para testing)

## Algoritmo de Repetición Espaciada (SM-2)

El sistema usa el algoritmo SM-2 para determinar cuándo revisar cada palabra:

- **Quality 0-2**: Palabra olvidada, se reinicia el intervalo
- **Quality 3-5**: Palabra recordada, aumenta el intervalo
- El factor de facilidad se ajusta según la calidad de la respuesta
- Las palabras se marcan como "dominadas" después de intervalos largos (30+ días)

## Base de datos

SQLite con las siguientes tablas:
- `users`: Usuarios
- `learned_words`: Palabras aprendidas con datos de SRS
- `attempts`: Histórico de intentos
- `daily_progress`: Progreso diario
