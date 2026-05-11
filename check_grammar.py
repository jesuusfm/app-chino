import json

with open('src/data/grammar-all-levels.json', encoding='utf-8') as f:
    data = json.load(f)

levels = {}
for item in data:
    level = item['level']
    if level not in levels:
        levels[level] = []
    levels[level].append(item)

print("Distribución de puntos gramaticales por nivel:")
print("=" * 50)
for level in sorted(levels.keys()):
    cats = levels[level]
    total_points = sum(len(cat['points']) for cat in cats)
    print(f"{level}: {total_points} puntos en {len(cats)} categorías")
    for cat in cats:
        print(f"  - {cat['category']}: {len(cat['points'])} puntos")
