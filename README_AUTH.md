# 🎓 Hanyu - Chinese Learning App

Sistema completo de aprendizaje de chino con autenticación y funcionalidades premium.

## 🚀 Configuración Inicial

### 1. Instalar Dependencias del Backend

```bash
cd backend
pip install -r requirements.txt
```

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la carpeta `backend`:

```env
DEEPSEEK_API_KEY=tu_api_key_aqui
```

### 3. Migrar la Base de Datos

```bash
# Añadir campo created_at a learned_words
python migrate_db.py

# Añadir campos de autenticación a users
python migrate_auth.py
```

### 4. Iniciar el Backend

```bash
python main.py
```

El servidor estará disponible en `http://localhost:8000`

### 5. Instalar Dependencias del Frontend

```bash
cd ..
npm install
```

### 6. Iniciar el Frontend

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

## 👤 Sistema de Usuarios

### Roles:
- **Free** (Gratuito): Acceso básico a vocabulario, flashcards, gramática, lectura
- **Premium**: Acceso a funcionalidades avanzadas con IA
- **Admin**: Control total del sistema

### Funcionalidades por Nivel:

#### 🆓 FREE (Gratuito):
- ✅ Búsqueda y exploración de vocabulario HSK
- ✅ Sistema de flashcards con repetición espaciada
- ✅ 5 palabras nuevas por día
- ✅ Gramática por niveles
- ✅ Lecturas (diálogos e historias)
- ✅ Generador de frases

#### ⭐ PREMIUM:
- ✅ Todo lo de FREE
- ✅ **AI Study Helper** - Explicaciones detalladas con IA (DeepSeek)
  - Análisis de radicales
  - Frases de ejemplo contextuales
  - Consejos mnemotécnicos
  - Explicaciones personalizadas
- 🔜 Más funcionalidades premium próximamente

## 🔐 Autenticación

### Registro de Usuario:
1. Abre la app
2. Click en "Register here"
3. Completa: username, email, password
4. Inicia sesión automáticamente

### Login:
1. Ingresa username y password
2. El token JWT se guarda en localStorage
3. Duración del token: 7 días

### Actualizar a Premium:

**Opción 1: Endpoint API (para testing)**
```bash
POST http://localhost:8000/api/auth/upgrade-premium
Authorization: Bearer {tu_token}
Content-Type: application/json

{
  "months": 1
}
```

**Opción 2: Desde la base de datos (desarrollo)**
```python
# Ejecutar en Python con la base de datos
import sqlite3
from datetime import datetime, timedelta

conn = sqlite3.connect('backend/hsk_learning.db')
cursor = conn.cursor()

# Actualizar usuario a premium
cursor.execute("""
    UPDATE users 
    SET role = 'premium',
        subscription_expires = ?
    WHERE username = 'tu_usuario'
""", (datetime.utcnow() + timedelta(days=30),))

conn.commit()
conn.close()
```

## 🎯 Límites y Restricciones

### Usuarios FREE:
- ✅ 5 palabras nuevas por día
- ❌ Sin acceso a AI Study Helper
- ❌ Sin funcionalidades premium futuras

### Usuarios PREMIUM:
- ✅ 5 palabras nuevas por día (mismo límite)
- ✅ Acceso completo a AI Study Helper
- ✅ Todas las funcionalidades premium

## 🔧 Desarrollo

### Estructura del Proyecto:

```
app-chino/
├── backend/
│   ├── main.py                 # Servidor FastAPI
│   ├── models.py               # Modelos SQLAlchemy
│   ├── auth.py                 # Sistema de autenticación JWT
│   ├── database.py             # Configuración DB
│   ├── migrate_db.py           # Migración created_at
│   ├── migrate_auth.py         # Migración autenticación
│   ├── routers/
│   │   ├── auth_router.py      # Endpoints de auth
│   │   ├── learning.py         # Endpoints de aprendizaje
│   │   └── ai_helper.py        # Endpoints AI (PREMIUM)
│   └── hsk_learning.db         # Base de datos SQLite
├── src/
│   ├── components/
│   │   ├── Login.jsx           # Pantalla de login
│   │   ├── Register.jsx        # Pantalla de registro
│   │   ├── Layout.jsx          # Layout con info de usuario
│   │   └── WordDetailModal.jsx # Modal con AI Helper
│   ├── contexts/
│   │   └── AuthContext.jsx     # Context de autenticación
│   └── services/
│       └── api.js              # Cliente API con tokens
└── README_AUTH.md              # Este archivo
```

### Añadir Nueva Funcionalidad Premium:

1. **En el backend** (Python):
```python
from auth import require_premium

@router.get("/mi-funcion-premium")
async def mi_funcion(current_user: User = Depends(require_premium)):
    # Solo usuarios premium pueden acceder
    return {"data": "premium content"}
```

2. **En el frontend** (React):
```jsx
import { useAuth } from '../contexts/AuthContext';

function MiComponente() {
    const { isPremium } = useAuth();
    
    if (!isPremium()) {
        return <div>⭐ Premium Feature</div>;
    }
    
    return <div>Contenido premium...</div>;
}
```

## 🛡️ Seguridad

- Contraseñas hasheadas con bcrypt
- Tokens JWT con expiración
- CORS configurado para localhost
- **IMPORTANTE**: Cambiar `SECRET_KEY` en `auth.py` para producción
- **IMPORTANTE**: Usar HTTPS en producción

## 📊 Base de Datos

### Tablas principales:
- `users` - Usuarios con autenticación y roles
- `learned_words` - Palabras en aprendizaje
- `attempts` - Intentos de práctica
- `daily_progress` - Progreso diario

## 🚨 Solución de Problemas

### "Unauthorized" al usar AI Helper:
- Verifica que el usuario tenga rol "premium"
- Verifica que el token esté en localStorage
- Revisa que el token no haya expirado

### "Daily limit reached":
- Solo se pueden añadir 5 palabras nuevas por día
- Espera hasta mañana o usa "Review All Learned"

### Error de migración:
```bash
# Si hay problemas, puedes recrear la base de datos:
rm hsk_learning.db
python main.py  # Crea tablas nuevas
python migrate_db.py
python migrate_auth.py
```

## 💰 Monetización (Futuro)

Ideas para funcionalidades premium:
- ✅ AI Study Helper (Implementado)
- 🔜 Límite de palabras ilimitado por día
- 🔜 Estadísticas avanzadas y gráficos
- 🔜 Exportar progreso a PDF
- 🔜 Modo offline
- 🔜 Contenido exclusivo premium
- 🔜 Clases en video
- 🔜 Ejercicios interactivos avanzados

## 📝 Notas

- El sistema está preparado para integrar pagos (Stripe, PayPal, etc.)
- Por ahora, premium se activa manualmente vía API o base de datos
- Todos los usuarios existentes antes de la autenticación tienen password: `password123`

---

¿Preguntas? Revisa el código o contacta al equipo de desarrollo.
