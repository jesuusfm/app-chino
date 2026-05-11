import json
import time

# Cargar el archivo actual
with open('src/data/grammar-all-levels.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

# Primer batch de scraping - HSK 1 (primeros 5 puntos ya scrapeados)
hsk1_scraped = {
    "Basic sentence order": {
        "structures": [
            {"pattern": "Subject + Verb", "explanation": "You can form very simple sentences with just two words."},
            {"pattern": "Subject + Verb + Object", "explanation": "This is the same as in English (SVO word order)."}
        ],
        "examples": [
            {"chinese": "你们吃。", "pinyin": "Nǐmen chī.", "english": "You eat."},
            {"chinese": "他笑。", "pinyin": "Tā xiào.", "english": "He laughs."},
            {"chinese": "我读。", "pinyin": "Wǒ dú.", "english": "I read."},
            {"chinese": "你去。", "pinyin": "Nǐ qù.", "english": "You go."},
            {"chinese": "他们吃肉。", "pinyin": "Tāmen chī ròu.", "english": "They eat meat."},
            {"chinese": "你喝茶吗？", "pinyin": "Nǐ hē chá ma?", "english": "Do you drink tea?"},
            {"chinese": "我去学校。", "pinyin": "Wǒ qù xuéxiào.", "english": "I go to school."},
            {"chinese": "他说中文。", "pinyin": "Tā shuō Zhōngwén.", "english": "He speaks Chinese."}
        ],
        "usage": "In its most basic form, Chinese word order is very similar to English word order. Subject-Verb or Subject-Verb-Object patterns form the foundation of Chinese sentences.",
        "relatedPoints": ["Word order", "Time words and word order", "Topic-comment sentences", "Indicating location with 'zai' before verbs"]
    },
    "Standard negation with \"bu\"": {
        "structures": [
            {"pattern": "Subject + 不 + Verb + Object", "explanation": "The standard way to negate verbs in Chinese is with 不 (bù)."},
            {"pattern": "Subject + 不 + Adjective", "explanation": "Adjectives are negated the same way as verbs."}
        ],
        "examples": [
            {"chinese": "他们不是坏孩子。", "pinyin": "Tāmen bù shì huài háizi.", "english": "They are not bad kids."},
            {"chinese": "我们不喝酒。", "pinyin": "Wǒmen bù hējiǔ.", "english": "We don't drink alcohol."},
            {"chinese": "我今天不想工作。", "pinyin": "Wǒ jīntiān bù xiǎng gōngzuò.", "english": "I don't want to work today."},
            {"chinese": "你不喜欢我吗？", "pinyin": "Nǐ bù xǐhuan wǒ ma?", "english": "Do you not like me?"},
            {"chinese": "我不饿。", "pinyin": "Wǒ bù è.", "english": "I'm not hungry."},
            {"chinese": "这个不贵。", "pinyin": "Zhège bù guì.", "english": "This is not expensive."},
            {"chinese": "公司不大。", "pinyin": "Gōngsī bù dà.", "english": "The company is not big."}
        ],
        "usage": "不 (bù) is generally used to negate a verb in the present or future, or to talk about what you do not do, as a habit. Almost all verbs can be negated with 不 (bù) unless you're talking about the past. The only verb that can never be negated with 不 (bù) is 有 (yǒu).",
        "negativeForm": {
            "pattern": "Subject + 不 + Verb/Adjective",
            "examples": [
                {"chinese": "老板今天很不高兴。", "pinyin": "Lǎobǎn jīntiān hěn bù gāoxìng.", "english": "The boss is very unhappy today."},
                {"chinese": "我哥哥不高，但是很帅。", "pinyin": "Wǒ gēge bù gāo, dànshì hěn shuài.", "english": "My older brother is not tall, but he is very handsome."}
            ]
        },
        "relatedPoints": ["Negation of 'you' with 'mei'", "Negation of past actions with 'meiyou'", "Comparing 'bu' and 'mei'"]
    },
    "The \"all\" adverb \"dou\"": {
        "structures": [
            {"pattern": "Subject + 都 + Verb Phrase", "explanation": "都 (dōu) is used to express 'all' and appears after the subject."}
        ],
        "examples": [
            {"chinese": "你们都认识John吗？", "pinyin": "Nǐmen dōu rènshi John ma?", "english": "Do you all know John?"},
            {"chinese": "他们都在上海。", "pinyin": "Tāmen dōu zài Shànghǎi.", "english": "They are all in Shanghai."},
            {"chinese": "明天我们都可以去。", "pinyin": "Míngtiān wǒmen dōu kěyǐ qù.", "english": "Tomorrow we all can go."},
            {"chinese": "我们两个都爱你。", "pinyin": "Wǒmen liǎng gè dōu ài nǐ.", "english": "The two of us both love you.", "note": "都 can mean 'both' when referring to two items"},
            {"chinese": "我和我太太都不吃肉。", "pinyin": "Wǒ hé wǒ tàitai dōu bù chī ròu.", "english": "Neither my wife nor I eat meat.", "note": "都 with negation means 'neither'"},
            {"chinese": "她和她老公都没有工作。", "pinyin": "Tā hé tā lǎogōng dōu méiyǒu gōngzuò.", "english": "Neither she nor her husband has a job."}
        ],
        "usage": "The adverb 都 (dōu) is used to express 'all' in Chinese. It appears after the subject and before the verb. A common mistake is to put 都 (dōu) at the beginning of the sentence. Chinese doesn't normally use a special word for 'both' like English does - it just uses 都 (dōu). For negative cases with two items, 都 can translate as 'neither'.",
        "relatedPoints": ["'Ye' and 'dou' together", "The 'also' adverb 'ye'", "Emphasizing quantity with 'dou'"]
    },
    "Questions with \"ne\"": {
        "structures": [
            {"pattern": "Topic + 呢？", "explanation": "Ask 'what about...?' or 'how about...?' by adding 呢 (ne) after the topic."},
            {"pattern": "[Missing Person/Thing] + 呢？", "explanation": "Use 呢 (ne) alone to ask where someone or something is."}
        ],
        "examples": [
            {"chinese": "你好吗？", "pinyin": "Nǐ hǎo ma?", "english": "How are you?"},
            {"chinese": "我很好。你呢？", "pinyin": "Wǒ hěn hǎo. Nǐ ne?", "english": "I'm fine. And you?"},
            {"chinese": "这个很好，那个呢？", "pinyin": "Zhège hěn hǎo, nàge ne?", "english": "This one is good. What about that one?"},
            {"chinese": "我在家，你呢？", "pinyin": "Wǒ zài jiā. Nǐ ne?", "english": "I'm at home. What about you?"},
            {"chinese": "你爸爸是上海人，你妈妈呢？", "pinyin": "Nǐ bàba shì Shànghǎi rén, nǐ māma ne?", "english": "Your father is Shanghainese. And your mom?"},
            {"chinese": "钱呢？", "pinyin": "Qián ne?", "english": "Where's the money?", "note": "Asking where something is"},
            {"chinese": "你妈妈呢？", "pinyin": "Nǐ māma ne?", "english": "Where's your mom?"},
            {"chinese": "我的手机呢？", "pinyin": "Wǒ de shǒujī ne?", "english": "Where's my cell phone?"}
        ],
        "usage": "The particle 呢 (ne) can be used to ask reciprocal questions, also known as 'bounce back' questions. It's a simple way to return a question after being asked it. 呢 (ne) can also be used alone to ask where someone or something is, when you expect the listener knows what you're talking about.",
        "relatedPoints": ["Yes-no questions with 'ma'", "Tag questions with 'ma'", "Softening the tone of questions with 'ne'", "Modal particle 'ne'"]
    },
    "Yes-no questions with \"ma\"": {
        "structures": [
            {"pattern": "Statement + 吗？", "explanation": "Convert any statement into a yes/no question by adding 吗 (ma)."}
        ],
        "examples": [
            {"chinese": "你喜欢咖啡吗？", "pinyin": "Nǐ xǐhuan kāfēi ma?", "english": "Do you like coffee?"},
            {"chinese": "你是大学生吗？", "pinyin": "Nǐ shì dàxuéshēng ma?", "english": "Are you a college student?"},
            {"chinese": "他是老板吗？", "pinyin": "Tā shì lǎobǎn ma?", "english": "Is he the boss?"},
            {"chinese": "你喜欢她吗？", "pinyin": "Nǐ xǐhuan tā ma?", "english": "Do you like her?"},
            {"chinese": "你想家吗？", "pinyin": "Nǐ xiǎng jiā ma?", "english": "Do you miss home?"},
            {"chinese": "你们明天见面吗？", "pinyin": "Nǐmen míngtiān jiànmiàn ma?", "english": "Are you going to meet tomorrow?"},
            {"chinese": "妈妈会做饭吗？", "pinyin": "Māma huì zuòfàn ma?", "english": "Does mom know how to cook?"}
        ],
        "usage": "The question particle 吗 (ma) is a simple way to form questions in Chinese. By placing 吗 (ma) on the end of a statement, you convert it into a yes/no question. You could think of 吗 (ma) as being like a question mark you say out loud. Important: Do not add 吗 (ma) to a sentence that's already a question (containing question words like 谁, 什么, etc.).",
        "relatedPoints": ["Tag questions with 'ma'", "Affirmative-negative questions", "Questions with 'ne'", "Placement of question words", "Advanced yes-no questions with 'ma'"]
    }
}

# Función para actualizar los puntos de gramática
def update_grammar_point(data, level, category, title, scraped_data):
    for item in data:
        if item['level'] == level and item['category'] == category:
            for point in item['points']:
                if point['title'] == title:
                    point['structures'] = scraped_data.get('structures', point['structures'])
                    point['examples'] = scraped_data.get('examples', point['examples'])
                    point['usage'] = scraped_data.get('usage', point.get('usage', ''))
                    if 'negativeForm' in scraped_data:
                        point['negativeForm'] = scraped_data['negativeForm']
                    if 'relatedPoints' in scraped_data:
                        point['relatedPoints'] = scraped_data['relatedPoints']
                    print(f"✅ Actualizado: {title}")
                    return True
    print(f"❌ No encontrado: {title}")
    return False

# Actualizar HSK 1 con los datos scrapeados
print("📝 Actualizando HSK 1...\n")

# Mapeo de títulos a categorías y datos scrapeados
hsk1_updates = [
    ("Sentence Patterns", "Basic sentence order", hsk1_scraped["Basic sentence order"]),
    ("Adverbs", "Standard negation with bu", hsk1_scraped["Standard negation with \"bu\""]),
    ("Adverbs", "The all adverb dou", hsk1_scraped["The \"all\" adverb \"dou\""]),
    ("Particles", "Questions with ne", hsk1_scraped["Questions with \"ne\""]),
    ("Particles", "Yes-no questions with ma", hsk1_scraped["Yes-no questions with \"ma\""])
]

updated_count = 0
for category, title, scraped_data in hsk1_updates:
    if update_grammar_point(data, "HSK 1", category, title, scraped_data):
        updated_count += 1

print(f"\n✨ Total actualizado: {updated_count} puntos de gramática HSK 1")

# Guardar el archivo actualizado
with open('src/data/grammar-all-levels.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print("\n💾 Archivo grammar-all-levels.json actualizado correctamente")
print("\n📊 Estado actual:")
print("   HSK 1: 5 puntos detallados (de 27 total)")
print("   HSK 2: 24 puntos detallados ✅")
print("   HSK 3: 0 puntos detallados (de 25 total)")
print("   HSK 4: 0 puntos detallados (de 24 total)")
print("   HSK 5: 0 puntos detallados (de 8 total)")
print("   HSK 6: 0 puntos detallados (de 6 total)")
print("\n🔄 Siguiente paso: Scrapear más puntos HSK 1 y otros niveles...")
