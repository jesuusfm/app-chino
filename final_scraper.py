"""
Script de scraping masivo de gramática HSK desde AllSet Learning Wiki
Versión optimizada que busca y descarga automáticamente todos los puntos
"""

import json
import requests
from bs4 import BeautifulSoup
import time
import re
import urllib.parse

BASE_URL = "https://resources.allsetlearning.com/chinese/grammar/"

def title_to_url(title):
    """
    Convierte un título a URL, manejando las comillas correctamente
    """
    # Casos especiales conocidos que funcionaron
    known_working = {
        "Basic sentence order": "Basic_sentence_order",
        "Standard negation with bu": "Standard_negation_with_%22bu%22",
        "The all adverb dou": "The_%22all%22_adverb_%22dou%22",
        "Questions with ne": "Questions_with_%22ne%22",
        "Yes-no questions with ma": "Yes-no_questions_with_%22ma%22",
        "Connecting nouns with shi": "Connecting_nouns_with_%22shi%22",
        "Simple noun + adjective sentences": "Simple_%22noun_%2B_adjective%22_sentences",
        "The also adverb ye": "The_%22also%22_adverb_%22ye%22",
        "Negation of you with mei": "Negation_of_%22you%22_with_%22mei%22",
        "Expressing completion with le": "Expressing_completion_with_%22le%22",
        "Using ba sentences": "Using_%22ba%22_sentences",
        "Comparing cai and jiu": "Comparing_%22cai%22_and_%22jiu%22",
        "Expressing lateness with cai": "Expressing_lateness_with_%22cai%22",
        "Direction complement": "Direction_complement",
        "Potential complement": "Potential_complement",
        "Simultaneous tasks with yibian": "Simultaneous_tasks_with_%22yibian%22",
        "Expressing only with zhi": "Expressing_%22only%22_with_%22zhi%22",
        "Expressing almost using chadian": "Expressing_%22almost%22_using_%22chadian%22",
        "Expressing have to with budebu": "Expressing_%22have_to%22_with_%22budebu%22",
    }
    
    if title in known_working:
        return known_working[title]
    
    # Intentar conversión automática
    url = title
    # Reemplazar comillas con %22
    url = url.replace('"', '%22')
    url = url.replace('"', '%22')
    url = url.replace('"', '%22')
    # Reemplazar espacios
    url = url.replace(' ', '_')
    # Reemplazar +
    url = url.replace('+', '%2B')
    
    return url

def search_grammar_wiki(title):
    """Busca en la wiki de gramática y devuelve posibles URLs"""
    try:
        search_url = f"{BASE_URL}Special:Search?search={urllib.parse.quote(title)}"
        response = requests.get(search_url, timeout=10)
        if response.status_code == 200:
            soup = BeautifulSoup(response.content, 'html.parser')
            # Buscar el primer resultado
            first_result = soup.find('div', class_='mw-search-result-heading')
            if first_result:
                link = first_result.find('a')
                if link and link.get('href'):
                    # Extraer solo el nombre de la página
                    href = link.get('href')
                    page_name = href.split('/grammar/')[-1]
                    return page_name
    except:
        pass
    return None

def clean_text(text):
    if not text:
        return ""
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def extract_table_examples(table):
    """Extrae ejemplos de tablas de forma robusta"""
    examples = []
    
    for row in table.find_all('tr')[1:]:  # Skip header
        cells = row.find_all('td')
        if len(cells) < 2:
            continue
        
        # Procesar primera celda (chino + pinyin)
        first_cell_text = cells[0].get_text()
        lines = [l.strip() for l in first_cell_text.split('\n') if l.strip()]
        
        chinese = ""
        pinyin = ""
        
        for line in lines:
            if re.search(r'[\u4e00-\u9fff]', line):  # Contiene caracteres chinos
                chinese = clean_text(line)
            elif re.match(r'^[A-Z]', line) and not re.search(r'[\u4e00-\u9fff]', line):
                pinyin = clean_text(line)
        
        # Última celda es traducción al inglés
        english = clean_text(cells[-1].get_text())
        
        if chinese and english:
            examples.append({
                "chinese": chinese,
                "pinyin": pinyin,
                "english": english
            })
    
    return examples[:15]  # Máx 15 ejemplos

