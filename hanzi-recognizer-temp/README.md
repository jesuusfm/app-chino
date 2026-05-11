# 🖌️ Reconocedor de Hanzi (Caracteres Chinos)

Aplicación web para reconocer caracteres chinos dibujados a mano usando PyTorch con el modelo ya incluido en el proyecto.

## 🚀 Instalación Rápida

### 1. Instalar dependencias

```bash
pip install -r requirements.txt
```

### 2. Iniciar el servidor

```bash
python app.py
```

El servidor se iniciará en `http://localhost:5001`

### 3. Usar la aplicación

1. Abre tu navegador en `http://localhost:5001`
2. Dibuja un carácter chino en el canvas blanco
3. Ajusta el grosor del trazo según prefieras
4. Haz clic en "🔍 Reconocer"
5. ¡Ve las predicciones con sus niveles de confianza!

## 📁 Estructura del proyecto

```
hanzi-recognizer-temp/
├── app.py                 # Servidor Flask con PyTorch
├── index.html            # Interfaz web con canvas
├── requirements.txt      # Dependencias Python
├── start.bat / start.ps1 # Scripts de inicio
└── README.md            # Este archivo
```

**Nota:** Esta aplicación usa el modelo PyTorch ubicado en `../ml-model/hanzi_model_10classes.pth`

## 🎨 Características

- ✅ Canvas interactivo para dibujar con mouse o touch
- ✅ Ajuste de grosor del trazo
- ✅ Reconocimiento en tiempo real usando PyTorch
- ✅ Top 5 predicciones con niveles de confianza
- ✅ Interfaz responsive (funciona en móvil)
- ✅ Diseño moderno con gradientes
- ✅ Captura de trazos (no solo imagen final)

## 🔧 Tecnologías

- **Backend:** Python, Flask, PyTorch
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **IA:** Red neuronal personalizada entrenada con caracteres chinos

## 💡 Consejos de uso

1. **Dibuja claro:** Usa trazos firmes y claros
2. **Centra el carácter:** Dibuja en el centro del canvas
3. **Tamaño adecuado:** No dibujes demasiado pequeño ni grande
4. **Orden de trazos:** Intenta seguir el orden tradicional de trazos

## 🐛 Solución de problemas

### El servidor no inicia
- Verifica que instalaste todas las dependencias: `pip install -r requirements.txt`
- Asegúrate de tener Python 3.8 o superior
- Verifica que el modelo existe en `../ml-model/hanzi_model_10classes.pth`

### No reconoce caracteres
- Intenta dibujar más claro y centrado
- Ajusta el grosor del trazo
- Asegúrate de que el servidor esté corriendo
- El modelo actual reconoce 10 clases de caracteres chinos

### Error "CORS" en el navegador
- Asegúrate de acceder desde `http://localhost:5001` y no desde `file://`
