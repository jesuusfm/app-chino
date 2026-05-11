import json
import requests
from bs4 import BeautifulSoup
import time
import re

# URLs base
BASE_URL = "https://resources.allsetlearning.com/chinese/grammar/"

# Mapeo de títulos HSK a URLs (sin comillas escapadas en los títulos del JSON)
HSK_URLS = {
    "HSK 1": {
        "Connecting nouns with shi": "Connecting_nouns_with_%22shi%22",
        "Simple noun + adjective sentences": "Simple_%22noun_%2B_adjective%22_sentences",
        "Expressing excessiveness with tai": "Expressing_excessive_with_%22tai%22",
        "The also adverb ye": "The_%22also%22_adverb_%22ye%22",
        "The also adverb hai": "The_%22also%22_adverb_%22hai%22",
        "Placement of question words": "Placement_of_question_words",
        "Wanting to do something with yao": "Wanting_to_do_something_with_%22yao%22",
        "Auxiliary verb yao and its multiple meanings": "Auxiliary_verb_%22yao%22_and_its_multiple_meanings",
        "Negation of you with mei": "Negation_of_%22you%22_with_%22mei%22",
        "Expressing completion with le": "Expressing_completion_with_%22le%22",
        "Change of state with le": "Change_of_state_with_%22le%22",
        "Negation of past actions with meiyou": "Negation_of_past_actions_with_%22meiyou%22",
        "Expressing existence with zai": "Expressing_existence_with_%22zai%22",
        "Special cases with zai": "Special_cases_with_%22zai%22",
        "Indicating location with zai before verbs": "Indicating_location_with_%22zai%22_before_verbs",
        "Expressing possession with you": "Expressing_possession_with_%22you%22",
        "Expressing close possession without de": "Expressing_close_possession_without_%22de%22",
        "Modifying nouns with phrase + de": "Modifying_nouns_with_phrase_%2B_%22de%22",
        "Structural particle de": "Structural_particle_%22de%22",
        "Expressing duration with le": "Expressing_duration_with_%22le%22",
        "Measure words for counting": "Measure_words_for_counting",
        "Measure words in quantity questions": "Measure_words_in_quantity_questions",
    },
    "HSK 3": {
        "Using ba sentences": "Using_%22ba%22_sentences",
        "Bei sentences": "Bei_sentences", 
        "Comparing cai and jiu": "Comparing_%22cai%22_and_%22jiu%22",
        "Expressing earliness with jiu": "Expressing_earliness_with_%22jiu%22",
        "Expressing lateness with cai": "Expressing_lateness_with_%22cai%22",
        "Events in quick succession with yi... jiu": "Events_in_quick_succession_with_%22yi..._jiu%22",
        "Expressing the only two possibilities": "Expressing_the_only_two_possibilities",
        "Comparing youdian and yidian": "Comparing_%22youdian%22_and_%22yidian%22",
        "Moderating positive adjectives with hai": "Moderating_positive_adjectives_with_%22hai%22",
        "Expressing along with with suizhe": "Expressing_%22along_with%22_with_%22suizhe%22",
        "Appearance with kanqilai": "Appearance_with_%22kanqilai%22",
        "Result complement": "Result_complement",
        "Direction complement": "Direction_complement",
        "Potential complement": "Potential_complement",
        "Degree complement": "Degree_complement",
        "Comparing hen and bucuo": "Comparing_%22hen%22_and_%22bucuo%22",
        "Expressing already with yijing": "Expressing_%22already%22_with_%22yijing%22",
        "Expressing about to happen with kuai...le": "Expressing_%22about_to_happen%22_with_%22kuai..._le%22",
        "Expressing experience with guo": "Expressing_experience_with_%22guo%22",
        "Aspect particle zhe": "Aspect_particle_%22zhe%22",
        "Simultaneous tasks with yibian": "Simultaneous_tasks_with_%22yibian%22",
        "Expressing through with tongguo": "Expressing_%22through%22_with_%22tongguo%22",
        "Limiting scope with jiu": "Limiting_scope_with_%22jiu%22",
        "Expressing only with zhi": "Expressing_%22only%22_with_%22zhi%22",
        "Expressing all with shenme dou": "Expressing_%22all%22_with_%22shenme_dou%22",
    },
    "HSK 4": {
        "Expressing almost using chadian": "Expressing_%22almost%22_using_%22chadian%22",
        "Expressing have to with budebu": "Expressing_%22have_to%22_with_%22budebu%22",
        "Comparing er and liang": "Comparing_%22er%22_and_%22liang%22",
        "Emphasizing quantity with dou": "Emphasizing_quantity_with_%22dou%22",
        "Expressing ever with cengjing": "Expressing_%22ever%22_with_%22cengjing%22",
        "Expressing always with conglai": "Expressing_%22always%22_with_%22conglai%22",
        "Expressing not anymore with le": "Expressing_%22not_anymore%22_with_%22le%22",
        "Expressing already with le": "Expressing_%22already%22_with_%22le%22",
        "Comparing youdian and yidian": "Comparing_%22youdian%22_and_%22yidian%22",
        "Expressing a learned skill with hui": "Expressing_a_learned_skill_with_%22hui%22",
        "Expressing ability or possibility with neng": "Expressing_ability_or_possibility_with_%22neng%22",
        "Expressing permission with keyi": "Expressing_permission_with_%22keyi%22",
        "Comparing hui keyi and neng": "Comparing_%22hui%22_%22keyi%22_and_%22neng%22",
        "Causative verbs": "Causative_verbs",
        "Reduplication of verbs": "Reduplication_of_verbs",
        "Verb reduplication with yi": "Verb_reduplication_with_%22yi%22",
        "Comparing verbs with yi and dao": "Comparing_verbs_with_%22yi%22_and_%22dao%22",
        "Expressing as a result with jieguo": "Expressing_%22as_a_result%22_with_%22jieguo%22",
        "Expressing in addition with zaishuo": "Expressing_%22in_addition%22_with_%22zaishuo%22",
        "Expressing even more with geng": "Expressing_%22even_more%22_with_%22geng%22",
        "Comparing geng and hai": "Comparing_%22geng%22_and_%22hai%22",
        "Expressing rather with ningke": "Expressing_%22rather%22_with_%22ningke%22",
        "Softening speech with ba": "Softening_speech_with_%22ba%22",
    }
}

