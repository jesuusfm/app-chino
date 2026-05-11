# INSTRUCCIONES PARA INICIAR LA APLICACIÓN

## 🚀 Paso 1: Iniciar el Backend

Abre una terminal de PowerShell y ejecuta:

```powershell
cd backend
python main.py
```

Deberías ver algo como:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

## 🌐 Paso 2: Iniciar el Frontend

Abre OTRA terminal (deja la primera corriendo) y ejecuta:

```powershell
npm run dev
```

Deberías ver:
```
VITE v7.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
```

## ✅ Verificar que Todo Funciona

1. Abre http://localhost:8000/docs - Deberías ver la documentación de la API
2. Abre http://localhost:5173 - Deberías ver la aplicación
3. Ve a Vocabulary, haz click en una palabra
4. Click en "Add to Learning" - Debería funcionar ahora

## ❌ Si Tienes Errores

### Error: "Backend is not running"
- Verifica que hayas instalado las dependencias: `pip install -r requirements.txt` (dentro de la carpeta backend)
- Verifica que Python esté instalado: `python --version`
- Verifica que el puerto 8000 no esté ocupado

### Error: "Module not found"
Ejecuta en la carpeta backend:
```powershell
pip install -r requirements.txt
```

### Error de CORS
Ya está configurado para aceptar requests de localhost:5173

## 🔧 Script Rápido

También puedes usar (en Windows):
```powershell
.\start-backend.bat
```

Esto instalará dependencias y arrancará el servidor automáticamente.
