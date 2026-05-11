# HSK Chinese Learning App

Aplicación web para aprender vocabulario chino HSK con sistema de repetición espaciada (Spaced Repetition System).

## 🚀 Características

- 📚 **Vocabulario HSK completo** - Base de datos con palabras de todos los niveles HSK (old-1 a old-6)
- 🧠 **Aprendizaje Espaciado** - Algoritmo SM-2 para optimizar la retención de memoria
- 📊 **Estadísticas de Progreso** - Seguimiento de palabras aprendidas, precisión y rachas
- 🎴 **Flashcards Interactivas** - Tarjetas con efecto flip 3D para práctica
- 📈 **5 Palabras Diarias** - Sistema que te presenta 5 palabras nuevas cada día
- 🔄 **Repaso Inteligente** - Palabras previas aparecen en el momento óptimo para repasar

## 🛠️ Tecnologías

### Frontend
- React 18
- Vite
- TailwindCSS
- React Router

### Backend
- FastAPI (Python)
- SQLAlchemy
- SQLite
- Algoritmo SM-2 de repetición espaciada

## 📦 Instalación

### Requisitos Previos
- Node.js 16+ y npm
- Python 3.8+
- pip

### 1. Clonar e instalar dependencias del frontend

```bash
npm install
```

### 2. Instalar dependencias del backend

```bash
cd backend
pip install -r requirements.txt
cd ..
```

## 🚀 Ejecutar la Aplicación

### Opción 1: Usando el script (Windows)

```bash
start-backend.bat
```

En otra terminal:
```bash
npm run dev
```

### Opción 2: Manual

**Terminal 1 - Backend:**
```bash
cd backend
python main.py
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

La app estará disponible en:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Documentación API: http://localhost:8000/docs

## 📖 Uso

1. **Vocabulary List** - Explora todas las palabras HSK por nivel
2. **Flashcards** - Practica con el sistema de aprendizaje espaciado:
   - Voltea la tarjeta para ver pinyin y significado
   - Califica qué tan bien recordaste (0-5)
   - El sistema ajusta automáticamente cuándo volver a mostrarla
3. **Sentence Generator** - Genera frases de ejemplo (próximamente)

## 🧮 Sistema de Calificación (SM-2)

Después de revelar cada tarjeta, califica tu memoria:

- **0 - Forgot**: No la recordaste en absoluto
- **1 - Hard**: Incorrecta, pero recordaste al verla
- **2 - Difficult**: Correcta pero muy difícil
- **3 - Good**: Correcta con algo de esfuerzo
- **4 - Easy**: Correcta con ligera duda
- **5 - Perfect**: Recordada perfectamente

El intervalo entre repasos se ajusta según tu calificación.

## 📊 API Endpoints

- `GET /api/daily-words` - Obtener 5 palabras nuevas + repasos del día
- `POST /api/submit-attempt` - Registrar intento de recuerdo
- `GET /api/stats` - Estadísticas generales del usuario
- `GET /api/progress` - Progreso del día actual
- `DELETE /api/reset` - Reiniciar progreso (desarrollo)

## 🗄️ Base de Datos

SQLite con tablas:
- `users` - Usuarios
- `learned_words` - Palabras aprendidas con datos SRS
- `attempts` - Histórico de intentos
- `daily_progress` - Progreso diario

## 🎨 Estructura del Proyecto

```
app-chino/
├── backend/               # FastAPI backend
│   ├── main.py           # Punto de entrada
│   ├── database.py       # Configuración DB
│   ├── models.py         # Modelos SQLAlchemy
│   ├── schemas.py        # Esquemas Pydantic
│   ├── spaced_repetition.py  # Algoritmo SM-2
│   └── routers/
│       └── learning.py   # Endpoints de aprendizaje
├── src/
│   ├── components/       # Componentes React
│   ├── data/            # Datos HSK JSON
│   └── services/        # API client
└── public/

```

## 🔮 Próximas Características

- [ ] Generador de frases con IA
- [ ] Modo de práctica de escritura
- [ ] Pronunciación con audio
- [ ] Múltiples usuarios
- [ ] Exportar progreso
- [ ] Temas personalizables

## 📝 Licencia

MIT

## 👨‍💻 Desarrollo

Para contribuir o hacer cambios:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request
