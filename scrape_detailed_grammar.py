#!/usr/bin/env python3
"""
Scrape detailed grammar points for all HSK levels from AllSet Learning
"""

import json
import time
from typing import List, Dict

# Grammar points URLs to scrape for each level
HSK_GRAMMAR_URLS = {
    "HSK 1": [
        # Sentence Patterns
        "Basic_sentence_order",
        "Connecting_nouns_with_%22shi%22",
        "Simple_%22noun_%2B_adjective%22_sentences",
        "Expressing_%22excessively%22_with_%22tai%22",
        # Time Words
        "Time_words_and_word_order",
        "Before_a_specific_time_with_%22yiqian%22",
        "After_a_specific_time_with_%22yihou%22",
        # Numbers and Measure Words
        "Measure_word_%22ge%22",
        "Age_with_%22sui%22",
        "Structure_of_times_(basic)",
        "Structure_of_dates",
        "Counting_money",
        # Particles
        "Questions_with_%22ne%22",
        "Yes-no_questions_with_%22ma%22",
        "Expressing_possession_with_%22de%22",
        "Expressing_completion_with_%22le%22",
        # Adverbs
        "Standard_negation_with_%22bu%22",
        "The_%22also%22_adverb_%22ye%22",
        "The_%22all%22_adverb_%22dou%22",
        "Negation_of_%22you%22_with_%22mei%22",
        # Verbs
        "Expressing_actions_in_progress_with_%22zai%22",
        "Expressing_existence_with_%22you%22",
        "Using_the_verb_%22jiao%22",
        "Polite_requests_with_%22qing%22",
        # Auxiliary Verbs
        "Expressing_%22will%22_with_%22hui%22",
        "Expressing_%22would_like_to%22_with_%22xiang%22",
        "Expressing_ability_or_possibility_with_%22neng%22",
    ],
    "HSK 3": [
        # Adjectives
        "Adjectives_with_%22-ji_le%22",
        "Reduplication_of_adjectives",
        "Turning_adjectives_into_adverbs",
        # Adverbs
        "Expressing_%22again%22_in_the_past_with_%22you%22",
        "Expressing_%22all_along%22_with_%22yizhi%22",
        "Expressing_%22finally%22_with_%22zhongyu%22",
        "Expressing_lateness_with_%22cai%22",
        "Expressing_%22only%22_with_%22zhi%22",
        "Simultaneous_tasks_with_%22yibian%22",
        # Complements
        "Direction_complement",
        "Potential_complement",
        "Result_complements",
        "Result_complement_%22-xiaqu%22",
        # Conditional
        "Expressing_%22as_long_as%22_with_%22zhiyao%22",
        "Expressing_%22only_if%22_with_%22zhiyou%22",
        # Sentence Patterns
        "Using_%22ba%22_sentences",
        "Using_%22bei%22_sentences",
        "Expressing_%22the_more..._the_more...%22_with_%22yue%E2%80%A6_yue%E2%80%A6%22",
        "Expressing_purpose_with_%22weile%22",
        # Comparisons
        "Comparing_%22cai%22_and_%22jiu%22",
        "Comparing_%22gang%22_and_%22gangcai%22",
        "Basic_comparisons_with_%22yiyang%22",
        # Conjunctions
        "Expressing_%22or%22_in_statements",
        "Offering_choices_with_%22haishi%22",
    ],
    "HSK 4": [
        # Adverbs
        "Expressing_%22almost%22_using_%22chadian%22",
        "Expressing_%22have_to%22_with_%22budebu%22",
        "Expressing_%22had_better%22_with_%22zuihao%22",
        "Expressing_%22even%22_with_%22shenzhi%22",
        "Expressing_concern_with_%22kongpa%22",
        "Expressing_%22just%22_with_%22gang%22",
        # Conjunctions
        "A_softer_%22but%22_with_%22buguo%22",
        "Expressing_%22in_addition%22_with_%22haiyou%22",
        "Two_words_for_%22but%22",
        "Using_%22er%22_to_explain_contrasting_ideas",
        # Conditional
        "Expressing_%22unless%22_with_%22chufei%22",
        "Expressing_%22even_if%E2%80%A6%22_with_%22jishi%22",
        "Expressing_%22no_matter%22_with_%22buguan%22",
        "Expressing_%22no_matter%22_with_%22wulun%22",
        # Sentence Patterns
        "Expressing_%22even%22_with_%22lian%22_and_%22dou%22",
        "Events_in_quick_succession_with_%22yi..._jiu...%22",
        "Many_types_of_%22not_only..._but_also...%22",
        "Expressing_%22all%22_with_%22suoyou%22",
        # Complements
        "Advanced_uses_of_direction_complement_%22-qilai%22",
        "Potential_complement",
        # Cause/Effect
        "Expressing_%22due_to%E2%80%A6%22_with_%22youyu%22",
        "Expressing_%22since%22_with_%22jiran%22",
        "Expressing_%22therefore%22_with_%22yinci%22",
    ],
}

def main():
    """
    This script provides the URLs for scraping.
    The actual scraping would require implementing fetch_webpage calls.
    For now, we'll show what needs to be done.
    """
    
    print("Grammar URLs to scrape:")
    print("=" * 60)
    
    total_urls = 0
    for level, urls in HSK_GRAMMAR_URLS.items():
        print(f"\n{level}: {len(urls)} grammar points")
        total_urls += len(urls)
        for url in urls[:3]:  # Show first 3 examples
            full_url = f"https://resources.allsetlearning.com/chinese/grammar/{url}"
            print(f"  - {full_url}")
        if len(urls) > 3:
            print(f"  ... and {len(urls) - 3} more")
    
    print(f"\n{'=' * 60}")
    print(f"Total URLs to scrape: {total_urls}")
    print("\nTo complete the scraping, use the fetch_webpage tool with each URL")
    print("and extract: structures, examples (with pinyin), usage notes, negative forms")

if __name__ == "__main__":
    main()
