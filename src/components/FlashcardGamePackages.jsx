import React, { useState, useEffect } from 'react';
import { learningAPI, packagesAPI } from '../services/api';
import WordDetailModal from './WordDetailModal';
import { IoInformationCircleOutline, IoArrowBack } from 'react-icons/io5';

const FlashcardGamePackages = () => {
    const [userPackages, setUserPackages] = useState([]);
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(true);
    const [showQuality, setShowQuality] = useState(false);
    const [selectedWord, setSelectedWord] = useState(null);
    const [packageProgress, setPackageProgress] = useState(null);

    useEffect(() => {
        loadUserPackages();

        const handlePackagesChanged = () => {
            loadUserPackages();
        };

        window.addEventListener('packagesChanged', handlePackagesChanged);

        return () => {
            window.removeEventListener('packagesChanged', handlePackagesChanged);
        };
    }, []);

    const loadUserPackages = async () => {
        try {
            setLoading(true);
            const packages = await packagesAPI.getUserPackages();
            const activePackages = packages.filter(p => p.is_active);
            setUserPackages(activePackages);
        } catch (error) {
            console.error('Error loading packages:', error);
        } finally {
            setLoading(false);
        }
    };

    const [checkedNewWords, setCheckedNewWords] = useState(new Set());

    // ... (existing useEffect and loadUserPackages)

    const handleSelectPackage = async (pkg) => {
        try {
            setLoading(true);
            setSelectedPackage(pkg);

            // NUEVO: Usa getDailySession para mantener palabras consistentes
            const dailySession = await packagesAPI.getDailySession(pkg.package_id);
            setCards(dailySession.words || []);
            setPackageProgress({
                new_words_today: dailySession.new_words_count || 0,
                reviews_today: dailySession.review_words_count || 0,
                daily_goal: 5
            });
            setCurrentIndex(0);
            setIsFlipped(false);
            setShowQuality(false);
            setCheckedNewWords(new Set()); // Reset checked words for new session
        } catch (error) {
            console.error('Error loading package words:', error);
            alert('Error al cargar las palabras del paquete');
        } finally {
            setLoading(false);
        }
    };

    const handleFlip = () => {
        setIsFlipped(!isFlipped);
        if (!isFlipped) {
            setShowQuality(true);
        }
    };

    const handleQualitySubmit = async (quality) => {
        const currentCard = cards[currentIndex];

        if (currentCard.is_new) {
            // New word - learn it from package
            try {
                await packagesAPI.learnWordFromPackage(
                    selectedPackage.package_id,
                    currentCard.word_index
                );
            } catch (error) {
                console.error('Error learning word:', error);
                if (error.message.includes('Daily limit')) {
                    alert('⚠️ Has alcanzado el límite diario de este paquete');
                }
            }
        } else if (currentCard.id) {
            // Review existing word
            try {
                await learningAPI.submitAttempt(currentCard.id, quality);
            } catch (error) {
                console.error('Error submitting attempt:', error);
            }
        }

        // Move to next card
        if (currentIndex < cards.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setIsFlipped(false);
            setShowQuality(false);
        } else {
            // Reload package to get updated progress
            await handleSelectPackage(selectedPackage);
        }
    };

    const handleMarkKnown = async () => {
        const currentCard = cards[currentIndex];
        const wordData = {
            word_simplified: currentCard.simplified,
            word_pinyin: currentCard.pinyin,
            word_meaning: currentCard.meaning,
            hsk_level: currentCard.hsk_level,
            word_index: currentCard.word_index
        };

        try {
            await packagesAPI.markWordAsKnown(selectedPackage.package_id, wordData);

            // Remove all instances of this word from current session
            const newCards = cards.filter(c => c.word_index !== currentCard.word_index);
            setCards(newCards);

            // Adjust index if necessary
            if (currentIndex >= newCards.length) {
                setCurrentIndex(Math.max(0, newCards.length - 1));
            }

        } catch (error) {
            console.error('Error marking word as known:', error);
            if (error.message.includes('Daily limit')) {
                alert('⚠️ Ya completaste el cupo de palabras nuevas para este paquete hoy');
            } else {
                alert('Error al marcar la palabra como conocida');
            }
        }
    };

    const handleStartLearning = () => {
        const currentCard = cards[currentIndex];
        const newSet = new Set(checkedNewWords);
        newSet.add(currentCard.word_index);
        setCheckedNewWords(newSet);
    };

    const handleBackToPackages = () => {
        setSelectedPackage(null);
        setCards([]);
        setCurrentIndex(0);
        loadUserPackages();
    };

    if (loading) {
        return (
            <div className="text-center text-slate-400 py-20">
                <div className="text-2xl mb-4">🔄</div>
                <div>Cargando...</div>
            </div>
        );
    }

    // No active packages
    if (userPackages.length === 0) {
        return (
            <div className="max-w-2xl mx-auto text-center py-20 space-y-6">
                <div className="text-6xl mb-4">📦</div>
                <h2 className="text-3xl font-bold text-white">No Tienes Paquetes Activos</h2>
                <p className="text-slate-400 text-lg">
                    Para comenzar a aprender, activa al menos un paquete HSK
                </p>
                <button
                    onClick={() => {
                        const event = new CustomEvent('switchTab', { detail: 'packages' });
                        window.dispatchEvent(event);
                    }}
                    className="px-8 py-4 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 font-semibold text-lg"
                >
                    📦 Ir a Mis Paquetes
                </button>
            </div>
        );
    }

    // Package selection screen
    if (!selectedPackage) {
        return (
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
                        Flashcards - Aprendizaje Diario
                    </h1>
                    <p className="text-slate-400">Selecciona un paquete para practicar hoy</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {userPackages.map((pkg) => (
                        <div
                            key={pkg.id}
                            onClick={() => handleSelectPackage(pkg)}
                            className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700 rounded-2xl p-6 hover:border-cyan-500/50 transition-all cursor-pointer group"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-white group-hover:text-cyan-400 transition-colors">
                                        {pkg.package_name}
                                    </h3>
                                    <p className="text-sm text-slate-400">{pkg.hsk_level}</p>
                                </div>
                                <div className="text-4xl">🎴</div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-400">Progreso:</span>
                                    <span className="text-cyan-400 font-semibold">
                                        {pkg.words_learned}/{pkg.total_words} palabras
                                    </span>
                                </div>
                                <div className="w-full bg-slate-700 rounded-full h-2">
                                    <div
                                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2 rounded-full transition-all"
                                        style={{ width: `${pkg.progress_percentage}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-sm mt-4">
                                    <span className="text-slate-400">Dominadas:</span>
                                    <span className="text-green-400 font-semibold">
                                        {pkg.words_mastered} palabras
                                    </span>
                                </div>
                            </div>

                            <button className="w-full mt-4 px-4 py-3 bg-cyan-500/10 group-hover:bg-cyan-500/20 text-cyan-400 rounded-xl transition-all font-semibold">
                                Estudiar Ahora →
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Flashcard study screen
    const currentCard = cards[currentIndex];

    if (!currentCard) {
        return (
            <div className="max-w-2xl mx-auto text-center py-20 space-y-6">
                <div className="text-6xl mb-4">🎉</div>
                <h2 className="text-3xl font-bold text-white">¡Completado!</h2>
                <p className="text-slate-400 text-lg">
                    Has completado todas las palabras de hoy para {selectedPackage.package_name}
                </p>
                {packageProgress && (
                    <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 inline-block">
                        <div className="text-sm text-slate-400 mb-2">Hoy en {selectedPackage.package_name}:</div>
                        <div className="flex gap-6 text-center">
                            <div>
                                <div className="text-2xl font-bold text-cyan-400">
                                    {packageProgress.new_words_today}/{packageProgress.daily_goal}
                                </div>
                                <div className="text-xs text-slate-500">Palabras Nuevas</div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-purple-400">
                                    {packageProgress.reviews_today}
                                </div>
                                <div className="text-xs text-slate-500">Repasos</div>
                            </div>
                        </div>
                    </div>
                )}
                <button
                    onClick={handleBackToPackages}
                    className="px-8 py-4 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 text-cyan-400 rounded-xl transition-all border border-cyan-500/30 font-semibold"
                >
                    ← Volver a Paquetes
                </button>
            </div>
        );
    }

    // Check if it's a new word that hasn't been checked yet
    if (currentCard.is_new && !checkedNewWords.has(currentCard.word_index)) {
        return (
            <div className="max-w-2xl mx-auto text-center py-20 space-y-8 animate-fade-in">
                <div className="space-y-4">
                    <div className="text-sm text-cyan-400 font-semibold uppercase tracking-wider">Nueva Palabra Detectada</div>
                    <h2 className="text-6xl font-bold text-white mb-2">{currentCard.simplified}</h2>
                    <p className="text-2xl text-slate-400">{currentCard.pinyin}</p>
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
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Header with back button */}
            <div className="flex items-center justify-between">
                <button
                    onClick={handleBackToPackages}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all"
                >
                    <IoArrowBack /> Volver
                </button>
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-white">{selectedPackage.package_name}</h2>
                    <p className="text-sm text-slate-400">
                        Palabra {currentIndex + 1} de {cards.length}
                    </p>
                </div>
                <div className="w-24"></div>
            </div>

            {/* Progress indicator */}
            {packageProgress && (
                <div className="flex gap-4 justify-center text-sm">
                    <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg px-4 py-2">
                        <span className="text-cyan-400 font-semibold">
                            {packageProgress.new_words_today}/{packageProgress.daily_goal} nuevas
                        </span>
                    </div>
                    <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg px-4 py-2">
                        <span className="text-purple-400 font-semibold">
                            {packageProgress.reviews_today} repasos
                        </span>
                    </div>
                </div>
            )}

            {/* Flashcard */}
            <div
                onClick={handleFlip}
                className={`relative w-full aspect-[3/2] cursor-pointer perspective-1000 ${isFlipped ? '' : 'hover:scale-105'
                    } transition-transform`}
            >
                <div
                    className={`absolute inset-0 transition-all duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''
                        }`}
                >
                    {/* Front */}
                    <div
                        className={`absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-slate-700 flex flex-col items-center justify-center p-8 ${isFlipped ? 'invisible' : ''
                            }`}
                    >
                        {currentCard.is_new && (
                            <div className="absolute top-4 right-4 px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-sm font-semibold border border-green-500/30">
                                ✨ Nueva
                            </div>
                        )}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setSelectedWord(currentCard);
                            }}
                            className="absolute top-4 left-4 p-2 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-all"
                        >
                            <IoInformationCircleOutline className="text-2xl text-slate-400 hover:text-cyan-400" />
                        </button>
                        <div className="text-8xl font-bold mb-4">{currentCard.simplified}</div>
                        <div className="text-slate-500 text-lg">Clic para voltear</div>
                    </div>

                    {/* Back */}
                    <div
                        className={`absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-2 border-cyan-500/30 flex flex-col items-center justify-center p-8 ${!isFlipped ? 'invisible' : ''
                            }`}
                    >
                        <div className="text-6xl font-bold mb-4 text-white">{currentCard.simplified}</div>
                        <div className="text-3xl text-cyan-400 mb-4">{currentCard.pinyin}</div>
                        <div className="text-xl text-slate-300 text-center">{currentCard.meaning}</div>
                    </div>
                </div>
            </div>

            {/* Quality rating buttons */}
            {showQuality && (
                <div className="space-y-4 animate-fade-in">
                    <p className="text-center text-slate-400">¿Qué tan bien recordaste esta palabra?</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <button
                            onClick={() => handleQualitySubmit(0)}
                            className="px-4 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-xl transition-all border border-red-500/30 font-semibold"
                        >
                            😰 No la recordé
                        </button>
                        <button
                            onClick={() => handleQualitySubmit(3)}
                            className="px-4 py-3 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 rounded-xl transition-all border border-yellow-500/30 font-semibold"
                        >
                            🤔 Con dificultad
                        </button>
                        <button
                            onClick={() => handleQualitySubmit(4)}
                            className="px-4 py-3 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-xl transition-all border border-green-500/30 font-semibold"
                        >
                            😊 Bien
                        </button>
                        <button
                            onClick={() => handleQualitySubmit(5)}
                            className="px-4 py-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-xl transition-all border border-emerald-500/30 font-semibold col-span-2 md:col-span-3"
                        >
                            🎉 Perfecta
                        </button>
                    </div>
                </div>
            )}

            {/* Word Detail Modal */}
            {selectedWord && (
                <WordDetailModal
                    word={selectedWord}
                    onClose={() => setSelectedWord(null)}
                />
            )}
        </div>
    );
};

export default FlashcardGamePackages;