def clean_text(text):
    """Limpia texto HTML"""
    if not text:
        return ""
    # Eliminar saltos de línea múltiples y espacios extras
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def extract_examples_from_table(table):
    """Extrae ejemplos de una tabla HTML"""
    examples = []
    rows = table.find_all('tr')[1:]  # Skip header row
    
    for row in rows:
        cols = row.find_all('td')
        if len(cols) >= 3:
            chinese = clean_text(cols[0].get_text())
            # Separar pinyin del chino si están juntos
            parts = chinese.split()
            
            # Intentar diferentes formatos
            if len(cols) == 3:
                # Formato: Chinese+Pinyin | English
                chinese_text = ' '.join([p for p in parts if not re.match(r'^[A-Za-z]+', p)])
                pinyin = ' '.join([p for p in parts if re.match(r'^[A-Z][a-z]+', p)])
                english = clean_text(cols[-1].get_text())
            elif len(cols) >= 4:
                # Formato con columnas separadas
                chinese_text = clean_text(cols[0].get_text())
                pinyin = clean_text(cols[1].get_text()) if len(cols) > 1 else ""
                english = clean_text(cols[-1].get_text())
            else:
                continue
            
            if chinese_text and english:
                example = {
                    "chinese": chinese_text,
                    "pinyin": pinyin,
                    "english": english
                }
                examples.append(example)
    
    return examples

