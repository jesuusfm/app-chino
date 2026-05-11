import json
import requests
from bs4 import BeautifulSoup
import time
import re

# URLs base
BASE_URL = "https://resources.allsetlearning.com/chinese/grammar/"

# Mapeo manual de títulos problemáticos a URLs correctas
MANUAL_URL_MAPPING = {
    "Expressing excessiveness with \"tai\"": "Intensifying_with_%22tai..._le%22",
    "The \"also\" adverb \"hai\"": "The_%22also%22_adverb_%22ye%22",
    "Bei sentences": "Bei_sentence",
    "Placement of question words": "Placement_of_question_words",
    "Wanting to do something with \"yao\"": "Wanting_to_do_something_with_%22yao%22",
    "Auxiliary verb \"yao\" and its multiple meanings": "Auxiliary_verb_%22yao%22_and_its_multiple_meanings",
}

def title_to_url(title):
    """Convierte un título a su URL correspondiente"""
    
    # Verificar mapeo manual primero
    if title in MANUAL_URL_MAPPING:
        return MANUAL_URL_MAPPING[title]
    
    # Casos especiales conocidos
    special_cases = {
        "Using \"ba\" sentences": "Using_%22ba%22_sentences",
        "Comparing \"cai\" and \"jiu\"": "Comparing_%22cai%22_and_%22jiu%22",
        "Expressing lateness with \"cai\"": "Expressing_lateness_with_%22cai%22",
        "Simultaneous tasks with \"yibian\"": "Simultaneous_tasks_with_%22yibian%22",
        "Expressing \"only\" with \"zhi\"": "Expressing_%22only%22_with_%22zhi%22",
        "Direction complement": "Direction_complement",
        "Potential complement": "Potential_complement",
        "Expressing \"almost\" using \"chadian\"": "Expressing_%22almost%22_using_%22chadian%22",
        "Expressing \"have to\" with \"budebu\"": "Expressing_%22have_to%22_with_%22budebu%22",
    }
    
    if title in special_cases:
        return special_cases[title]
    
    # Conversión automática
    url = title
    # Reemplazar comillas rectas por %22
    url = url.replace('"', '%22')
    # Reemplazar espacios por guiones bajos
    url = url.replace(' ', '_')
    # Reemplazar otros caracteres especiales
    url = url.replace('+', '%2B')
    url = url.replace('...', '...')
    
    return url

def clean_text(text):
    """Limpia texto HTML"""
    if not text:
        return ""
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def extract_examples_from_table(table):
    """Extrae ejemplos de una tabla HTML"""
    examples = []
    rows = table.find_all('tr')[1:]  # Skip header
    
    for row in rows:
        cols = row.find_all('td')
        if len(cols) >= 2:
            # Intentar extraer estructura con pinyin
            col_text = cols[0].get_text()
            lines = [l.strip() for l in col_text.split('\n') if l.strip()]
            
            chinese = ""
            pinyin = ""
            english = ""
            
            # Buscar caracteres chinos
            for line in lines:
                if re.search(r'[\u4e00-\u9fff]', line):
                    chinese = clean_text(line)
                elif re.match(r'^[A-Z][a-z]+', line):
                    pinyin = clean_text(line)
            
            # El inglés está en la última columna
            if len(cols) >= 2:
                english = clean_text(cols[-1].get_text())
            
            if chinese and english:
                examples.append({
                    "chinese": chinese,
                    "pinyin": pinyin,
                    "english": english
                })
    
    return examples[:12]  # Máximo 12 ejemplos

