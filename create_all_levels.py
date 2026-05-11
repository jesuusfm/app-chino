import json

# Cargar HSK 2 actual detallado
with open('src/data/grammar-detailed.json', 'r', encoding='utf-8') as f:
    hsk2 = json.load(f)

# Crear estructura básica para otros niveles
grammar_all = []

# HSK 1 básico
hsk1_categories = {
    'Sentence Patterns': [
        'Basic sentence order',
        'Connecting nouns with shi',
        'Simple noun + adjective sentences',
        'Expressing excessively with tai'
    ],
    'Time Words': [
        'Time words and word order',
        'Before a specific time with yiqian',
        'After a specific time with yihou'
    ],
    'Numbers and Measure Words': [
        'Measure word ge',
        'Age with sui',
        'Structure of times (basic)',
        'Structure of dates',
        'Counting money'
    ],
    'Particles': [
        'Questions with ne',
        'Yes-no questions with ma',
        'Expressing possession with de',
        'Expressing completion with le'
    ],
    'Adverbs': [
        'Standard negation with bu',
        'The also adverb ye',
        'The all adverb dou',
        'Negation of you with mei'
    ],
    'Verbs': [
        'Expressing actions in progress with zai',
        'Expressing existence with you',
        'Using the verb jiao',
        'Polite requests with qing'
    ],
    'Auxiliary Verbs': [
        'Expressing will with hui',
        'Expressing would like to with xiang',
        'Expressing ability or possibility with neng'
    ]
}

for cat, points in hsk1_categories.items():
    grammar_all.append({
        'level': 'HSK 1',
        'category': cat,
        'points': [{
            'title': p,
            'structures': [{'pattern': 'Click to expand for details', 'explanation': 'Visit AllSet Learning Wiki'}],
            'examples': []
        } for p in points]
    })

# Agregar HSK 2 con detalles completos
for item in hsk2:
    item['level'] = 'HSK 2'
    grammar_all.append(item)

# HSK 3 básico
hsk3_categories = {
    'Adjectives': [
        'Adjectives with -ji le',
        'Reduplication of adjectives',
        'Turning adjectives into adverbs'
    ],
    'Adverbs': [
        'Expressing again in the past with you',
        'Expressing all along with yizhi',
        'Expressing finally with zhongyu',
        'Expressing lateness with cai',
        'Expressing only with zhi',
        'Simultaneous tasks with yibian'
    ],
    'Complements': [
        'Direction complement',
        'Potential complement',
        'Result complements',
        'Result complement -xiaqu'
    ],
    'Conditional Statements': [
        'Expressing as long as with zhiyao',
        'Expressing only if with zhiyou'
    ],
    'Sentence Patterns': [
        'Using ba sentences',
        'Using bei sentences',
        'Expressing the more the more with yue yue',
        'Expressing purpose with weile',
        'Expressing every with question words'
    ],
    'Comparisons': [
        'Comparing cai and jiu',
        'Comparing gang and gangcai',
        'Basic comparisons with yiyang'
    ],
    'Conjunctions': [
        'Expressing or in statements',
        'Offering choices with haishi'
    ]
}

for cat, points in hsk3_categories.items():
    grammar_all.append({
        'level': 'HSK 3',
        'category': cat,
        'points': [{
            'title': p,
            'structures': [{'pattern': 'Click to expand for details', 'explanation': 'Visit AllSet Learning Wiki'}],
            'examples': []
        } for p in points]
    })

# HSK 4 básico  
hsk4_categories = {
    'Adverbs': [
        'Expressing almost using chadian',
        'Expressing have to with budebu',
        'Expressing had better with zuihao',
        'Expressing even with shenzhi',
        'Expressing concern with kongpa',
        'Expressing just with gang'
    ],
    'Conjunctions': [
        'A softer but with buguo',
        'Expressing in addition with haiyou',
        'Two words for but',
        'Using er to explain contrasting ideas'
    ],
    'Conditional Statements': [
        'Expressing unless with chufei',
        'Expressing even if with jishi',
        'Expressing no matter with buguan',
        'Expressing no matter with wulun'
    ],
    'Sentence Patterns': [
        'Expressing even with lian and dou',
        'Events in quick succession with yi jiu',
        'Many types of not only but also',
        'Expressing all with suoyou',
        'Expressing one of with zhiyi'
    ],
    'Complements': [
        'Advanced uses of direction complement -qilai',
        'Potential complement'
    ],
    'Cause/Effect': [
        'Expressing due to with youyu',
        'Expressing since with jiran',
        'Expressing therefore with yinci'
    ]
}

for cat, points in hsk4_categories.items():
    grammar_all.append({
        'level': 'HSK 4',
        'category': cat,
        'points': [{
            'title': p,
            'structures': [{'pattern': 'Click to expand for details', 'explanation': 'Visit AllSet Learning Wiki'}],
            'examples': []
        } for p in points]
    })

# HSK 5 básico
hsk5_categories = {
    'Advanced Patterns': [
        'Complex ba constructions',
        'Passive voice with bei',
        'Expressing whether or not with shifou',
        'Expressing it turns out with yuanlai'
    ],
    'Conjunctions': [
        'Expressing otherwise with fouze',
        'Expressing on the contrary with xiangfan'
    ],
    'Sentence Patterns': [
        'Expressing no wonder with guaibude',
        'Rhetorical questions with mofei'
    ]
}

for cat, points in hsk5_categories.items():
    grammar_all.append({
        'level': 'HSK 5',
        'category': cat,
        'points': [{
            'title': p,
            'structures': [{'pattern': 'Click to expand for details', 'explanation': 'Visit AllSet Learning Wiki'}],
            'examples': []
        } for p in points]
    })

# HSK 6 básico
hsk6_categories = {
    'Advanced Patterns': [
        'Literary patterns',
        'Classical expressions',
        'Formal written Chinese'
    ],
    'Idioms and Set Phrases': [
        'Common chengyu patterns',
        'Four-character idioms',
        'Classical allusions'
    ]
}

for cat, points in hsk6_categories.items():
    grammar_all.append({
        'level': 'HSK 6',
        'category': cat,
        'points': [{
            'title': p,
            'structures': [{'pattern': 'Click to expand for details', 'explanation': 'Visit AllSet Learning Wiki'}],
            'examples': []
        } for p in points]
    })

# Guardar
with open('src/data/grammar-all-levels.json', 'w', encoding='utf-8') as f:
    json.dump(grammar_all, f, ensure_ascii=False, indent=2)

total_cats = len(grammar_all)
total_points = sum(len(cat['points']) for cat in grammar_all)

print(f'✅ Creado grammar-all-levels.json')
print(f'📚 {total_cats} categorías gramaticales')
print(f'📝 {total_points} puntos gramaticales')
print(f'HSK 1: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 1")} puntos (básico)')
print(f'HSK 2: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 2")} puntos (DETALLADO)')
print(f'HSK 3: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 3")} puntos (básico)')
print(f'HSK 4: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 4")} puntos (básico)')
print(f'HSK 5: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 5")} puntos (básico)')
print(f'HSK 6: {sum(len(c["points"]) for c in grammar_all if c["level"] == "HSK 6")} puntos (básico)')
