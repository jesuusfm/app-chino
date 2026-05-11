"""
Script de prueba para el reconocedor de caracteres chinos
"""

from routers.chinese_recognizer import get_recognizer

# Cargar reconocedor
print("🔄 Cargando modelo...")
recognizer = get_recognizer()

# Ejemplo de trazos para 我 (wǒ)
test_strokes = [
    [{'x': 208, 'y': 0}, {'x': 199, 'y': 119}, {'x': 94, 'y': 341}],
    [{'x': 0, 'y': 461}, {'x': 781, 'y': 520}, {'x': 915, 'y': 520}, {'x': 999, 'y': 479}],
    [{'x': 189, 'y': 167}, {'x': 213, 'y': 209}, {'x': 238, 'y': 826}, {'x': 268, 'y': 934}, {'x': 203, 'y': 910}],
    [{'x': 303, 'y': 514}, {'x': 94, 'y': 766}],
    [{'x': 462, 'y': 17}, {'x': 497, 'y': 586}, {'x': 522, 'y': 688}, {'x': 646, 'y': 886}, {'x': 796, 'y': 1000}],
    [{'x': 716, 'y': 628}, {'x': 462, 'y': 916}],
    [{'x': 696, 'y': 101}, {'x': 771, 'y': 155}, {'x': 835, 'y': 251}]
]

print("\n🎯 Probando reconocimiento...")
results = recognizer.recognize(test_strokes, top_k=3)

print("\n📊 Resultados:")
for i, result in enumerate(results, 1):
    print(f"{i}. {result['character']} - Confianza: {result['confidence']:.2%}")

print("\n✅ Prueba completada!")