def scrape_grammar_point(title, url):
    """Scrape una página de gramática individual"""
    try:
        full_url = BASE_URL + url
        print(f"  📄 {title}")
        print(f"     {full_url}")
        
        response = requests.get(full_url, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extraer estructuras
        structures = []
        structure_headers = soup.find_all(string=re.compile(r'Structure', re.I))
        for header in structure_headers[:3]:
            parent = header.find_parent(['h2', 'h3', 'h4'])
            if parent:
                # Buscar el div/elemento siguiente
                next_div = parent.find_next(['div', 'p', 'blockquote'])
                if next_div:
                    pattern = clean_text(next_div.get_text())
                    if pattern and 5 < len(pattern) < 150:
                        # Buscar explicación
                        explanation = ""
                        next_p = next_div.find_next('p')
                        if next_p:
                            explanation = clean_text(next_p.get_text())[:300]
                        
                        structures.append({
                            "pattern": pattern,
                            "explanation": explanation
                        })
        
        # Extraer ejemplos
        examples = []
        tables = soup.find_all('table')
        for table in tables[:2]:
            examples.extend(extract_examples_from_table(table))
        
        # Extraer primer párrafo como usage
        usage = ""
        content = soup.find('div', id='mw-content-text')
        if content:
            paras = content.find_all('p', recursive=False)
            for p in paras[:3]:
                text = clean_text(p.get_text())
                if text and len(text) > 50:
                    usage = text[:600]
                    break
        
        # Puntos relacionados
        related = []
        see_also = soup.find(string=re.compile(r'See also', re.I))
        if see_also:
            parent = see_also.find_parent(['h2', 'h3'])
            if parent:
                ul = parent.find_next('ul')
                if ul:
                    for li in ul.find_all('li')[:5]:
                        link_text = clean_text(li.get_text())
                        if link_text:
                            related.append(link_text)
        
        return {
            "structures": structures if structures else [],
            "examples": examples if examples else [],
            "usage": usage,
            "relatedPoints": related
        }
        
    except requests.exceptions.HTTPError as e:
        if '404' in str(e):
            print(f"     ⚠️ Página no encontrada (404)")
        else:
            print(f"     ❌ Error HTTP: {e}")
        return None
    except Exception as e:
        print(f"     ❌ Error: {str(e)}")
        return None

def main():
    """Función principal"""
    print("""
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🚀 SCRAPER AUTOMÁTICO DE GRAMÁTICA HSK                ║
║                                                          ║
║   Procesa TODOS los niveles automáticamente             ║
║   leyendo los títulos directamente del JSON             ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    """)
    
    print("📖 Cargando grammar-all-levels.json...\n")
    with open('src/data/grammar-all-levels.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    stats = {
        'total': 0,
        'updated': 0,
        'failed': 0,
        'skipped': 0
    }
    
    # Procesar solo HSK 1, 3, 4 (HSK 2 ya está completo)
    target_levels = ['HSK 1', 'HSK 3', 'HSK 4']
    
    for item in data:
        level = item['level']
        
        if level not in target_levels:
            continue
        
        category = item['category']
        print(f"\n{'='*70}")
        print(f"📚 {level} - {category}")
        print(f"{'='*70}\n")
        
        for point in item['points']:
            title = point['title']
            stats['total'] += 1
            
            # Verificar si ya tiene datos detallados
            has_data = (
                point.get('examples') and len(point['examples']) > 0 and 
                point['examples'][0].get('pinyin', '')
            )
            
            if has_data:
                print(f"  ⏭️  {title} (ya tiene datos)")
                stats['skipped'] += 1
                continue
            
            # Generar URL
            url = title_to_url(title)
            
            # Scrape
            scraped = scrape_grammar_point(title, url)
            
            if scraped and (scraped['examples'] or scraped['structures']):
                # Actualizar
                if scraped['structures']:
                    point['structures'] = scraped['structures']
                if scraped['examples']:
                    point['examples'] = scraped['examples']
                if scraped['usage']:
                    point['usage'] = scraped['usage']
                if scraped['relatedPoints']:
                    point['relatedPoints'] = scraped['relatedPoints']
                
                print(f"     ✅ Actualizado ({len(scraped['examples'])} ejemplos)")
                stats['updated'] += 1
            else:
                print(f"     ❌ Sin datos")
                stats['failed'] += 1
            
            # Delay anti-spam
            time.sleep(0.3)
    
    # Guardar
    print(f"\n{'='*70}")
    print("💾 Guardando cambios en grammar-all-levels.json...")
    with open('src/data/grammar-all-levels.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    # Resumen final
    print(f"\n{'='*70}")
    print("✨ RESUMEN FINAL")
    print(f"{'='*70}")
    print(f"Total procesados:  {stats['total']}")
    print(f"✅ Actualizados:   {stats['updated']}")
    print(f"⏭️  Ya tenían datos: {stats['skipped']}")
    print(f"❌ Fallidos:       {stats['failed']}")
    
    if stats['total'] > 0:
        success_rate = (stats['updated'] / (stats['total'] - stats['skipped']) * 100) if (stats['total'] - stats['skipped']) > 0 else 0
        print(f"\n📊 Tasa de éxito: {success_rate:.1f}%")
    
    print(f"\n🎉 ¡Proceso completado!")

if __name__ == "__main__":
    main()
