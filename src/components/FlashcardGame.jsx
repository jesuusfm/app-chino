import React, { useState, useEffect } from 'react';
import { learningAPI } from '../services/api';
import WordDetailModal from './WordDetailModal';
import hskData from '../data/hsk.json';
import { IoInformationCircleOutline } from 'react-icons/io5';

const FlashcardGame = () => {
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sessionInfo, setSessionInfo] = useState(null);
    const [sessionComplete, setSessionComplete] = useState(false);
    const [queueRefreshing, setQueueRefreshing] = useState(false);
    const [stats, setStats] = useState(null);
    const [progress, setProgress] = useState(null);
    const [settings, setSettings] = useState(null);
    const [showQuality, setShowQuality] = useState(false);
    const [reviewMode, setReviewMode] = useState('daily'); // 'daily', 'all', 'hsk-level', 'collection'
    const [selectedHSKLevel, setSelectedHSKLevel] = useState(null);
    const [selectedWord, setSelectedWord] = useState(null);
    const [suggestedWords, setSuggestedWords] = useState([]);
    const [addingWord, setAddingWord] = useState(false);
    const [checkedNewWords, setCheckedNewWords] = useState(new Set());
    const [collectionData, setCollectionData] = useState(null);

    useEffect(() => {
        // Check if coming from collection review
        const collectionReview = sessionStorage.getItem('collectionReview');
        console.log('🔍 Checking collectionReview:', collectionReview);
        
        if (collectionReview) {
            try {
                const data = JSON.parse(collectionReview);
                console.log('✅ Collection data loaded:', data);
                console.log('📚 Number of words:', data.words?.length);
                
                setCollectionData(data);
                setReviewMode('collection');
                sessionStorage.removeItem('collectionReview');
                
                // Load collection words immediately
                loadCollectionWordsFromData(data);
                loadStats();
                loadProgress();
                loadSettings();
            } catch (error) {
                console.error('❌ Error parsing collection data:', error);
                loadDailyWords();
                loadStats();
                loadProgress();
                loadSettings();
                loadSuggestedWords();
            }
        } else {
            console.log('📅 Loading daily words (no collection)');
            loadDailyWords();
            loadStats();
            loadProgress();
            loadSettings();
            loadSuggestedWords();
        }

        const handleWordAdded = () => {
            loadDailyWords();
            loadProgress();
            loadSuggestedWords();
        };

        window.addEventListener('wordAdded', handleWordAdded);
        return () => window.removeEventListener('wordAdded', handleWordAdded);
    }, []);

    // Helper function to load collection words directly from data
    const loadCollectionWordsFromData = async (data) => {
        console.log('🎯 loadCollectionWordsFromData called with:', data);
        try {
            setLoading(true);
            if (!data || !data.words) {
                console.log('⚠️ No data or words found');
                setCards([]);
                return;
            }

            console.log('📝 Transforming words:', data.words.length);
            
            // Transform collection words to flashcard format
            const collectionCards = data.words.map((word, index) => ({
                id: `collection-${word.id}`,
                word_simplified: word.word_simplified,
                word_pinyin: word.word_pinyin,
                word_meaning: word.word_meaning,
                hsk_level: word.hsk_level,
                repetitions: 0, // Always show as new for collection review
                isCollectionWord: true
            }));

            console.log('✅ Collection cards created:', collectionCards.length);
            console.log('First card:', collectionCards[0]);

            setCards(collectionCards);
            setSessionInfo({
                new_words: collectionCards.length,
                review_words: 0,
                total_remaining: collectionCards.length
            });
            setSessionComplete(false);
            setCurrentIndex(0);
            setIsFlipped(false);
            setShowQuality(false);
        } catch (error) {
            console.error('❌ Error loading collection words:', error);
            setCards([]);
        } finally {
            setLoading(false);
        }
    };

    const loadSuggestedWords = async () => {
        try {
            const response = await fetch('http://localhost:8000/api/suggest-next-words?limit=5');
            const data = await response.json();
            setSuggestedWords(data);
        } catch (error) {
            console.error('Error loading suggestions:', error);
        }
    };

    const shuffle = (array) => [...array].sort(() => Math.random() - 0.5);

    const handleReviewAll = async () => {
        try {
            setLoading(true);
            const allWords = await learningAPI.getAllLearnedWords();
            if (!allWords || allWords.length === 0) {
                alert('No tienes palabras aprendidas aún. ¡Añade algunas primero!');
                setLoading(false);
                return;
            }
            setReviewMode('all');
            setCards(shuffle(allWords));
            setCurrentIndex(0);
            setIsFlipped(false);
            setShowQuality(false);
        } catch (error) {
            console.error('Error loading all words:', error);
            alert('Error al cargar las palabras');
        } finally {
            setLoading(false);
        }
    };

    const handleReviewHSKLevel = async (level) => {
        try {
            setLoading(true);
            setReviewMode('hsk-level');
            setSelectedHSKLevel(level);

            const response = await fetch(`http://localhost:8000/api/hsk-level-words?level=${level}`);
            const words = await response.json();
            const flashcards = words.map(word => ({
                id: null,
                word_simplified: word.simplified,
                word_pinyin: word.pinyin,
                word_meaning: word.meaning,
                hsk_level: word.hsk_level,
                repetitions: 0,
                interval: 0
            }));

            setCards(shuffle(flashcards));
            setCurrentIndex(0);
            setIsFlipped(false);
            setShowQuality(false);
        } catch (error) {
            console.error('Error loading HSK level words:', error);
            alert('Error loading HSK level words');
        } finally {
            setLoading(false);
        }
    };

    const refreshDailyQueue = async (currentSettings = null, currentProgress = null, currentSuggestions = null, skipAutoAdd = false) => {
        // Use passed values or fallback to state
        const settingsToUse = currentSettings || settings;
        const progressToUse = currentProgress || progress;
        const suggestionsToUse = currentSuggestions || suggestedWords;
        
        // Auto-add suggested words FIRST if haven't reached daily limit (only on initial load)
        if (!skipAutoAdd && settingsToUse && progressToUse) {
            const dailyLimit = settingsToUse.daily_new_words_limit;
            const newWordsToday = progressToUse.new_words_today;
            const wordsNeeded = dailyLimit - newWordsToday;
            
            if (wordsNeeded > 0 && suggestionsToUse && suggestionsToUse.length > 0) {
                console.log(`Auto-adding ${Math.min(wordsNeeded, suggestionsToUse.length)} words to reach limit of ${dailyLimit}`);
                
                // Auto-add suggested words up to the limit
                const wordsToAdd = suggestionsToUse.slice(0, wordsNeeded);
                let addedCount = 0;
                
                for (const word of wordsToAdd) {
                    try {
                        await learningAPI.addWord({
                            word_simplified: word.simplified,
                            word_pinyin: word.pinyin,
                            word_meaning: word.meaning,
                            hsk_level: word.hsk_level
                        });
                        addedCount++;
                    } catch (error) {
                        console.error('Error auto-adding word:', error);
                        // If we hit 400 (daily limit), that's expected, stop
                        if (error.response?.status === 400) {
                            break;
                        }
                    }
                }
                
                console.log(`Successfully auto-added ${addedCount} words`);
                
                // Reload progress after adding words
                if (addedCount > 0) {
                    await loadProgress();
                    await loadSuggestedWords();
                }
            }
        }
        
        // NOW load the session queue (which includes the newly added words)
        const session = await learningAPI.getDailyWords();
        setSessionInfo(session);
        const queue = session?.words || [];
        
        setCards(queue);
        setSessionComplete((session?.total_remaining || 0) === 0);
        setCurrentIndex(0);
        setIsFlipped(false);
        setShowQuality(false);
    };

    const loadDailyWords = async () => {
        try {
            setLoading(true);
            setReviewMode('daily');
            setCollectionData(null);
            setSessionComplete(false);
            setCheckedNewWords(new Set()); // Reset checked words for new session
            
            // Load settings, progress, and suggestions first
            const [settingsData, progressData, suggestionsData] = await Promise.all([
                learningAPI.getSettings(),
                learningAPI.getProgress(),
                fetch('http://localhost:8000/api/suggest-next-words?limit=50').then(r => r.json())
            ]);
            
            setSettings(settingsData);
            setProgress(progressData);
            setSuggestedWords(suggestionsData);
            
            // Then refresh queue which will auto-add words if needed
            await refreshDailyQueue(settingsData, progressData, suggestionsData);
        } catch (error) {
            console.error('Error loading words:', error);
            setSessionInfo(null);
            setCards([]);
            setSessionComplete(false);
            alert('⚠️ Error loading words. Asegúrate de que el backend esté activo en http://localhost:8000');
        } finally {
            setLoading(false);
        }
    };

    const loadCollectionWords = async () => {
        if (!collectionData || !collectionData.words) {
            setCards([]);
            return;
        }
        await loadCollectionWordsFromData(collectionData);
    };

    const loadStats = async () => {
        try {
            const data = await learningAPI.getStats();
            setStats(data);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    };

    const loadProgress = async () => {
        try {
            const data = await learningAPI.getProgress();
            setProgress(data);
        } catch (error) {
            console.error('Error loading progress:', error);
        }
    };

    const loadSettings = async () => {
        try {
            const data = await learningAPI.getSettings();
            setSettings(data);
        } catch (error) {
            console.error('Error loading settings:', error);
            // Default to 5 if settings not available
            setSettings({ daily_new_words_limit: 5 });
        }
    };

    const handleMarkKnown = async () => {
        const currentCard = cards[currentIndex];
        try {
            // Submit with quality 5 (perfect) to mark as mastered immediately
            await learningAPI.submitAttempt(currentCard.id, 5);
            await Promise.all([loadStats(), loadProgress()]);
            
            // Mark as checked and move to next
            const newSet = new Set(checkedNewWords);
            newSet.add(currentCard.id);
            setCheckedNewWords(newSet);
            
            if (reviewMode === 'daily') {
                await refreshDailyQueue(null, null, null, true);
            } else {
                handleNext();
            }
        } catch (error) {
            console.error('Error marking word as known:', error);
            alert('Error al marcar la palabra como conocida');
        }
    };

    const handleStartLearning = () => {
        const currentCard = cards[currentIndex];
        const newSet = new Set(checkedNewWords);
        newSet.add(currentCard.id);
        setCheckedNewWords(newSet);
    };

    const handleQualitySubmit = async (quality) => {
        if (currentIndex >= cards.length) return;
        const currentCard = cards[currentIndex];

        if (!currentCard.id) {
            setShowQuality(false);
            handleNext();
            return;
        }

        // For collection mode, just move to next without submitting to backend
        if (reviewMode === 'collection' && currentCard.isCollectionWord) {
            setShowQuality(false);
            handleNext();
            return;
        }

        try {
            if (reviewMode === 'daily') {
                setQueueRefreshing(true);
            }

            await learningAPI.submitAttempt(currentCard.id, quality);
            await Promise.all([loadStats(), loadProgress()]);

            setShowQuality(false);
            setIsFlipped(false);

            if (reviewMode === 'daily') {
                await refreshDailyQueue(null, null, null, true); // Skip auto-add after submit
            } else {
                handleNext();
            }
        } catch (error) {
            console.error('Error submitting attempt:', error);
            alert('Error al enviar calificación. Intenta de nuevo.');
        } finally {
            if (reviewMode === 'daily') {
                setQueueRefreshing(false);
            }
        }
    };

    const handleNext = () => {
        if (cards.length === 0) return;

        if (currentIndex < cards.length - 1) {
            setIsFlipped(false);
            setShowQuality(false);
            setTimeout(() => setCurrentIndex((c) => c + 1), 150);
        } else if (reviewMode === 'daily') {
            refreshDailyQueue().catch(err => console.error('Error refreshing queue', err));
        } else {
            // Finished review mode - show completion screen
            setCards([]);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setIsFlipped(false);
            setShowQuality(false);
            setTimeout(() => setCurrentIndex((c) => c - 1), 150);
        }
    };

    const handleFlip = () => {
        setIsFlipped(prev => !prev);
        if (!isFlipped) {
            setShowQuality(true);
        }
    };

    const handleAddSuggestedWord = async (word) => {
        try {
            setAddingWord(true);
            await learningAPI.addWord({
                word_simplified: word.simplified,
                word_pinyin: word.pinyin,
                word_meaning: word.meaning,
                hsk_level: word.hsk_level
            });

            await loadDailyWords();
            await loadProgress();
            await loadSuggestedWords();
            window.dispatchEvent(new Event('wordAdded'));
        } catch (error) {
            if (error.message.includes('Daily limit')) {
                const limit = settings?.daily_new_words_limit || 5;
                alert(`⚠️ Has alcanzado el límite de ${limit} palabras nuevas por día`);
            } else {
                console.error('Error adding word:', error);
                alert('Error al añadir palabra: ' + error.message);
            }
        } finally {
            setAddingWord(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center text-slate-400 py-20">
                <div className="text-2xl mb-4">🔄</div>
                <div>Loading your daily words...</div>
            </div>
        );
    }

    if (cards.length === 0) {
        // Show completion screen for review modes
        if (reviewMode === 'all') {
            return (
                <div className="max-w-2xl mx-auto space-y-8">
                    <div className="text-center py-10 space-y-4">
                        <div className="text-6xl mb-4">🎉</div>
                        <h2 className="text-3xl font-bold text-white">¡Ya has completado tu repaso!</h2>
                        <p className="text-slate-400">Has revisado todas las palabras.</p>
                        <div className="flex justify-center gap-3 flex-wrap mt-6">
                            <button
                                onClick={() => {
                                    loadDailyWords();
                                    setReviewMode('daily');
                                }}
                                className="px-6 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 hover:border-cyan-400/50 font-semibold"
                            >
                                ← Volver al Menú
                            </button>
                            <button
                                onClick={handleReviewAll}
                                className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-xl transition-all border border-purple-500/30 hover:border-purple-400/50"
                            >
                                🔄 Repasar de Nuevo
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        if (reviewMode === 'hsk-level') {
            return (
                <div className="max-w-2xl mx-auto space-y-8">
                    <div className="text-center py-10 space-y-4">
                        <div className="text-6xl mb-4">🎉</div>
                        <h2 className="text-3xl font-bold text-white">¡Ya has completado tu repaso!</h2>
                        <p className="text-slate-400">Has revisado todas las palabras de HSK {selectedHSKLevel?.replace('old-', '').replace('new-', '')}.</p>
                        <div className="flex justify-center gap-3 flex-wrap mt-6">
                            <button
                                onClick={() => {
                                    loadDailyWords();
                                    setReviewMode('daily');
                                }}
                                className="px-6 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 hover:border-cyan-400/50 font-semibold"
                            >
                                ← Volver al Menú
                            </button>
                            <button
                                onClick={() => handleReviewHSKLevel(selectedHSKLevel)}
                                className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-xl transition-all border border-purple-500/30 hover:border-purple-400/50"
                            >
                                🔄 Repasar de Nuevo
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        if (reviewMode === 'collection') {
            return (
                <div className="max-w-2xl mx-auto space-y-8">
                    <div className="text-center py-10 space-y-4">
                        <div className="text-6xl mb-4">🎉</div>
                        <h2 className="text-3xl font-bold text-white">¡Colección completada!</h2>
                        <p className="text-slate-400">Has repasado todas las palabras de "{collectionData?.name}".</p>
                        <div className="flex justify-center gap-3 flex-wrap mt-6">
                            <button
                                onClick={() => {
                                    setCollectionData(null);
                                    loadDailyWords();
                                    setReviewMode('daily');
                                }}
                                className="px-6 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 hover:border-cyan-400/50 font-semibold"
                            >
                                ← Volver al Menú
                            </button>
                            <button
                                onClick={() => loadCollectionWords()}
                                className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-xl transition-all border border-purple-500/30 hover:border-purple-400/50"
                            >
                                🔄 Repasar de Nuevo
                            </button>
                            <button
                                onClick={() => {
                                    const event = new CustomEvent('switchTab', { detail: 'collections' });
                                    window.dispatchEvent(event);
                                }}
                                className="px-6 py-3 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-xl transition-all border border-green-500/30 hover:border-green-400/50"
                            >
                                📚 Ver Colecciones
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        // Daily mode empty state
        if (reviewMode === 'daily') {
            if (sessionComplete) {
                return (
                    <div className="max-w-2xl mx-auto space-y-8">
                        <div className="text-center py-10 space-y-4">
                            <div className="text-6xl mb-4">🎉</div>
                            <h2 className="text-3xl font-bold text-white">Sesión completada</h2>
                            <p className="text-slate-400">Ya has estudiado todas las palabras previstas para hoy.</p>
                            <p className="text-xs text-slate-500">Vuelve mañana para una nueva sesión o repasa lo que quieras 👇</p>
                            <div className="flex justify-center gap-3 flex-wrap">
                                <button
                                    onClick={handleReviewAll}
                                    className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-xl transition-all border border-purple-500/30 hover:border-purple-400/50"
                                >
                                    🔄 Repasar Todo
                                </button>
                            </div>
                        </div>
                    </div>
                );
            }
        }
    }

    const currentCard = cards[currentIndex];
    const cardProgress = cards.length > 0 ? ((currentIndex + 1) / cards.length) * 100 : 0;

    // Check if it's a new word (repetitions === 0) that hasn't been checked yet
    if (reviewMode === 'daily' && currentCard && currentCard.id && currentCard.repetitions === 0 && !checkedNewWords.has(currentCard.id)) {
        return (
            <div className="max-w-2xl mx-auto text-center py-20 space-y-8 animate-fade-in">
                <div className="space-y-4">
                    <div className="text-sm text-cyan-400 font-semibold uppercase tracking-wider">Nueva Palabra Detectada</div>
                    <h2 className="text-6xl font-bold text-white mb-2">{currentCard.word_simplified}</h2>
                    <p className="text-2xl text-slate-400">{currentCard.word_pinyin}</p>
                </div>

                <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700 max-w-lg mx-auto">
                    <h3 className="text-xl font-semibold text-white mb-4">¿Ya conoces esta palabra?</h3>
                    <p className="text-slate-400 mb-6">
                        Si ya la dominas, podemos marcarla como aprendida y saltarla por hoy.
                        Si es nueva para ti, comenzaremos a practicarla.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                            onClick={handleMarkKnown}
                            className="px-6 py-4 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-xl transition-all border border-green-500/30 font-semibold flex items-center justify-center gap-2"
                        >
                            <span>✅</span> ¡Sí, ya la sé!
                        </button>
                        <button
                            onClick={handleStartLearning}
                            className="px-6 py-4 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 font-semibold flex items-center justify-center gap-2"
                        >
                            <span>🎓</span> Quiero aprenderla
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="text-center space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="flex-1"></div>
                        <div className="flex-1 text-center">
                            <h2 className="text-3xl font-bold text-white">
                                {reviewMode === 'daily' && 'Daily Learning'}
                                {reviewMode === 'all' && 'Review All Learned'}
                                {reviewMode === 'hsk-level' && `HSK ${selectedHSKLevel?.replace('old-', '').replace('new-', '')} Practice`}
                                {reviewMode === 'collection' && `📚 ${collectionData?.name || 'Colección'}`}
                            </h2>
                            <p className="text-slate-400">
                                {reviewMode === 'collection' 
                                    ? `Repasando ${collectionData?.words?.length || 0} palabras` 
                                    : 'Spaced Repetition System · Click to reveal answer'
                                }
                            </p>
                        </div>
                        <div className="flex-1 flex justify-end">
                            {(reviewMode === 'all' || reviewMode === 'hsk-level' || reviewMode === 'collection') && (
                                <button
                                    onClick={() => {
                                        setCollectionData(null);
                                        loadDailyWords();
                                        setReviewMode('daily');
                                    }}
                                    className="px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-slate-300 rounded-xl transition-all text-sm font-semibold"
                                >
                                    ← Volver al Menú
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                {(stats || progress) && (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                        {progress && (
                            <>
                                <div className="text-center">
                                    <div className={`text-2xl font-bold ${progress.new_words_today >= (settings?.daily_new_words_limit || 5) ? 'text-green-400' : 'text-cyan-400'}`}>
                                        {progress.new_words_today}/{settings?.daily_new_words_limit || 5}
                                    </div>
                                    <div className="text-xs text-slate-500">New Today</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-blue-400">{progress.reviews_today}</div>
                                    <div className="text-xs text-slate-500">Reviewed</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-green-400">{progress.correct_today}</div>
                                    <div className="text-xs text-slate-500">Correct</div>
                                </div>
                            </>
                        )}
                        {stats && (
                            <>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-purple-400">{stats.streak_days}</div>
                                    <div className="text-xs text-slate-500">Day Streak</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-yellow-400">{stats.accuracy}%</div>
                                    <div className="text-xs text-slate-500">Accuracy</div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {reviewMode === 'daily' && sessionInfo && (
                    <div className="text-center text-sm text-slate-400">
                        <span className="font-semibold text-cyan-300">{sessionInfo.total_remaining}</span> repeticiones pendientes ·{' '}
                        {sessionInfo.new_words_count} nuevas · {sessionInfo.review_words_count} repaso
                    </div>
                )}

                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className="bg-cyan-500 h-full transition-all duration-300" style={{ width: `${cardProgress}%` }} />
                </div>
                <div className="text-center text-slate-500 text-sm">
                    Card {cards.length === 0 ? 0 : currentIndex + 1} of {cards.length}
                </div>

                {cards.length > 0 && (
                    <div className="perspective-1000 h-96 w-full cursor-pointer group" onClick={handleFlip}>
                        <div className={`relative w-full h-full transition-all duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                            <div className="absolute w-full h-full backface-hidden bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-3xl flex flex-col items-center justify-center shadow-2xl shadow-black/50 group-hover:border-cyan-500/30 transition-colors">
                                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-700/50 text-slate-400 absolute top-6 right-6">
                                    {currentCard.hsk_level?.replace('old-', 'HSK ').replace('new-', 'HSK ') || 'HSK'}
                                </span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const fullWord = hskData.find(w => w.simplified === currentCard.word_simplified);
                                        if (fullWord) setSelectedWord(fullWord);
                                    }}
                                    className="absolute top-6 left-6 p-2 rounded-full bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-all"
                                    title="Ver detalles"
                                >
                                    <IoInformationCircleOutline className="text-2xl" />
                                </button>
                                <div className="text-8xl font-bold text-white mb-4">{currentCard.word_simplified}</div>
                                <div className="text-slate-500 text-sm mt-4">Click to reveal</div>
                            </div>

                            <div className="absolute w-full h-full backface-hidden rotate-y-180 bg-gradient-to-br from-slate-800 to-slate-900 border border-cyan-500/30 rounded-3xl flex flex-col items-center justify-center shadow-2xl shadow-cyan-500/10">
                                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-700/50 text-slate-400 absolute top-6 right-6">
                                    {currentCard.hsk_level?.replace('old-', 'HSK ').replace('new-', 'HSK ') || 'HSK'}
                                </span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const fullWord = hskData.find(w => w.simplified === currentCard.word_simplified);
                                        if (fullWord) setSelectedWord(fullWord);
                                    }}
                                    className="absolute top-6 left-6 p-2 rounded-full bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-all"
                                    title="Ver detalles"
                                >
                                    <IoInformationCircleOutline className="text-2xl" />
                                </button>
                                <div className="text-6xl font-bold text-white mb-2">{currentCard.word_simplified}</div>
                                <div className="text-3xl font-mono text-cyan-400 mb-4">{currentCard.word_pinyin?.toLowerCase()}</div>
                                <div className="text-xl text-slate-300 border-t border-slate-700/50 pt-4 px-8 text-center max-w-md">{currentCard.word_meaning}</div>
                                {currentCard.id && (
                                    <div className="mt-6 text-sm text-slate-500">
                                        Repetitions: {currentCard.repetitions} · Interval: {currentCard.interval}d
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {showQuality && isFlipped && currentCard?.id && (
                    <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                        <p className="text-center text-slate-400 font-medium">How well did you remember this word?</p>
                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                {[
                                    { q: 0, label: 'Forgot', classes: 'bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20' },
                                    { q: 1, label: 'Hard', classes: 'bg-orange-500/10 text-orange-400 border-orange-500/30 hover:bg-orange-500/20' },
                                    { q: 2, label: 'Difficult', classes: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/20' },
                                    { q: 3, label: 'Good', classes: 'bg-lime-500/10 text-lime-400 border-lime-500/30 hover:bg-lime-500/20' },
                                    { q: 4, label: 'Easy', classes: 'bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20' },
                                    { q: 5, label: 'Perfect', classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20' }
                                ].map(({ q, label, classes }) => (
                                    <button
                                        key={q}
                                        onClick={() => handleQualitySubmit(q)}
                                        disabled={queueRefreshing}
                                        className={`py-3 px-4 rounded-xl font-bold transition-all hover:scale-105 border ${classes} disabled:opacity-40 disabled:cursor-not-allowed`}
                                    >
                                    <div className="text-lg">{q}</div>
                                    <div className="text-xs opacity-75">{label}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {showQuality && isFlipped && currentCard && !currentCard.id && (
                    <div className="space-y-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <p className="text-slate-400 font-medium">📖 Modo Preview - Esta palabra aún no está en tu lista de aprendizaje</p>
                        <div className="text-xl text-slate-300 border-t border-slate-700/50 pt-4 px-8 text-center max-w-md mx-auto">
                            <span className="font-bold text-cyan-400">Significado: </span>{currentCard.word_meaning}
                        </div>
                        <button
                            onClick={handleNext}
                            className="px-8 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-xl font-bold transition-all"
                        >
                            Siguiente →
                        </button>
                    </div>
                )}

                {!showQuality && cards.length > 0 && (
                    <div className="flex justify-between items-center px-8">
                        <button
                            onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                            disabled={currentIndex === 0}
                            className="p-4 rounded-full bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            ← Prev
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleFlip(); }}
                            className="px-8 py-3 rounded-xl bg-cyan-500/10 text-cyan-400 font-bold hover:bg-cyan-500/20 transition-all"
                        >
                            Flip
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleNext(); }}
                            disabled={cards.length === 0}
                            className="p-4 rounded-full bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>

            {selectedWord && (
                <WordDetailModal
                    word={selectedWord}
                    onClose={() => setSelectedWord(null)}
                />
            )}
        </>
    );
};

export default FlashcardGame;