import React, { useState, useMemo, useEffect } from 'react';
import hskData from '../data/hsk.json';
import WordDetailModal from './WordDetailModal';
import { learningAPI } from '../services/api';

const VocabularyList = () => {
    const [selectedLevel, setSelectedLevel] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedWord, setSelectedWord] = useState(null);
    const [learningFilter, setLearningFilter] = useState('all'); // 'all', 'learned', 'not-learned'
    const [learnedWords, setLearnedWords] = useState(new Set());
    const [suggestedWords, setSuggestedWords] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const ITEMS_PER_PAGE = 40;

    // Load learned words and suggestions on mount
    useEffect(() => {
        loadLearnedWords();
        loadSuggestedWords();
        
        // Listen for word added event
        const handleWordAdded = () => {
            loadLearnedWords();
            loadSuggestedWords();
        };
        
        window.addEventListener('wordAdded', handleWordAdded);
        
        return () => {
            window.removeEventListener('wordAdded', handleWordAdded);
        };
    }, []);

    const loadLearnedWords = async () => {
        try {
            const words = await learningAPI.getAllLearnedWords();
            const wordSet = new Set(words.map(w => w.word_simplified));
            setLearnedWords(wordSet);
        } catch (error) {
            console.error('Error loading learned words:', error);
        }
    };

    const loadSuggestedWords = async () => {
        try {
            const response = await fetch('http://localhost:8000/api/suggest-next-words?limit=10');
            const suggestions = await response.json();
            setSuggestedWords(suggestions);
        } catch (error) {
            console.error('Error loading suggested words:', error);
        }
    };

    // Get all available HSK levels
    const availableLevels = useMemo(() => {
        const levels = new Set();
        hskData.forEach(item => {
            if (item.level) {
                item.level.forEach(l => {
                    const match = l.match(/old-(\d+)/);
                    if (match) {
                        levels.add(match[1]);
                    }
                });
            }
        });
        return ['All', ...Array.from(levels).sort((a, b) => a - b)];
    }, []);

    // Filter words by level
    const filteredByLevel = useMemo(() => {
        let filtered;
        if (selectedLevel === 'All') {
            filtered = hskData.filter(item => item.forms && item.forms[0]);
        } else {
            filtered = hskData.filter(item => {
                const hasLevel = item.level && item.level.some(l =>
                    l === `old-${selectedLevel}`
                );
                return hasLevel && item.forms && item.forms[0];
            });
        }

        // Sort by HSK level when "All Levels" is selected
        if (selectedLevel === 'All') {
            filtered.sort((a, b) => {
                const getLevelNumber = (item) => {
                    const oldLevel = item.level?.find(l => l.startsWith('old-'));
                    if (oldLevel) {
                        const match = oldLevel.match(/old-(\d+)/);
                        return match ? parseInt(match[1]) : 999;
                    }
                    const newLevel = item.level?.find(l => l.startsWith('new-'));
                    if (newLevel) {
                        const match = newLevel.match(/new-(\d+)/);
                        return match ? parseInt(match[1]) : 999;
                    }
                    return 999;
                };
                return getLevelNumber(a) - getLevelNumber(b);
            });
        }

        return filtered;
    }, [selectedLevel]);

    const filteredData = useMemo(() => {
        return filteredByLevel.filter(item => {
            const form = item.forms && item.forms[0];
            if (!form) return false;

            // Normalizar pinyin quitando tonos para búsqueda flexible
            const normalizePinyin = (pinyin) =>
                (pinyin || '').toLowerCase().replace(/[1-5ˉˊˇˋ˙]/g, '').replace(/\s+/g, '');

            const normalizeNumeric = (numeric) => {
                const noNumbers = (numeric || '').toLowerCase().replace(/[1-5ˉˊˇˋ˙]/g, '');
                return [
                    noNumbers.replace(/\s+/g, ''), // sin espacios
                    noNumbers.replace(/\s+/g, ' '), // con espacios simples
                ];
            };

            const searchNormalized = searchQuery.toLowerCase().replace(/[1-5ˉˊˇˋ˙]/g, '').replace(/\s+/g, '');
            const hasNumbers = /[1-5]/.test(searchQuery);

            const matchesSearch =
                item.simplified.includes(searchQuery) ||
                (form.transcriptions?.pinyin || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (form.meanings || []).some(m => m.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (
                    hasNumbers
                        ? (form.transcriptions?.numeric || '').toLowerCase().includes(searchQuery.toLowerCase())
                        : (
                            normalizePinyin(form.transcriptions?.pinyin).includes(searchNormalized) ||
                            normalizeNumeric(form.transcriptions?.numeric).some(n => n.includes(searchNormalized))
                        )
                );

            // Filter by learning status
            const isLearned = learnedWords.has(item.simplified);
            const matchesLearningFilter = 
                learningFilter === 'all' ||
                (learningFilter === 'learned' && isLearned) ||
                (learningFilter === 'not-learned' && !isLearned);

            return matchesSearch && matchesLearningFilter;
        });
    }, [filteredByLevel, searchQuery, learningFilter, learnedWords]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedLevel, searchQuery, learningFilter]);

    // Paginated data
    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        return filteredData.slice(startIndex, endIndex);
    }, [filteredData, currentPage]);

    const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const clearFilters = () => {
        setSelectedLevel('All');
        setSearchQuery('');
        setLearningFilter('all');
    };

    const handleAddSuggestedWord = async (word) => {
        try {
            await learningAPI.addWord({
                word_simplified: word.simplified,
                word_pinyin: word.pinyin,
                word_meaning: word.meaning,
                hsk_level: word.hsk_level
            });
            
            // Reload data
            loadLearnedWords();
            loadSuggestedWords();
            
            // Dispatch event for other components
            window.dispatchEvent(new Event('wordAdded'));
        } catch (error) {
            if (error.response?.status === 400) {
                alert('⚠️ ' + error.response.data.detail);
            } else {
                console.error('Error adding word:', error);
                alert('Error adding word');
            }
        }
    };

    return (
        <div className="space-y-8">
            <header className="space-y-4">
                <h2 className="text-3xl font-bold text-white">HSK Vocabulary</h2>
                <p className="text-slate-400">{filteredData.length} words available {selectedLevel !== 'All' ? `(HSK ${selectedLevel})` : ''}</p>
            </header>

            {/* Suggested Words Section */}
            {suggestedWords.length > 0 && (
                <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
                                💡 Palabras Sugeridas (Progresión HSK)
                            </h3>
                            <p className="text-sm text-slate-400 mt-1">
                                Aprende estas palabras siguiente el orden HSK 1 → 2 → 3...
                            </p>
                        </div>
                        <button
                            onClick={() => setShowSuggestions(!showSuggestions)}
                            className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg transition-all"
                        >
                            {showSuggestions ? '▼ Ocultar' : '▶ Ver'}
                        </button>
                    </div>
                    
                    {showSuggestions && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {suggestedWords.map((word, idx) => (
                                <div
                                    key={idx}
                                    className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 hover:border-cyan-500/50 transition-all"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div
                                            className="flex-1 cursor-pointer"
                                            onClick={() => {
                                                // Find full word data and open modal
                                                const fullWord = hskData.find(item => item.simplified === word.simplified);
                                                if (fullWord) {
                                                    setSelectedWord(fullWord);
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="text-3xl font-bold text-white">{word.simplified}</span>
                                                <span className="text-sm px-2 py-1 rounded-md bg-cyan-500/20 text-cyan-400">
                                                    {word.hsk_level?.replace('new-', 'HSK ')}
                                                </span>
                                            </div>
                                            <div className="text-sm text-slate-400 mb-1">{word.pinyin}</div>
                                            <div className="text-sm text-slate-300">{word.meaning}</div>
                                        </div>
                                        <button
                                            onClick={() => handleAddSuggestedWord(word)}
                                            className="px-3 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg transition-all whitespace-nowrap font-semibold"
                                        >
                                            + Añadir
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Controls */}
            <div className="flex flex-col gap-4 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
                {/* Level Filter - Pill Buttons */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider">HSK Level</label>
                    <div className="flex flex-wrap gap-2">
                        {availableLevels.map(level => (
                            <button
                                key={level}
                                onClick={() => setSelectedLevel(level)}
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 active:scale-95 ${
                                    selectedLevel === level
                                        ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
                                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                                }`}
                            >
                                {level === 'All' ? '📚 All Levels' : `HSK ${level}`}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Learning Status Filter - Pill Buttons */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Learning Status</label>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setLearningFilter('all')}
                            className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 active:scale-95 ${
                                learningFilter === 'all'
                                    ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                            }`}
                        >
                            📖 All Words
                        </button>
                        <button
                            onClick={() => setLearningFilter('learned')}
                            className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 active:scale-95 ${
                                learningFilter === 'learned'
                                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                            }`}
                        >
                            ✓ Learned
                        </button>
                        <button
                            onClick={() => setLearningFilter('not-learned')}
                            className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 active:scale-95 ${
                                learningFilter === 'not-learned'
                                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                            }`}
                        >
                            ⭐ New Words
                        </button>
                    </div>
                </div>

                {/* Search and Clear */}
                <div className="flex flex-col sm:flex-row gap-3 items-center">
                    <div className="relative flex-1 w-full">
                        <input
                            type="text"
                            placeholder="Search by hanzi, pinyin, or meaning..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 pl-10 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                        />
                        <span className="absolute left-3 top-3 text-slate-500">🔍</span>
                    </div>
                    
                    <button
                        onClick={clearFilters}
                        className="px-6 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold rounded-xl border border-red-500/30 transition-all duration-200 whitespace-nowrap hover:scale-105 active:scale-95"
                    >
                        ✕ Clear All
                    </button>
                </div>
                
                {/* Stats */}
                <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-700/50">
                    <div className="flex items-center gap-2">
                        <span className="text-2xl">📊</span>
                        <div>
                            <div className="text-xs text-slate-500 uppercase tracking-wide">Total</div>
                            <div className="text-lg font-bold text-white">{filteredData.length}</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-2xl">✅</span>
                        <div>
                            <div className="text-xs text-slate-500 uppercase tracking-wide">Learned</div>
                            <div className="text-lg font-bold text-green-400">
                                {Array.from(learnedWords).filter(w => 
                                    filteredData.some(item => item.simplified === w)
                                ).length}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-2xl">🆕</span>
                        <div>
                            <div className="text-xs text-slate-500 uppercase tracking-wide">New</div>
                            <div className="text-lg font-bold text-orange-400">
                                {filteredData.filter(item => !learnedWords.has(item.simplified)).length}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {paginatedData.map((item, idx) => {
                    const form = item.forms?.[0];
                    if (!form) return null;
                    const isLearned = learnedWords.has(item.simplified);

                    return (
                        <div
                            key={`${item.simplified}-${idx}`}
                            onClick={() => setSelectedWord(item)}
                            className={`group relative bg-slate-800/40 hover:bg-slate-800/80 border rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer ${
                                isLearned 
                                    ? 'border-green-500/30 hover:border-green-500/50 hover:shadow-green-500/10' 
                                    : 'border-slate-700/50 hover:border-cyan-500/30 hover:shadow-cyan-500/10'
                            }`}
                        >
                            <div className="absolute top-4 right-4 flex gap-1">
                                <span className="text-xs font-bold px-2 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                    {(() => {
                                        const oldLevel = item.level?.find(l => l.startsWith('old-'));
                                        const newLevel = item.level?.find(l => l.startsWith('new-'));
                                        if (oldLevel) {
                                            return oldLevel.replace('old-', 'HSK ');
                                        } else if (newLevel) {
                                            return newLevel.replace('new-', 'HSK ');
                                        }
                                        return 'HSK';
                                    })()}
                                </span>
                                {isLearned && (
                                    <span className="text-xs font-bold px-2 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                                        ✓
                                    </span>
                                )}
                            </div>

                            <div className="mt-2 text-center space-y-2">
                                <div className="text-4xl font-bold text-white mb-2 group-hover:scale-110 transition-transform duration-300">
                                    {item.simplified}
                                </div>
                                <div className="text-lg font-medium text-cyan-400 font-mono">
                                    {form.transcriptions?.pinyin?.toLowerCase() || ''}
                                </div>
                                <div className="text-sm text-slate-400 border-t border-slate-700/50 pt-3 mt-3">
                                    {form.meanings?.[0] || 'No definition'}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex flex-col items-center gap-4 mt-8">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => handlePageChange(1)}
                            disabled={currentPage === 1}
                            className="px-3 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            ««
                        </button>
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="px-4 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            « Prev
                        </button>
                        
                        <div className="flex gap-2">
                            {(() => {
                                const pages = [];
                                const showPages = 5;
                                let startPage = Math.max(1, currentPage - Math.floor(showPages / 2));
                                let endPage = Math.min(totalPages, startPage + showPages - 1);
                                
                                if (endPage - startPage < showPages - 1) {
                                    startPage = Math.max(1, endPage - showPages + 1);
                                }
                                
                                for (let i = startPage; i <= endPage; i++) {
                                    pages.push(
                                        <button
                                            key={i}
                                            onClick={() => handlePageChange(i)}
                                            className={`px-4 py-2 rounded-lg transition-all ${
                                                currentPage === i
                                                    ? 'bg-cyan-500 text-white font-bold'
                                                    : 'bg-slate-800 text-white hover:bg-slate-700'
                                            }`}
                                        >
                                            {i}
                                        </button>
                                    );
                                }
                                return pages;
                            })()}
                        </div>

                        <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            Next »
                        </button>
                        <button
                            onClick={() => handlePageChange(totalPages)}
                            disabled={currentPage === totalPages}
                            className="px-3 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            »»
                        </button>
                    </div>
                    
                    <p className="text-slate-500 text-sm">
                        Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)} of {filteredData.length} words
                        {totalPages > 1 && ` · Page ${currentPage} of ${totalPages}`}
                    </p>
                </div>
            )}

            {filteredData.length === 0 && (
                <div className="text-center py-20 text-slate-500">
                    No words found matching your criteria.
                </div>
            )}

            {/* Word Detail Modal */}
            {selectedWord && (
                <WordDetailModal 
                    word={selectedWord} 
                    onClose={() => {
                        setSelectedWord(null);
                        setTimeout(() => {
                            const input = document.querySelector('input[placeholder="Search by hanzi, pinyin, or meaning..."]');
                            if (input) input.focus();
                        }, 100);
                    }}
                    showSearchButton={true}
                    onSearchAnother={() => {
                        setSelectedWord(null);
                        setTimeout(() => {
                            const input = document.querySelector('input[placeholder="Search by hanzi, pinyin, or meaning..."]');
                            if (input) input.focus();
                        }, 100);
                    }}
                />
            )}
        </div>
    );
};

export default VocabularyList;
