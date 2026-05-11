# 🚀 OPCIONES PARA USAR EL RECONOCEDOR

Tu disco está lleno y no se pudo instalar PyTorch (~116 MB).

## ✅ MEJOR OPCIÓN: Usar el backend principal

Ya tienes un backend funcionando con PyTorch instalado. Usa esa opción:

### Paso 1: Inicia tu backend principal
```bash
cd ..
cd backend
python main.py
```

### Paso 2: Abre el HTML que usa el backend principal
Simplemente abre en tu navegador:
```
hanzi-recognizer-temp/index-backend-principal.html
```

O haz doble clic en ese archivo.

**Este archivo ya está configurado para conectarse a `http://localhost:8000/api/recognize`**

---

## 📁 Archivos disponibles:

### ✅ index-backend-principal.html
- **USA ESTE** si ya tienes tu backend corriendo
- Se conecta automáticamente a localhost:8000
- No requiere instalar nada adicional

### ⚠️ index.html  
- Requiere ejecutar app.py (servidor standalone)
- Necesita PyTorch instalado
- NO FUNCIONA ahora mismo por falta de espacio

### ⚠️ app.py
- Servidor Flask standalone
- Necesita PyTorch (no instalado por falta de espacio)
- Usa este solo si liberas espacio e instalas torch

---

## 🎯 TL;DR (Demasiado largo, no leí)

**Solución rápida:**

1. Abre una terminal
2. `cd backend`
3. `python main.py`
4. Abre `hanzi-recognizer-temp/index-backend-principal.html` en tu navegador
5. ¡Dibuja y reconoce caracteres chinos!

---

## ❓ ¿Necesitas instalar PyTorch?

Solo si quieres usar el servidor standalone (app.py).

```bash
# Libera espacio primero, luego:
pip install torch --index-url https://download.pytorch.org/whl/cpu
python app.py
```

Pero honestamente, es más fácil usar tu backend que ya funciona.
