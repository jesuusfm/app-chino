import React, { useState, useEffect } from 'react';

const Reading = () => {
    const [selectedLevel, setSelectedLevel] = useState('HSK 1');
    const [readingData, setReadingData] = useState(null);
    const [selectedContent, setSelectedContent] = useState(null);
    const [contentType, setContentType] = useState('dialogues'); // 'dialogues' or 'stories'
    const [loading, setLoading] = useState(true);
    const [showPinyin, setShowPinyin] = useState(true);
    const [showTranslation, setShowTranslation] = useState(true);
    const [showDialogues, setShowDialogues] = useState(true);
    const [showStories, setShowStories] = useState(true);

    const levels = ['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6'];

    useEffect(() => {
        loadReadingData();
    }, [selectedLevel]);

    const loadReadingData = async () => {
        setLoading(true);
        try {
            const levelNumber = selectedLevel.split(' ')[1];
            const response = await fetch(`/src/data/reading-hsk${levelNumber}.json`);
            const data = await response.json();
            setReadingData(data);
            setSelectedContent(null);
        } catch (error) {
            console.error('Error loading reading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleContentClick = (content, type) => {
        setSelectedContent(content);
        setContentType(type);
    };

    const closeModal = () => {
        setSelectedContent(null);
        setShowPinyin(true);
        setShowTranslation(true);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400">Loading reading materials...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
                        📖 Reading Practice
                    </h1>
                    <p className="text-slate-400">Practice reading with dialogues and stories</p>
                </div>

                {/* Level Selector */}
                <div className="flex flex-wrap gap-2">
                    {levels.map((level) => (
                        <button
                            key={level}
                            onClick={() => setSelectedLevel(level)}
                            className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                                selectedLevel === level
                                    ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
                                    : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700 border border-slate-700/50'
                            }`}
                        >
                            {level}
                        </button>
                    ))}
                </div>
            </div>

            {readingData && (
                <>
                    {/* Dialogues Section */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">💬</span>
                                <h2 className="text-2xl font-bold text-cyan-400">Dialogues</h2>
                                <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-sm font-bold border border-cyan-500/20">
                                    {readingData.dialogues?.length || 0}
                                </span>
                            </div>
                            <button
                                onClick={() => setShowDialogues(!showDialogues)}
                                className="px-4 py-2 rounded-lg bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 text-slate-300 transition-all duration-300 flex items-center gap-2"
                            >
                                {showDialogues ? '▼' : '▶'}
                                <span className="text-sm">{showDialogues ? 'Hide' : 'Show'}</span>
                            </button>
                        </div>

                        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 transition-all duration-300 overflow-hidden ${
                            showDialogues ? 'max-h-[9999px] opacity-100' : 'max-h-0 opacity-0'
                        }`}>
                            {readingData.dialogues?.map((dialogue) => (
                                <button
                                    key={dialogue.id}
                                    onClick={() => handleContentClick(dialogue, 'dialogue')}
                                    className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:bg-slate-800 hover:border-cyan-500/30 transition-all duration-300 text-left group"
                                >
                                    <div className="flex items-start justify-between gap-2 mb-3">
                                        <h3 className="text-lg font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">
                                            {dialogue.title}
                                        </h3>
                                        <div className="px-2 py-1 rounded-md bg-blue-500/10 text-blue-400 text-xs font-bold border border-blue-500/20 whitespace-nowrap">
                                            {dialogue.lines?.length || 0} lines
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-sm line-clamp-2">
                                        {dialogue.lines?.[0]?.chinese || ''}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Stories Section */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">📚</span>
                                <h2 className="text-2xl font-bold text-blue-400">Stories</h2>
                                <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-sm font-bold border border-blue-500/20">
                                    {readingData.stories?.length || 0}
                                </span>
                            </div>
                            <button
                                onClick={() => setShowStories(!showStories)}
                                className="px-4 py-2 rounded-lg bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 text-slate-300 transition-all duration-300 flex items-center gap-2"
                            >
                                {showStories ? '▼' : '▶'}
                                <span className="text-sm">{showStories ? 'Hide' : 'Show'}</span>
                            </button>
                        </div>

                        <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 transition-all duration-300 overflow-hidden ${
                            showStories ? 'max-h-[9999px] opacity-100' : 'max-h-0 opacity-0'
                        }`}>
                            {readingData.stories?.map((story) => (
                                <button
                                    key={story.id}
                                    onClick={() => handleContentClick(story, 'story')}
                                    className="p-5 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:bg-slate-800 hover:border-blue-500/30 transition-all duration-300 text-left group"
                                >
                                    <div className="flex items-start justify-between gap-2 mb-3">
                                        <h3 className="text-lg font-bold text-slate-200 group-hover:text-blue-400 transition-colors">
                                            {story.title}
                                        </h3>
                                        <div className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 whitespace-nowrap">
                                            {story.chinese?.length || 0} 字
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-sm line-clamp-3">
                                        {story.chinese}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {/* Modal for viewing content */}
            {selectedContent && (
                <div
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={closeModal}
                >
                    <div
                        className="bg-slate-800 rounded-2xl border border-slate-700/50 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-slate-800/95 backdrop-blur-xl border-b border-slate-700/50 p-6 flex items-start justify-between gap-4 z-10">
                            <div>
                                <h2 className="text-2xl font-bold text-cyan-400 mb-1">
                                    {selectedContent.title}
                                </h2>
                                <p className="text-slate-400 text-sm">
                                    {contentType === 'dialogue' ? '💬 Dialogue' : '📚 Story'} • {selectedLevel}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {/* Toggle Buttons */}
                                <button
                                    onClick={() => setShowPinyin(!showPinyin)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                        showPinyin
                                            ? 'bg-cyan-500 text-white'
                                            : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                                    }`}
                                >
                                    拼音
                                </button>
                                <button
                                    onClick={() => setShowTranslation(!showTranslation)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                        showTranslation
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                                    }`}
                                >
                                    EN
                                </button>
                                <button
                                    onClick={closeModal}
                                    className="px-4 py-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 text-slate-300 transition-colors"
                                >
                                    ✕ Close
                                </button>
                            </div>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 space-y-6">
                            {contentType === 'dialogue' ? (
                                // Dialogue Lines
                                <div className="space-y-4">
                                    {selectedContent.lines?.map((line, index) => (
                                        <div
                                            key={index}
                                            className={`p-4 rounded-xl ${
                                                line.speaker === 'A'
                                                    ? 'bg-cyan-500/10 border border-cyan-500/20 ml-0 mr-8'
                                                    : 'bg-blue-500/10 border border-blue-500/20 ml-8 mr-0'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                                    line.speaker === 'A'
                                                        ? 'bg-cyan-500 text-white'
                                                        : 'bg-blue-500 text-white'
                                                }`}>
                                                    {line.speaker}
                                                </span>
                                                <span className="text-slate-400 text-sm">Speaker {line.speaker}</span>
                                            </div>
                                            <p className="text-2xl font-medium text-slate-100 mb-2 leading-relaxed">
                                                {line.chinese}
                                            </p>
                                            <div className={`transition-all duration-300 overflow-hidden ${
                                                showPinyin ? 'max-h-20 opacity-100 mb-1' : 'max-h-0 opacity-0 mb-0'
                                            }`}>
                                                <p className="text-cyan-400 text-sm">
                                                    {line.pinyin}
                                                </p>
                                            </div>
                                            <div className={`transition-all duration-300 overflow-hidden ${
                                                showTranslation ? 'max-h-20 opacity-100' : 'max-h-0 opacity-0'
                                            }`}>
                                                <p className="text-slate-400 text-sm">
                                                    {line.english}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                // Story Content
                                <div className="space-y-4">
                                    <div className="p-6 bg-slate-900/50 rounded-xl border border-slate-700/50">
                                        <p className="text-2xl leading-relaxed text-slate-100 mb-4">
                                            {selectedContent.chinese}
                                        </p>
                                    </div>
                                    <div className={`transition-all duration-300 overflow-hidden ${
                                        showPinyin ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                                    }`}>
                                        <div className="p-6 bg-cyan-500/5 rounded-xl border border-cyan-500/20">
                                            <p className="text-lg text-cyan-400 mb-3 leading-relaxed">
                                                {selectedContent.pinyin}
                                            </p>
                                        </div>
                                    </div>
                                    <div className={`transition-all duration-300 overflow-hidden ${
                                        showTranslation ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                                    }`}>
                                        <div className="p-6 bg-slate-800/50 rounded-xl border border-slate-700/50">
                                            <p className="text-slate-300 leading-relaxed">
                                                {selectedContent.english}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Reading;
