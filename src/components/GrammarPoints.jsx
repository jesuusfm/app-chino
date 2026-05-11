import React, { useState, useMemo } from 'react';
import grammarData from '../data/grammar-all-levels.json';

const GrammarPoints = () => {
    const [selectedLevel, setSelectedLevel] = useState('HSK 2');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedPoints, setExpandedPoints] = useState(new Set());
    const [expandedSections, setExpandedSections] = useState(new Set()); // For collapsible sections

    // Get unique levels
    const availableLevels = useMemo(() => {
        const levels = [...new Set(grammarData.map(item => item.level))];
        return levels.sort((a, b) => {
            const numA = parseInt(a.replace('HSK ', ''));
            const numB = parseInt(b.replace('HSK ', ''));
            return numA - numB;
        });
    }, []);

    // Get categories for selected level
    const availableCategories = useMemo(() => {
        const categories = grammarData
            .filter(item => item.level === selectedLevel)
            .map(item => item.category);
        return ['All', ...categories];
    }, [selectedLevel]);

    // Category icons mapping
    const categoryIcons = {
        'Sentence Patterns': '📝',
        'Comparisons': '⚖️',
        'Numbers and Measure Words': '🔢',
        'Verbs': '🎯',
        'Prepositions': '🔀',
        'Auxiliary Verbs': '🔮',
        'Complements': '✨',
        'Question Forms': '❓',
        'Adverbs': '⚡',
        'Adverbs with Adjectives': '💫',
        'Particles': '💠',
        'Other Structures': '🧩'
    };

    // Filter grammar points
    const filteredPoints = useMemo(() => {
        let filtered = grammarData.filter(item => item.level === selectedLevel);
        
        if (selectedCategory !== 'All') {
            filtered = filtered.filter(item => item.category === selectedCategory);
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.map(category => ({
                ...category,
                points: category.points.filter(point => {
                    // Search in title, structures, examples
                    const titleMatch = point.title.toLowerCase().includes(query);
                    const structureMatch = point.structures?.some(s => 
                        s.pattern.toLowerCase().includes(query) || 
                        s.explanation?.toLowerCase().includes(query)
                    );
                    const exampleMatch = point.examples?.some(ex =>
                        ex.chinese?.includes(searchQuery) ||
                        ex.pinyin?.toLowerCase().includes(query) ||
                        ex.english?.toLowerCase().includes(query)
                    );
                    const usageMatch = point.usage?.toLowerCase().includes(query);
                    
                    return titleMatch || structureMatch || exampleMatch || usageMatch;
                })
            })).filter(category => category.points.length > 0);
        }

        return filtered;
    }, [selectedLevel, selectedCategory, searchQuery]);

    const togglePoint = (key) => {
        const newExpanded = new Set(expandedPoints);
        if (newExpanded.has(key)) {
            newExpanded.delete(key);
        } else {
            newExpanded.add(key);
        }
        setExpandedPoints(newExpanded);
    };

    const toggleSection = (key) => {
        const newExpanded = new Set(expandedSections);
        if (newExpanded.has(key)) {
            newExpanded.delete(key);
        } else {
            newExpanded.add(key);
        }
        setExpandedSections(newExpanded);
    };

    const totalPoints = filteredPoints.reduce((sum, cat) => sum + cat.points.length, 0);

    return (
        <div className="min-h-screen bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-bold text-white mb-3">
                        📚 Chinese Grammar
                    </h1>
                    <p className="text-slate-400 text-lg">
                        Master {selectedLevel} grammar step by step
                    </p>
                </div>

                {/* Filters */}
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-slate-700">
                    {/* Level Selection */}
                    <div className="mb-6">
                        <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wide">
                            HSK Level
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {availableLevels.map(level => (
                                <button
                                    key={level}
                                    onClick={() => {
                                        setSelectedLevel(level);
                                        setSelectedCategory('All');
                                        setExpandedPoints(new Set());
                                        setExpandedSections(new Set());
                                    }}
                                    className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                        selectedLevel === level
                                            ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
                                            : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                                    }`}
                                >
                                    {level}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Category Selection */}
                    <div className="mb-6">
                        <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wide">
                            Category
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {availableCategories.map(category => (
                                <button
                                    key={category}
                                    onClick={() => setSelectedCategory(category)}
                                    className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                        selectedCategory === category
                                            ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                                            : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white'
                                    }`}
                                >
                                    {category !== 'All' && categoryIcons[category]} {category}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Search */}
                    <div>
                        <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wide">
                            Search
                        </h3>
                        <div className="relative">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search grammar points, patterns, or examples..."
                                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="mt-4 text-center">
                        <span className="text-sm text-slate-400">
                            Showing <span className="text-cyan-400 font-bold">{totalPoints}</span> grammar points
                        </span>
                    </div>
                </div>

                {/* Grammar Points */}
                <div className="space-y-6">
                    {filteredPoints.map((category, catIndex) => (
                        <div key={catIndex} className="bg-slate-800/40 backdrop-blur-sm rounded-2xl border border-slate-700 overflow-hidden">
                            {/* Category Header */}
                            <div className="bg-linear-to-r from-cyan-500/10 to-purple-500/10 border-b border-slate-700 px-6 py-4">
                                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                                    <span className="text-3xl">
                                        {categoryIcons[category.category] || '📚'}
                                    </span>
                                    {category.category}
                                    <span className="ml-auto text-sm font-normal text-slate-400">
                                        {category.points.length} points
                                    </span>
                                </h2>
                            </div>

                            {/* Points List */}
                            <div className="divide-y divide-slate-700/50">
                                {category.points.map((point, pointIndex) => {
                                    const key = `${catIndex}-${pointIndex}`;
                                    const isExpanded = expandedPoints.has(key);

                                    return (
                                        <div key={pointIndex} className="transition-all duration-200 hover:bg-slate-700/30">
                                            {/* Point Header */}
                                            <button
                                                onClick={() => togglePoint(key)}
                                                className="w-full px-6 py-4 text-left flex items-start gap-4 group"
                                            >
                                                <span className="text-2xl group-hover:scale-110 transition-transform">
                                                    {isExpanded ? '📖' : '📕'}
                                                </span>
                                                <div className="flex-1">
                                                    <h3 className="text-lg font-semibold text-white group-hover:text-cyan-400 transition-colors">
                                                        {point.title}
                                                    </h3>
                                                    {point.structures && point.structures.length > 0 && (
                                                        <p className="text-cyan-400 font-mono mt-1 text-sm">
                                                            {point.structures[0].pattern}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className={`text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                                                    ▼
                                                </span>
                                            </button>

                                            {/* Expanded Content */}
                                            <div
                                                className="grid transition-all duration-300 ease-in-out"
                                                style={{
                                                    gridTemplateRows: isExpanded ? '1fr' : '0fr',
                                                }}
                                            >
                                                <div className="overflow-hidden">
                                                    <div className="px-6 pb-6 pt-2 space-y-4">
                                                        {/* Usage Notes */}
                                                        {point.usage && (
                                                            <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/30">
                                                                <p className="text-blue-300 text-sm leading-relaxed">
                                                                    💡 {point.usage}
                                                                </p>
                                                            </div>
                                                        )}

                                                        {/* Structures */}
                                                        {point.structures && point.structures.length > 0 && (
                                                            <div>
                                                                <button
                                                                    onClick={() => toggleSection(`${key}-structures`)}
                                                                    className="w-full flex items-center justify-between text-left mb-2 group"
                                                                >
                                                                    <h4 className="text-sm font-semibold text-purple-400 uppercase tracking-wide group-hover:text-purple-300 transition-colors">
                                                                        📐 Pattern Structures
                                                                    </h4>
                                                                    <span className={`text-slate-400 text-sm transition-transform ${expandedSections.has(`${key}-structures`) ? 'rotate-180' : ''}`}>
                                                                        ▼
                                                                    </span>
                                                                </button>
                                                                <div
                                                                    className="grid transition-all duration-300 ease-in-out"
                                                                    style={{
                                                                        gridTemplateRows: expandedSections.has(`${key}-structures`) ? '1fr' : '0fr',
                                                                    }}
                                                                >
                                                                    <div className="overflow-hidden">
                                                                        <div className="space-y-3">
                                                                            {point.structures.map((structure, idx) => (
                                                                                <div key={idx} className="bg-slate-900/50 rounded-xl p-4 border border-purple-500/20">
                                                                                    <p className="text-purple-300 font-mono text-lg mb-2">
                                                                                        {structure.pattern}
                                                                                    </p>
                                                                                    {structure.explanation && (
                                                                                        <p className="text-slate-400 text-sm">
                                                                                            {structure.explanation}
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Examples */}
                                                        {point.examples && point.examples.length > 0 && (
                                                            <div>
                                                                <button
                                                                    onClick={() => toggleSection(`${key}-examples`)}
                                                                    className="w-full flex items-center justify-between text-left mb-2 group"
                                                                >
                                                                    <h4 className="text-sm font-semibold text-cyan-400 uppercase tracking-wide group-hover:text-cyan-300 transition-colors">
                                                                        💬 Examples ({point.examples.length})
                                                                    </h4>
                                                                    <span className={`text-slate-400 text-sm transition-transform ${expandedSections.has(`${key}-examples`) ? 'rotate-180' : ''}`}>
                                                                        ▼
                                                                    </span>
                                                                </button>
                                                                <div
                                                                    className="grid transition-all duration-300 ease-in-out"
                                                                    style={{
                                                                        gridTemplateRows: expandedSections.has(`${key}-examples`) ? '1fr' : '0fr',
                                                                    }}
                                                                >
                                                                    <div className="overflow-hidden">
                                                                        <div className="space-y-3">
                                                                            {point.examples.map((example, idx) => (
                                                                                <div key={idx} className="bg-slate-900/50 rounded-xl p-4 border border-slate-700 hover:border-cyan-500/50 transition-all">
                                                                                    {example.chinese && (
                                                                                        <p className="text-white text-xl mb-2 font-medium">
                                                                                            {example.chinese}
                                                                                        </p>
                                                                                    )}
                                                                                    {example.pinyin && (
                                                                                        <p className="text-cyan-400 text-sm mb-2 font-mono">
                                                                                            {example.pinyin}
                                                                                        </p>
                                                                                    )}
                                                                                    {example.english && (
                                                                                        <p className="text-slate-400 italic">
                                                                                            {example.english}
                                                                                        </p>
                                                                                    )}
                                                                                    {example.note && (
                                                                                        <p className="text-amber-400 text-xs mt-2">
                                                                                            ⚠️ {example.note}
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Negative Form */}
                                                        {point.negativeForm && (
                                                            <div>
                                                                <button
                                                                    onClick={() => toggleSection(`${key}-negative`)}
                                                                    className="w-full flex items-center justify-between text-left mb-2 group"
                                                                >
                                                                    <h4 className="text-sm font-semibold text-red-400 uppercase tracking-wide group-hover:text-red-300 transition-colors">
                                                                        ⛔ Negative Form
                                                                    </h4>
                                                                    <span className={`text-slate-400 text-sm transition-transform ${expandedSections.has(`${key}-negative`) ? 'rotate-180' : ''}`}>
                                                                        ▼
                                                                    </span>
                                                                </button>
                                                                <div
                                                                    className="grid transition-all duration-300 ease-in-out"
                                                                    style={{
                                                                        gridTemplateRows: expandedSections.has(`${key}-negative`) ? '1fr' : '0fr',
                                                                    }}
                                                                >
                                                                    <div className="overflow-hidden">
                                                                        <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/30">
                                                                            <p className="text-red-300 font-mono text-lg mb-3">
                                                                                {point.negativeForm.pattern}
                                                                            </p>
                                                                            {point.negativeForm.examples && (
                                                                                <div className="space-y-2">
                                                                                    {point.negativeForm.examples.map((ex, idx) => (
                                                                                        <div key={idx} className="text-sm">
                                                                                            <p className="text-white">{ex.chinese}</p>
                                                                                            {ex.pinyin && <p className="text-cyan-400">{ex.pinyin}</p>}
                                                                                            <p className="text-slate-400 italic">{ex.english}</p>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Related Points */}
                                                        {point.relatedPoints && point.relatedPoints.length > 0 && (
                                                            <div className="bg-emerald-500/10 rounded-xl p-4 border border-emerald-500/30">
                                                                <p className="text-emerald-400 text-xs uppercase tracking-wide mb-2">
                                                                    🔗 Related Grammar Points
                                                                </p>
                                                                <div className="flex flex-wrap gap-2">
                                                                    {point.relatedPoints.map((related, idx) => (
                                                                        <span key={idx} className="text-emerald-300 text-sm bg-emerald-500/20 px-2 py-1 rounded">
                                                                            {related}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {filteredPoints.length === 0 && (
                        <div className="text-center py-12">
                            <p className="text-slate-400 text-lg">
                                No grammar points found. Try adjusting your filters.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GrammarPoints;
