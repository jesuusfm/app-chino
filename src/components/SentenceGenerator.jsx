import React, { useState, useMemo } from 'react';
import hskData from '../data/hsk.json';

const SentenceGenerator = () => {
    const [selectedLevel, setSelectedLevel] = useState('All');
    const [generatedSentences, setGeneratedSentences] = useState([]);

    // Get all available HSK levels
    const availableLevels = useMemo(() => {
        const levels = new Set();
        hskData.forEach(item => {
            if (item.level) {
                item.level.forEach(l => {
                    const match = l.match(/new-(\d+)|old-(\d+)/);
                    if (match) {
                        levels.add(match[1] || match[2]);
                    }
                });
            }
        });
        return ['All', ...Array.from(levels).sort((a, b) => a - b)];
    }, []);

    // Filter words by level and categorize by part of speech
    const { nouns, verbs, adjectives } = useMemo(() => {
        let filteredData;

        if (selectedLevel === 'All') {
            filteredData = hskData.filter(item => item.forms && item.forms[0]);
        } else {
            filteredData = hskData.filter(item => {
                const hasLevel = item.level && item.level.some(l =>
                    l === `new-${selectedLevel}` || l === `old-${selectedLevel}`
                );
                return hasLevel && item.forms && item.forms[0];
            });
        }

        return {
            nouns: filteredData.filter(w => w.pos && w.pos.includes('n')),
            verbs: filteredData.filter(w => w.pos && w.pos.includes('v')),
            adjectives: filteredData.filter(w => w.pos && w.pos.includes('a')),
        };
    }, [selectedLevel]);

    const generate = () => {
        const newSentences = [];
        for (let i = 0; i < 5; i++) {
            const pattern = Math.floor(Math.random() * 2);
            let sentence = '';
            let translation = '';

            // Simple Grammar Patterns
            if (pattern === 0 && nouns.length > 0 && verbs.length > 0) {
                // Noun + Verb
                const noun = nouns[Math.floor(Math.random() * nouns.length)];
                const verb = verbs[Math.floor(Math.random() * verbs.length)];

                sentence = `${noun.simplified}${verb.simplified}`;
                translation = `${noun.forms[0].meanings?.[0] || ''} ${verb.forms[0].meanings?.[0] || ''}`;
            } else if (pattern === 1 && nouns.length > 1 && adjectives.length > 0) {
                // Noun + adjective
                const noun = nouns[Math.floor(Math.random() * nouns.length)];
                const adj = adjectives[Math.floor(Math.random() * adjectives.length)];

                sentence = `${noun.simplified}很${adj.simplified}`;
                translation = `${noun.forms[0].meanings?.[0] || ''} is very ${adj.forms[0].meanings?.[0] || ''}`;
            } else {
                continue;
            }

            newSentences.push({ id: Date.now() + i, char: sentence, trans: translation });
        }
        setGeneratedSentences(newSentences);
    };

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <header className="text-center space-y-2">
                <h2 className="text-3xl font-bold text-white">Sentence Generator</h2>
                <p className="text-slate-400">{selectedLevel === 'All' ? 'All Levels' : `HSK ${selectedLevel}`} · Practice reading without Pinyin</p>
            </header>

            <div className="flex flex-col items-center gap-4">
                <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:border-cyan-500"
                >
                    {availableLevels.map(level => (
                        <option key={level} value={level}>
                            {level === 'All' ? 'All Levels' : `HSK ${level}`}
                        </option>
                    ))}
                </select>

                <button
                    onClick={generate}
                    className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-bold text-white shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:scale-105 transition-all duration-300 flex items-center gap-2"
                >
                    <span>✨</span> Generate New Sentences
                </button>
            </div>

            <div className="space-y-4">
                {generatedSentences.map((s, idx) => (
                    <div
                        key={s.id}
                        className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 text-center hover:border-cyan-500/30 transition-all group"
                    >
                        <div className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-wide">
                            {s.char}
                        </div>

                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <p className="text-slate-400 text-sm uppercase tracking-wider font-bold mb-1">Rough Translation</p>
                            <p className="text-cyan-400">{s.trans}</p>
                        </div>
                        <div className="opacity-100 group-hover:opacity-0 transition-opacity duration-300 text-xs text-slate-600 mt-2">
                            Hover to see translation
                        </div>
                    </div>
                ))}

                {generatedSentences.length === 0 && (
                    <div className="text-center py-20 text-slate-600 bg-slate-800/20 rounded-2xl border border-slate-800 border-dashed">
                        Click generate to create random sentences from vocabulary.
                    </div>
                )}
            </div>
        </div>
    );
};

export default SentenceGenerator;
