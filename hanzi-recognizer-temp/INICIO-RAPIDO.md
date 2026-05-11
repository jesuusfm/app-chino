# ⚡ INICIO RÁPIDO

## Opción 1: Instalación automática (Windows)

### 1. Instalar dependencias
```bash
pip install -r requirements.txt
```

### 2. Iniciar servidor
Ejecuta uno de estos archivos:
- `start.bat` (doble clic)
- O en PowerShell: `.\start.ps1`

### 3. Abrir navegador
Ve a: **http://localhost:5001**

---

## Opción 2: Instalación manual

### 1. Crear entorno virtual (recomendado)
```bash
python -m venv venv
venv\Scripts\activate
```

### 2. Instalar dependencias
```bash
pip install -r requirements.txt
```

### 3. Iniciar servidor
```bash
python app.py
```

### 4. Usar la app
Abre tu navegador en: **http://localhost:5001**

---

## ✨ ¡Eso es todo!

Ahora puedes dibujar caracteres chinos y obtener predicciones instantáneas usando el modelo PyTorch.

### Caracteres disponibles:
El modelo actualmente reconoce estos 10 caracteres chinos:
- Consulta los caracteres disponibles ejecutando el servidor

### Tips:
- Dibuja en el centro del canvas
- Usa trazos claros y firmes
- Ajusta el grosor según necesites
- Sigue el orden tradicional de trazos si es posible

---

## 🔧 Si algo no funciona:

1. Verifica que Python esté instalado: `python --version`
2. Verifica que las dependencias estén instaladas: `pip list`
3. Asegúrate de que el modelo existe en: `../ml-model/hanzi_model_10classes.pth`
4. Revisa que el puerto 5001 esté libre
5. Mira los logs en la consola para ver errores

---

## 📝 Nota sobre el modelo

Esta aplicación usa el modelo de reconocimiento PyTorch del proyecto principal.
NO necesitas descargar ningún archivo adicional de HuggingFace.
