import React, { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import StrokeOrderDisplay from './StrokeOrderDisplay';
import { learningAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const WordDetailModal = ({ word, onClose }) => {
    const [isLearned, setIsLearned] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [aiExplanation, setAiExplanation] = useState(null);
    const [isLoadingAI, setIsLoadingAI] = useState(false);
    const { isPremium } = useAuth();
    const [showCollectionMenu, setShowCollectionMenu] = useState(false);
    const [collections, setCollections] = useState([]);
    const [loadingCollections, setLoadingCollections] = useState(false);
    const [expandedSections, setExpandedSections] = useState({
        meanings: false,
        pronunciation: false,
        strokeOrder: true, // Abierto por defecto
        additionalInfo: false,
        aiHelper: false
    });

    // Cerrar modal con Esc
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);
    if (!word) return null;

    const toggleSection = (section) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    // Combine all meanings from all forms
    const getAllMeanings = () => {
        const allMeanings = [];
        const pinyins = [];
        
        word.forms?.forEach(form => {
            // Collect pinyin
            const pinyin = form.transcriptions?.pinyin;
            if (pinyin && !pinyins.includes(pinyin)) {
                pinyins.push(pinyin);
            }
            
            // Collect meanings
            if (form.meanings) {
                form.meanings.forEach(meaning => {
                    if (!allMeanings.includes(meaning)) {
                        allMeanings.push(meaning);
                    }
                });
            }
        });
        
        return {
            allMeanings: allMeanings.slice(0, 5), // Max 5 meanings
            allPinyins: pinyins,
            combinedMeaning: allMeanings.slice(0, 5).join('; '),
            combinedPinyin: pinyins.join(', ')
        };
    };

    const { allMeanings, allPinyins, combinedMeaning, combinedPinyin } = getAllMeanings();
    const form = word.forms?.[0]; // Still keep first form for other data

    const handleAddToLearning = async () => {
        if (isLoading) return;
        
        setIsLoading(true);
        try {
            // Add word to learning system with combined meanings
            const result = await learningAPI.addWord({
                word_simplified: word.simplified,
                word_pinyin: combinedPinyin.toLowerCase() || '',
                word_meaning: combinedMeaning || '',
                hsk_level: word.level?.find(l => l.startsWith('old-')) || 'old-1'
            });
            
            console.log('Word added successfully:', result);
            setIsLearned(true);
            
            // Dispatch event to reload flashcards
            const event = new CustomEvent('wordAdded');
            window.dispatchEvent(event);
            
            alert(`✅ "${word.simplified}" added to your learning list!`);
        } catch (error) {
            console.error('Error adding word:', error);
            
            // Check if it's a daily limit error
            if (error.message.includes('Daily limit reached') || error.message.includes('400')) {
                alert(`⚠️ Daily Limit Reached!\n\nYou can only add 5 new words per day.\nCome back tomorrow to add more! 📚`);
            } else if (error.message.includes('fetch')) {
                alert(`⚠️ Connection Error\n\nMake sure the backend is running on http://localhost:8000`);
            } else {
                alert(`⚠️ Error: ${error.message}`);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handlePracticeNow = () => {
        // Close modal and switch to flashcards tab
        onClose();
        // Trigger tab change to flashcards
        const event = new CustomEvent('switchTab', { detail: 'flashcards' });
        window.dispatchEvent(event);
    };

    const handleGetAIExplanation = async () => {
        // Check if user is premium
        if (!isPremium()) {
            setAiExplanation('🌟 **Premium Feature**\n\nEl asistente de IA con explicaciones detalladas es una función exclusiva para usuarios Premium.\n\n✨ Con Premium obtienes:\n• Explicaciones detalladas con IA\n• Análisis de radicales\n• Frases de ejemplo personalizadas\n• Consejos mnemotécnicos\n\n¡Actualiza a Premium para desbloquear esta función!');
            setIsLoadingAI(false);
            return;
        }

        setIsLoadingAI(true);
        try {
            const result = await learningAPI.getWordExplanation(word.simplified);
            setAiExplanation(result.explanation);
        } catch (error) {
            console.error('Error getting AI explanation:', error);
            
            // Check if it's a premium restriction error
            if (error.message.includes('Premium') || error.message.includes('403')) {
                setAiExplanation('🌟 **Premium Feature Required**\n\nThis AI assistant feature is exclusive to Premium users.\n\nUpgrade to Premium to unlock detailed AI-powered explanations!');
            } else {
                setAiExplanation('❌ **Error**\n\nNo se pudo obtener la explicación. Verifica que la API key de DeepSeek esté configurada en el backend.');
            }
        } finally {
            setIsLoadingAI(false);
        }
    };

    const loadCollections = async () => {
        setLoadingCollections(true);
        try {
            const data = await learningAPI.get('/collections');
            setCollections(data || []);
        } catch (error) {
            console.error('Error loading collections:', error);
            setCollections([]);
        } finally {
            setLoadingCollections(false);
        }
    };

    const handleAddToCollection = async (collectionId) => {
        try {
            await learningAPI.post(`/collections/${collectionId}/words`, {
                word_simplified: word.simplified,
                word_pinyin: combinedPinyin.toLowerCase() || '',
                word_meaning: combinedMeaning || '',
                hsk_level: word.level?.find(l => l.startsWith('old-')) || 'old-1'
            });
            alert(`✅ "${word.simplified}" añadida a la colección`);
            setShowCollectionMenu(false);
        } catch (error) {
            console.error('Error adding to collection:', error);
            if (error.message.includes('already exists')) {
                alert('⚠️ Esta palabra ya está en la colección');
            } else {
                alert('❌ Error al añadir a la colección');
            }
        }
    };

    const handleShowCollectionMenu = () => {
        if (!showCollectionMenu) {
            loadCollections();
        }
        setShowCollectionMenu(!showCollectionMenu);
    };

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
            onClick={onClose}
        >
            <div 
                className="relative bg-slate-900 border-2 border-slate-700 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slideUp"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-800 hover:bg-red-500 text-white flex items-center justify-center transition-all duration-200 z-10 hover:scale-110 active:scale-95"
                >
                    ✕
                </button>

                {/* Header */}
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 rounded-t-3xl border-b border-slate-700">
                    <div className="flex items-start gap-6">
                        <div className="flex-1">
                            <div className="text-7xl font-bold text-white mb-3">
                                {word.simplified}
                            </div>
                            {word.traditional && word.traditional !== word.simplified && (
                                <div className="text-3xl text-slate-400 mb-2">
                                    Traditional: {form?.traditional}
                                </div>
                            )}
                            <div className="text-3xl font-mono text-cyan-400 mb-2">
                                {combinedPinyin.toLowerCase() || ''}
                            </div>
                            <div className="flex gap-2 flex-wrap mb-4">
                                <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                                    {word.level?.find(l => l.startsWith('old-'))?.replace('old-', 'HSK ') || 'HSK'}
                                </span>
                                {isLearned && (
                                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                                        ✓ Learned
                                    </span>
                                )}
                                {word.frequency && (
                                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                        Frequency: #{word.frequency}
                                    </span>
                                )}
                            </div>
                            {/* Meanings como badges, en línea, salto cada 3 - showing ALL meanings from ALL forms */}
                            <div className="flex flex-wrap gap-2 mb-2">
                                {allMeanings.map((meaning, idx) => (
                                    <React.Fragment key={idx}>
                                        <span
                                            className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/40 transition-colors cursor-default w-fit"
                                            title={meaning}
                                        >
                                            {meaning}
                                        </span>
                                        {(idx + 1) % 3 === 0 && <div className="w-full" />}
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    


                    {/* How to Write - Stroke Order */}
                    <section>
                        <button
                            onClick={() => toggleSection('strokeOrder')}
                            className="w-full text-left text-lg font-bold text-cyan-400 mb-3 flex items-center justify-between gap-2 hover:text-cyan-300 transition-all duration-200 hover:translate-x-1 active:scale-95 hover:bg-cyan-500/5 rounded-lg p-2 -m-2"
                        >
                            <div className="flex items-center gap-2">
                                <span className="transition-transform duration-200 hover:scale-110">✍️</span> How to Write - Stroke Order
                            </div>
                            <span className="text-2xl transition-all duration-300 font-bold" style={{ transform: expandedSections.strokeOrder ? 'rotate(45deg)' : 'rotate(0deg)' }}>{expandedSections.strokeOrder ? '+' : '+'}</span>
                        </button>
                        <div 
                            className="grid transition-all duration-300 ease-out overflow-hidden"
                            style={{
                                gridTemplateRows: expandedSections.strokeOrder ? '1fr' : '0fr',
                                opacity: expandedSections.strokeOrder ? 1 : 0
                            }}
                        >
                            <div className="min-h-0">
                                <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 mt-3">
                                <div className="space-y-6">
                                    {/* HanziWriter for each character */}
                                    <div className={`grid ${word.simplified.length === 1 ? 'grid-cols-1 justify-items-center' : 'grid-cols-1 md:grid-cols-2'} gap-6`}>
                                        {word.simplified.split('').map((char, idx) => (
                                            <div key={idx} className="space-y-2">
                                                <StrokeOrderDisplay 
                                                    character={char} 
                                                    characterIndex={idx} 
                                                    radical={word.radical}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <div className="text-center text-xs text-slate-500 border-t border-slate-700 pt-3">
                                        💡 Tip: Click "Animate" to see stroke order, "Practice" to try writing it yourself!
                                    </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>


                    {/* AI Helper - Explanation */}
                    <section>
                        <button
                            onClick={() => {
                                toggleSection('aiHelper');
                                if (!expandedSections.aiHelper && !aiExplanation) {
                                    handleGetAIExplanation();
                                }
                            }}
                            className="w-full text-left text-lg font-bold text-cyan-400 mb-3 flex items-center justify-between gap-2 hover:text-cyan-300 transition-all duration-200 hover:translate-x-1 active:scale-95 hover:bg-cyan-500/5 rounded-lg p-2 -m-2"
                        >
                            <div className="flex items-center gap-2">
                                <span className="transition-transform duration-200 hover:scale-110">🤖</span> 
                                AI Study Helper
                                {!isPremium() && (
                                    <span className="ml-2 px-2 py-0.5 text-xs font-bold rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                                        ⭐ Premium
                                    </span>
                                )}
                            </div>
                            <span className="text-2xl transition-all duration-300 font-bold" style={{ transform: expandedSections.aiHelper ? 'rotate(45deg)' : 'rotate(0deg)' }}>{expandedSections.aiHelper ? '+' : '+'}</span>
                        </button>
                        <div 
                            className="grid transition-all duration-300 ease-out overflow-hidden"
                            style={{
                                gridTemplateRows: expandedSections.aiHelper ? '1fr' : '0fr',
                                opacity: expandedSections.aiHelper ? 1 : 0
                            }}
                        >
                            <div className="min-h-0">
                                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 mt-3">
                                {isLoadingAI ? (
                                    <div className="flex items-center justify-center py-8 text-cyan-400">
                                        <div className="animate-spin mr-3">🔄</div>
                                        <span>Generando explicación con IA...</span>
                                    </div>
                                ) : aiExplanation ? (
                                    <div className="space-y-3">
                                        <div 
                                            className="text-slate-200 whitespace-pre-line leading-relaxed prose prose-invert prose-sm max-w-none"
                                            dangerouslySetInnerHTML={{
                                                __html: aiExplanation
                                                    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-cyan-300 font-bold">$1</strong>')
                                                    .replace(/\n/g, '<br/>')
                                            }}
                                        />
                                        <button
                                            onClick={handleGetAIExplanation}
                                            className="w-full py-2 px-4 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-medium rounded-lg border border-cyan-500/30 transition-all"
                                        >
                                            🔄 Generar nueva explicación
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-center py-4 text-slate-400">
                                        Error al cargar la explicación
                                    </div>
                                )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4">
                        <button 
                            onClick={handleAddToLearning}
                            disabled={isLearned || isLoading}
                            className="flex-1 py-3 px-4 bg-green-500/10 hover:bg-green-500/20 text-green-400 font-bold rounded-xl border border-green-500/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
                        >
                            {isLoading ? '⏳ Adding...' : isLearned ? '✓ Learned' : '+ Add to Learning'}
                        </button>
                        <button 
                            onClick={handlePracticeNow}
                            className="flex-1 py-3 px-4 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-bold rounded-xl border border-blue-500/30 transition-all duration-200 hover:scale-105 active:scale-95"
                        >
                            📚 Practice Now
                        </button>
                    </div>

                    {/* Add to Collection Button */}
                    <div className="relative">
                        <button 
                            onClick={handleShowCollectionMenu}
                            className="w-full py-3 px-4 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 font-bold rounded-xl border border-purple-500/30 transition-all duration-200 hover:scale-105 active:scale-95"
                        >
                            🗂️ Añadir a Colección
                        </button>

                        {/* Collections Dropdown */}
                        {showCollectionMenu && (
                            <div className="absolute bottom-full left-0 right-0 mb-2 bg-slate-800 border border-slate-700 rounded-xl shadow-xl max-h-64 overflow-y-auto z-50">
                                {loadingCollections ? (
                                    <div className="p-4 text-center text-slate-400">
                                        Cargando colecciones...
                                    </div>
                                ) : collections.length === 0 ? (
                                    <div className="p-4 text-center text-slate-400">
                                        <p className="mb-2">No tienes colecciones</p>
                                        <p className="text-xs text-slate-500">
                                            Ve a la sección de Colecciones para crear una
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-2">
                                        {collections.map((collection) => (
                                            <button
                                                key={collection.id}
                                                onClick={() => handleAddToCollection(collection.id)}
                                                className="w-full text-left p-3 hover:bg-slate-700 rounded-lg transition-colors flex justify-between items-center"
                                            >
                                                <span className="text-slate-200 font-medium">
                                                    {collection.name}
                                                </span>
                                                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded">
                                                    {collection.word_count || 0}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default WordDetailModal;