def scrape_grammar_point(url):
    """Scrape una página de gramática individual"""
    try:
        print(f"  Scrapeando: {url}")
        response = requests.get(BASE_URL + url, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extraer estructuras
        structures = []
        structure_sections = soup.find_all(['h3', 'h4'], string=re.compile(r'Structure', re.I))
        for section in structure_sections:
            # Buscar el siguiente elemento con la estructura
            next_elem = section.find_next(['div', 'p', 'pre'])
            if next_elem:
                pattern = clean_text(next_elem.get_text())
                # Buscar explicación
                explanation_elem = next_elem.find_next('p')
                explanation = clean_text(explanation_elem.get_text()) if explanation_elem else ""
                
                if pattern and len(pattern) < 200:  # Evitar párrafos largos
                    structures.append({
                        "pattern": pattern,
                        "explanation": explanation[:300] if explanation else ""
                    })
        
        # Extraer ejemplos de tablas
        examples = []
        tables = soup.find_all('table')
        for table in tables[:3]:  # Limitar a las primeras 3 tablas
            table_examples = extract_examples_from_table(table)
            examples.extend(table_examples[:10])  # Max 10 ejemplos por tabla
        
        # Si no hay tablas, buscar ejemplos en divs
        if not examples:
            example_divs = soup.find_all('div', class_=re.compile(r'example|jiegou'))
            for div in example_divs[:10]:
                text = clean_text(div.get_text())
                # Separar chino, pinyin, inglés
                lines = [l.strip() for l in text.split('\n') if l.strip()]
                if len(lines) >= 2:
                    examples.append({
                        "chinese": lines[0],
                        "pinyin": lines[1] if len(lines) > 2 else "",
                        "english": lines[-1]
                    })
        
        # Extraer nota de uso (primer párrafo después del título)
        usage = ""
        intro_p = soup.find('div', id='mw-content-text')
        if intro_p:
            first_p = intro_p.find('p')
            if first_p:
                usage = clean_text(first_p.get_text())[:500]
        
        # Extraer puntos relacionados
        related_points = []
        see_also = soup.find(['h2', 'h3'], string=re.compile(r'See also', re.I))
        if see_also:
            ul = see_also.find_next('ul')
            if ul:
                for li in ul.find_all('li')[:5]:
                    link = li.find('a')
                    if link:
                        related_points.append(clean_text(link.get_text()))
        
        return {
            "structures": structures[:5] if structures else [],  # Max 5 estructuras
            "examples": examples[:12] if examples else [],  # Max 12 ejemplos
            "usage": usage if usage else "",
            "relatedPoints": related_points
        }
        
    except Exception as e:
        print(f"    ⚠️ Error: {str(e)}")
        return None

def update_grammar_json():
    """Actualiza el archivo JSON con datos scrapeados"""
    print("📖 Cargando grammar-all-levels.json...\n")
    
    with open('src/data/grammar-all-levels.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    total_updated = 0
    total_attempted = 0
    
    # Procesar cada nivel
    for level, urls in HSK_URLS.items():
        print(f"\n{'='*60}")
        print(f"📚 Procesando {level} ({len(urls)} puntos)")
        print(f"{'='*60}\n")
        
        for title, url in urls.items():
            total_attempted += 1
            
            # Scrape los datos
            scraped_data = scrape_grammar_point(url)
            
            if not scraped_data:
                print(f"  ❌ Falló: {title}")
                continue
            
            # Actualizar en el JSON
            updated = False
            for item in data:
                if item['level'] == level:
                    for point in item['points']:
                        if point['title'] == title:
                            # Actualizar solo si hay datos válidos
                            if scraped_data['structures']:
                                point['structures'] = scraped_data['structures']
                            if scraped_data['examples']:
                                point['examples'] = scraped_data['examples']
                            if scraped_data['usage']:
                                point['usage'] = scraped_data['usage']
                            if scraped_data['relatedPoints']:
                                point['relatedPoints'] = scraped_data['relatedPoints']
                            
                            updated = True
                            total_updated += 1
                            print(f"  ✅ {title}")
                            break
                if updated:
                    break
            
            if not updated:
                print(f"  ⚠️ No encontrado en JSON: {title}")
            
            # Delay para no sobrecargar el servidor
            time.sleep(0.5)
    
    # Guardar el archivo actualizado
    print(f"\n{'='*60}")
    print("💾 Guardando cambios...")
    with open('src/data/grammar-all-levels.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    print(f"\n{'='*60}")
    print("✨ RESUMEN FINAL")
    print(f"{'='*60}")
    print(f"Total intentados: {total_attempted}")
    print(f"Total actualizados: {total_updated}")
    print(f"Tasa de éxito: {(total_updated/total_attempted*100):.1f}%")
    print(f"\n📊 Estado por nivel:")
    print(f"   HSK 1: {len(HSK_URLS.get('HSK 1', {}))} puntos procesados")
    print(f"   HSK 2: 24 puntos (ya completado previamente)")
    print(f"   HSK 3: {len(HSK_URLS.get('HSK 3', {}))} puntos procesados")
    print(f"   HSK 4: {len(HSK_URLS.get('HSK 4', {}))} puntos procesados")
    print(f"\n🎉 ¡Scraping completado!")

if __name__ == "__main__":
    print("""
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🚀 SCRAPER COMPLETO DE GRAMÁTICA HSK                  ║
║                                                          ║
║   Este script scrapeará automáticamente todos los        ║
║   puntos gramaticales de HSK 1, 3 y 4 desde             ║
║   AllSet Learning Chinese Grammar Wiki                   ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    """)
    
    update_grammar_json()