def scrape_page(url_part):
    """Scrape una página individual"""
    try:
        full_url = BASE_URL + url_part
        response = requests.get(full_url, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extraer estructuras
        structures = []
        for header in soup.find_all(['h2', 'h3'], string=re.compile('Structure', re.I)):
            content = header.find_next(['div', 'p', 'blockquote', 'pre'])
            if content:
                pattern = clean_text(content.get_text())
                if 10 < len(pattern) < 200:
                    explanation = ""
                    next_p = content.find_next('p')
                    if next_p:
                        explanation = clean_text(next_p.get_text())[:400]
                    
                    structures.append({
                        "pattern": pattern,
                        "explanation": explanation
                    })
            
            if len(structures) >= 5:
                break
        
        # Extraer ejemplos de tablas
        examples = []
        for table in soup.find_all('table')[:3]:
            examples.extend(extract_table_examples(table))
        
        # Usage (primer párrafo significativo)
        usage = ""
        content_div = soup.find('div', id='mw-content-text')
        if content_div:
            for p in content_div.find_all('p', limit=5):
                text = clean_text(p.get_text())
                if len(text) > 80:
                    usage = text[:700]
                    break
        
        # Related points
        related = []
        see_also_header = soup.find(['h2', 'h3'], string=re.compile('See also', re.I))
        if see_also_header:
            ul = see_also_header.find_next('ul')
            if ul:
                for li in ul.find_all('li')[:6]:
                    text = clean_text(li.get_text())
                    if text:
                        related.append(text)
        
        has_content = len(examples) > 0 or len(structures) > 0 or usage
        
        return {
            "structures": structures,
            "examples": examples,
            "usage": usage,
            "relatedPoints": related,
            "success": has_content
        }
        
    except Exception as e:
        return {"success": False, "error": str(e)}

def main():
    print("╔" + "═"*70 + "╗")
    print("║" + " "*70 + "║")
    print("║" + "  🚀 SCRAPER MASIVO DE GRAMÁTICA HSK - VERSIÓN FINAL".center(70) + "║")
    print("║" + " "*70 + "║")
    print("╚" + "═"*70 + "╝\n")
    
    # Cargar JSON
    with open('src/data/grammar-all-levels.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    stats = {'total': 0, 'updated': 0, 'skipped': 0, 'failed': 0}
    target_levels = ['HSK 1', 'HSK 3', 'HSK 4']
    
    for item in data:
        if item['level'] not in target_levels:
            continue
        
        print(f"\n{'─'*70}")
        print(f"📚 {item['level']} - {item['category']}")
        print(f"{'─'*70}")
        
        for point in item['points']:
            title = point['title']
            stats['total'] += 1
            
            # Skip si ya tiene datos
            has_data = (point.get('examples', []) and 
                       len(point['examples']) > 0 and 
                       point['examples'][0].get('pinyin'))
            
            if has_data:
                print(f"⏭️  {title}")
                stats['skipped'] += 1
                continue
            
            print(f"📥 {title}", end="  ")
            
            # Intentar con URL directa
            url = title_to_url(title)
            result = scrape_page(url)
            
            # Si falla, intentar búsqueda
            if not result['success']:
                print("🔍", end="")
                search_url = search_grammar_wiki(title)
                if search_url:
                    result = scrape_page(search_url)
            
            if result['success']:
                # Actualizar punto
                if result['structures']:
                    point['structures'] = result['structures']
                if result['examples']:
                    point['examples'] = result['examples']
                if result['usage']:
                    point['usage'] = result['usage']
                if result['relatedPoints']:
                    point['relatedPoints'] = result['relatedPoints']
                
                stats['updated'] += 1
                print(f"✅ {len(result['examples'])} ejs")
            else:
                stats['failed'] += 1
                print("❌")
            
            time.sleep(0.4)  # Anti-spam
    
    # Guardar
    print(f"\n{'='*70}")
    print("💾 Guardando grammar-all-levels.json...")
    with open('src/data/grammar-all-levels.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    # Resumen
    print(f"\n{'='*70}")
    print("✨ RESUMEN")
    print(f"{'='*70}")
    print(f"Procesados:    {stats['total']}")
    print(f"✅ Actualizados: {stats['updated']}")
    print(f"⏭️  Ya tenían:   {stats['skipped']}")
    print(f"❌ Fallidos:    {stats['failed']}")
    
    if stats['total'] - stats['skipped'] > 0:
        rate = stats['updated'] / (stats['total'] - stats['skipped']) * 100
        print(f"\n📊 Éxito: {rate:.1f}%")
    
    print("\n🎉 ¡Completado!")

if __name__ == "__main__":
    main()
