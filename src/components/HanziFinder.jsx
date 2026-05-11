import React, { useEffect, useState, useRef } from 'react';
import hskData from '../data/hsk.json';
import WordDetailModal from './WordDetailModal';

const HanziFinder = () => {
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isRecognizing, setIsRecognizing] = useState(false);
    const [recognitionResults, setRecognitionResults] = useState([]);
    const [selectedWord, setSelectedWord] = useState(null);
    const [strokeColor, setStrokeColor] = useState('#60a5fa');
    const [strokeWidth, setStrokeWidth] = useState(4);
    const [strokes, setStrokes] = useState([]);
    const [modelReady, setModelReady] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Verificar que el backend esté listo
        checkBackendHealth();
    }, []);

    const checkBackendHealth = async () => {
        try {
            const response = await fetch('http://localhost:8000/api/recognize/health');
            const data = await response.json();
            if (data.status === 'ok') {
                setModelReady(true);
                console.log('✅ Modelo de reconocimiento listo:', data.num_classes, 'caracteres');
            }
        } catch (error) {
            console.error('❌ Backend no disponible:', error);
            setModelReady(false);
        }
    };

    const startDrawing = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.moveTo(x, y);
        setIsDrawing(true);

        // Start new stroke for recognition
        setStrokes(prev => [...prev, [[x, y]]]);
    };

    const draw = (e) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineTo(x, y);
        ctx.stroke();

        // Add point to current stroke
        setStrokes(prev => {
            const newStrokes = [...prev];
            newStrokes[newStrokes.length - 1].push([x, y]);
            return newStrokes;
        });
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    // Touch support for mobile
    const handleTouchStart = (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousedown', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        canvasRef.current.dispatchEvent(mouseEvent);
    };

    const handleTouchMove = (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        canvasRef.current.dispatchEvent(mouseEvent);
    };

    const handleTouchEnd = (e) => {
        e.preventDefault();
        const mouseEvent = new MouseEvent('mouseup', {});
        canvasRef.current.dispatchEvent(mouseEvent);
    };

    // Función para analizar características avanzadas del dibujo (estilo Pleco)
    const analyzeDrawing = () => {
        if (strokes.length === 0) return null;

        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let totalPoints = 0;

        // Analizar cada trazo
        const strokeFeatures = strokes.map(stroke => {
            const startX = stroke[0]?.x || 0;
            const startY = stroke[0]?.y || 0;
            const endX = stroke[stroke.length - 1]?.x || 0;
            const endY = stroke[stroke.length - 1]?.y || 0;

            const deltaX = endX - startX;
            const deltaY = endY - startY;
            const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

            // Determinar dirección del trazo
            let direction = 'unknown';
            if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
                direction = 'dot';
            } else if (Math.abs(deltaY) > Math.abs(deltaX) * 2) {
                direction = deltaY > 0 ? 'down' : 'up';
            } else if (Math.abs(deltaX) > Math.abs(deltaY) * 2) {
                direction = deltaX > 0 ? 'right' : 'left';
            } else if (deltaX > 0 && deltaY > 0) {
                direction = 'down-right';
            } else if (deltaX < 0 && deltaY > 0) {
                direction = 'down-left';
            } else if (deltaX > 0 && deltaY < 0) {
                direction = 'up-right';
            } else {
                direction = 'up-left';
            }

            stroke.forEach(point => {
                minX = Math.min(minX, point.x);
                maxX = Math.max(maxX, point.x);
                minY = Math.min(minY, point.y);
                maxY = Math.max(maxY, point.y);
                totalPoints++;
            });

            return { direction, length, startX, startY, endX, endY };
        });

        const width = maxX - minX;
        const height = maxY - minY;
        const aspectRatio = width / height;
        const numStrokes = strokes.length;
        const complexity = totalPoints / numStrokes;

        // Calcular patrón de direcciones
        const directions = strokeFeatures.map(f => f.direction);

        return {
            numStrokes,
            aspectRatio,
            complexity,
            totalPoints,
            directions,
            strokeFeatures
        };
    };

    // Base de datos de patrones comunes (estilo Pleco)
    const characterPatterns = {
        // 1 trazo
        '一': { strokes: 1, pattern: ['right'], chars: ['一'] },

        // 2 trazos
        '二': { strokes: 2, pattern: ['right', 'right'], chars: ['二'] },
        '人': { strokes: 2, pattern: ['down-left', 'down-right'], chars: ['人', '入'] },
        '八': { strokes: 2, pattern: ['down-left', 'down-right'], chars: ['八'] },
        '十': { strokes: 2, pattern: ['right', 'down'], chars: ['十'] },

        // 3 trazos
        '三': { strokes: 3, pattern: ['right', 'right', 'right'], chars: ['三'] },
        '口': { strokes: 3, pattern: ['down', 'right', 'down'], chars: ['口'] },
        '大': { strokes: 3, pattern: ['right', 'down-left', 'down-right'], chars: ['大'] },
        '小': { strokes: 3, pattern: ['down', 'dot', 'dot'], chars: ['小'] },
        '山': { strokes: 3, pattern: ['down', 'down', 'down'], chars: ['山'] },
        '土': { strokes: 3, pattern: ['right', 'down', 'right'], chars: ['土'] },
        '子': { strokes: 3, pattern: ['right', 'down', 'right'], chars: ['子'] },
        '女': { strokes: 3, pattern: ['down-left', 'down', 'right'], chars: ['女'] },

        // 4 trazos
        '日': { strokes: 4, pattern: ['down', 'right', 'down', 'right'], chars: ['日'] },
        '月': { strokes: 4, pattern: ['down', 'right', 'right', 'down'], chars: ['月'] },
        '木': { strokes: 4, pattern: ['right', 'down', 'down-left', 'down-right'], chars: ['木'] },
        '水': { strokes: 4, pattern: ['down', 'down-right', 'down', 'down-right'], chars: ['水'] },
        '火': { strokes: 4, pattern: ['dot', 'down-left', 'down', 'dot'], chars: ['火'] },
        '心': { strokes: 4, pattern: ['dot', 'dot', 'down', 'down'], chars: ['心'] },
        '手': { strokes: 4, pattern: ['right', 'down', 'right', 'down'], chars: ['手'] },
        '文': { strokes: 4, pattern: ['dot', 'right', 'down-left', 'down-right'], chars: ['文'] },

        // 5-6 trazos comunes
        '生': { strokes: 5, pattern: ['right', 'down', 'right', 'down', 'right'], chars: ['生'] },
        '电': { strokes: 5, pattern: ['down', 'right', 'down', 'down', 'down'], chars: ['电'] },
        '白': { strokes: 5, pattern: ['down-left', 'right', 'down', 'right', 'down'], chars: ['白'] },
        '目': { strokes: 5, pattern: ['down', 'right', 'down', 'right', 'down'], chars: ['目'] },
        '田': { strokes: 5, pattern: ['down', 'right', 'down', 'right', 'down'], chars: ['田'] },
        '年': { strokes: 6, pattern: ['down', 'right', 'right', 'down', 'right', 'down'], chars: ['年'] },
        '字': { strokes: 6, pattern: ['dot', 'down', 'down', 'right', 'down', 'right'], chars: ['字'] },
        '好': { strokes: 6, pattern: ['down-left', 'down', 'right', 'down-left', 'down', 'right'], chars: ['好'] },
    };

    // Búsqueda por patrón de trazos (como Pleco)
    const findByPattern = (features) => {
        const { numStrokes, directions } = features;

        // Buscar coincidencias exactas por número de trazos
        let matches = [];

        Object.entries(characterPatterns).forEach(([key, pattern]) => {
            if (pattern.strokes === numStrokes) {
                // Calcular similitud de patrón
                let similarity = 0;
                for (let i = 0; i < Math.min(directions.length, pattern.pattern.length); i++) {
                    if (directions[i] === pattern.pattern[i]) {
                        similarity += 1;
                    } else if (
                        // Direcciones similares también cuentan
                        (directions[i] === 'down' && pattern.pattern[i] === 'down-right') ||
                        (directions[i] === 'right' && pattern.pattern[i] === 'down-right') ||
                        (directions[i] === 'down-left' && pattern.pattern[i] === 'down') ||
                        (directions[i] === 'dot' && pattern.pattern[i] === 'down')
                    ) {
                        similarity += 0.5;
                    }
                }

                const confidence = (similarity / pattern.pattern.length) * 0.9;

                pattern.chars.forEach(char => {
                    matches.push({
                        character: char,
                        confidence: confidence + (Math.random() * 0.1),
                        pattern: pattern.pattern.join(', ')
                    });
                });
            }
        });

        // Si no hay coincidencias exactas, buscar por rango de trazos
        if (matches.length === 0) {
            Object.entries(characterPatterns).forEach(([key, pattern]) => {
                if (Math.abs(pattern.strokes - numStrokes) <= 1) {
                    pattern.chars.forEach(char => {
                        matches.push({
                            character: char,
                            confidence: 0.3 + (Math.random() * 0.2),
                            pattern: pattern.pattern.join(', ')
                        });
                    });
                }
            });
        }

        // Añadir caracteres HSK comunes del mismo número de trazos
        const hskByStrokes = hskCharacters.filter(char => {
            const pattern = Object.values(characterPatterns).find(p => p.chars.includes(char));
            return pattern && Math.abs(pattern.strokes - numStrokes) <= 1;
        });

        hskByStrokes.slice(0, 3).forEach(char => {
            if (!matches.find(m => m.character === char)) {
                matches.push({
                    character: char,
                    confidence: 0.2 + (Math.random() * 0.2),
                    pattern: 'Coincidencia HSK'
                });
            }
        });

        // Ordenar por confianza y tomar top 5
        return matches
            .sort((a, b) => b.confidence - a.confidence)
            .slice(0, 5)
            .map(match => {
                const hskWord = hskData.find(item => item.simplified === match.character);
                return {
                    ...match,
                    wordData: hskWord || null
                };
            });
    };

    const handleRecognize = async () => {
        if (strokes.length === 0) {
            alert('❌ Dibuja un carácter primero');
            return;
        }

        if (!modelReady) {
            alert('⏳ El modelo aún no está listo. Verifica que el backend esté corriendo.');
            return;
        }

        setIsRecognizing(true);
        setRecognitionResults([]);

        try {
            // Transform strokes to backend format: [[{x, y}, ...], ...]
            const formattedStrokes = strokes.map(stroke =>
                stroke.map(point => ({ x: point[0], y: point[1] }))
            );

            // Call stroke-based endpoint
            const response = await fetch('http://localhost:8000/api/recognize/chinese', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    strokes: formattedStrokes,
                    top_k: 5
                })
            });

            if (!response.ok) {
                throw new Error(`Error del servidor: ${response.status}`);
            }

            const data = await response.json();

            console.log('🎯 Resultados del reconocimiento:', data);

            // La respuesta es un array directamente, no data.results
            const results = Array.isArray(data) ? data : (data.results || []);

            // Buscar palabras HSK para cada carácter reconocido
            const resultsWithHSK = results.map(result => {
                const hskWord = hskData.find(item => item.simplified === result.character);
                return {
                    ...result,
                    wordData: hskWord || null
                };
            });

            setRecognitionResults(resultsWithHSK);
            setIsRecognizing(false);

        } catch (error) {
            setIsRecognizing(false);
            console.error('Error en reconocimiento:', error);
            alert('❌ Error al reconocer: ' + error.message + '\n\n¿Está el backend corriendo en localhost:8000?');
        }
    };

    const handleClear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setRecognitionResults([]);
        setStrokes([]);
    };

    const handleWordClick = (wordData) => {
        if (wordData) {
            setSelectedWord(wordData);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
                        ✍️ Hanzi Finder
                    </h1>
                    <p className="text-slate-400">
                        Dibuja caracteres chinos y usa IA para reconocerlos
                        {!modelReady && <span className="text-orange-400 ml-2 animate-pulse">⏳ Conectando con backend...</span>}
                        {modelReady && <span className="text-green-400 ml-2">✅ IA lista (10 caracteres: 乘乱济渐蜜要许谓近黑)</span>}
                    </p>
                </div>
            </div>

            {/* Drawing Area */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Canvas */}
                    <div className="flex-1 flex flex-col items-center">
                        <div className="relative">
                            <canvas
                                ref={canvasRef}
                                width={600}
                                height={600}
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                onTouchStart={handleTouchStart}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                                className="w-full h-auto bg-white rounded-xl cursor-crosshair shadow-2xl mx-auto"
                                style={{
                                    maxWidth: '600px',
                                    aspectRatio: '1/1',
                                    touchAction: 'none'
                                }}
                            />
                            {/* Grid overlay */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    backgroundImage: `
                                        linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px),
                                        linear-gradient(to bottom, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
                                    `,
                                    backgroundSize: '60px 60px'
                                }}
                            />
                        </div>

                        {/* Canvas Controls */}
                        <div className="mt-4 flex flex-wrap gap-3 justify-center">
                            <button
                                onClick={handleRecognize}
                                disabled={isRecognizing || !modelReady}
                                className="px-6 py-3 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-xl transition-all border border-cyan-500/20 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isRecognizing ? '🔄 Reconociendo...' : '🤖 Reconocer con IA'}
                            </button>

                            <button
                                onClick={handleClear}
                                className="px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all border border-red-500/20 font-medium"
                            >
                                🗑️ Borrar Todo
                            </button>

                            <button
                                onClick={() => {
                                    const canvas = canvasRef.current;
                                    const dataUrl = canvas.toDataURL('image/png');
                                    const link = document.createElement('a');
                                    link.download = 'hanzi-drawing.png';
                                    link.href = dataUrl;
                                    link.click();
                                }}
                                className="px-6 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 rounded-xl transition-all font-medium"
                            >
                                💾 Guardar
                            </button>
                        </div>
                    </div>

                    {/* Recognition Results */}
                    {recognitionResults.length > 0 && (
                        <div className="bg-slate-900/50 rounded-xl p-6 border border-cyan-500/30 mt-6">
                            <h3 className="text-xl font-bold text-cyan-400 mb-4 flex items-center gap-2">
                                🎯 Resultados del Reconocimiento
                            </h3>
                            <div className="space-y-3">
                                {recognitionResults.map((result, idx) => (
                                    <div
                                        key={idx}
                                        onClick={() => result.wordData && setSelectedWord(result.wordData)}
                                        className={`p-4 rounded-lg border transition-all ${result.wordData
                                                ? 'bg-slate-800/50 border-slate-600/50 hover:bg-slate-700/50 hover:border-cyan-500/50 cursor-pointer'
                                                : 'bg-slate-800/30 border-slate-700/30 opacity-60'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <span className="text-5xl">{result.character}</span>
                                                <div>
                                                    <div className="font-bold text-slate-200">
                                                        {result.wordData?.pinyin || '---'}
                                                    </div>
                                                    <div className="text-sm text-slate-400">
                                                        {result.wordData?.translation || 'Carácter desconocido'}
                                                    </div>
                                                    {result.wordData && (
                                                        <div className="text-xs text-cyan-400 mt-1">
                                                            HSK {result.wordData.level} · Click para detalles
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-bold text-cyan-400">
                                                    {(result.confidence * 100).toFixed(1)}%
                                                </div>
                                                <div className="text-xs text-slate-400">Confianza</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <p className="text-xs text-slate-500 text-center mt-4">
                                💡 Reconocimiento con modelo PyTorch (10 caracteres: 乘乱济渐蜜要许谓近黑). Funciona mejor con el orden correcto de trazos.
                            </p>
                        </div>
                    )}

                    {/* Toolbar */}
                    <div className="lg:w-64 space-y-6">
                        {/* Stroke Color */}
                        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
                            <label className="block text-sm font-bold text-slate-300 mb-3">
                                🎨 Color del Trazo
                            </label>
                            <div className="grid grid-cols-4 gap-2">
                                {[
                                    { color: '#60a5fa', name: 'Cyan' },
                                    { color: '#000000', name: 'Negro' },
                                    { color: '#ef4444', name: 'Rojo' },
                                    { color: '#10b981', name: 'Verde' },
                                    { color: '#f59e0b', name: 'Naranja' },
                                    { color: '#8b5cf6', name: 'Morado' },
                                    { color: '#ec4899', name: 'Rosa' },
                                    { color: '#6366f1', name: 'Índigo' },
                                ].map((c) => (
                                    <button
                                        key={c.color}
                                        onClick={() => setStrokeColor(c.color)}
                                        className={`w-12 h-12 rounded-lg transition-all ${strokeColor === c.color
                                                ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-900 scale-110'
                                                : 'hover:scale-105'
                                            }`}
                                        style={{ backgroundColor: c.color }}
                                        title={c.name}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Stroke Width */}
                        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
                            <label className="block text-sm font-bold text-slate-300 mb-3">
                                📏 Grosor del Trazo
                            </label>
                            <input
                                type="range"
                                min="1"
                                max="20"
                                value={strokeWidth}
                                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                                className="w-full accent-cyan-500"
                            />
                            <div className="flex justify-between text-xs text-slate-400 mt-2">
                                <span>Fino</span>
                                <span className="font-bold text-cyan-400">{strokeWidth}px</span>
                                <span>Grueso</span>
                            </div>
                        </div>

                        {/* Tips */}
                        <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-xl p-4">
                            <h3 className="text-sm font-bold text-cyan-400 mb-2 flex items-center gap-2">
                                💡 Consejos
                            </h3>
                            <ul className="text-xs text-slate-300 space-y-2">
                                <li className="flex items-start gap-2">
                                    <span className="text-cyan-400">•</span>
                                    <span>Dibuja el carácter completo</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-cyan-400">•</span>
                                    <span>Intenta dibujar en el orden correcto de trazos</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-cyan-400">•</span>
                                    <span>Mantén los trazos fluidos</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-cyan-400">•</span>
                                    <span>El orden de los trazos es importante</span>
                                </li>
                            </ul>
                        </div>

                        {/* Quick Examples */}
                        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
                            <h3 className="text-sm font-bold text-slate-300 mb-3">
                                🎯 Caracteres Simples
                            </h3>
                            <div className="grid grid-cols-3 gap-2 text-center">
                                {['一', '二', '三', '人', '大', '天', '日', '月', '水'].map((char) => (
                                    <div
                                        key={char}
                                        className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/30 text-3xl font-serif hover:bg-slate-700/50 transition-colors cursor-help"
                                        title={`Practica: ${char}`}
                                    >
                                        {char}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recognition Results */}
            {recognitionResults.length > 0 && (
                <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                        <span>🎯</span>
                        Resultados del Reconocimiento
                    </h2>
                    <p className="text-slate-400 mb-4">
                        Los 10 caracteres más similares a tu dibujo:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {recognitionResults.map((result, idx) => {
                            const hasHskData = result.wordData !== null;
                            const form = result.wordData?.forms?.[0];

                            return (
                                <div
                                    key={idx}
                                    onClick={() => hasHskData && handleWordClick(result.wordData)}
                                    className={`group bg-slate-900/50 border rounded-xl p-4 transition-all duration-300 ${hasHskData
                                        ? 'border-cyan-500/30 hover:border-cyan-500/50 hover:bg-slate-800/80 cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/10'
                                        : 'border-slate-700/30 opacity-70'
                                        }`}
                                >
                                    <div className="text-center space-y-2">
                                        <div className="text-5xl font-bold text-white group-hover:scale-110 transition-transform duration-300">
                                            {result.character}
                                        </div>
                                        {hasHskData ? (
                                            <>
                                                <div className="text-sm font-medium text-cyan-400 font-mono">
                                                    {form?.transcriptions?.pinyin?.toLowerCase() || ''}
                                                </div>
                                                <div className="text-xs text-slate-400 line-clamp-2">
                                                    {form?.meanings?.[0] || ''}
                                                </div>
                                                <div className="pt-1">
                                                    <span className="text-xs font-bold px-2 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                                        {result.wordData.level?.find(l => l.startsWith('old-'))?.replace('old-', 'HSK ') || 'HSK'}
                                                    </span>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="text-xs text-slate-500">
                                                    No encontrado
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    en vocabulario HSK
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-4 text-center text-sm text-slate-500">
                        💡 Haz clic en un carácter para ver más detalles
                    </div>
                </div>
            )}

            {/* Info Section */}
            <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4">
                    <div className="text-2xl mb-2">🖌️</div>
                    <h3 className="font-bold text-slate-200 mb-1">Reconocimiento IA</h3>
                    <p className="text-sm text-slate-400">
                        Usa Google IME para reconocer caracteres chinos dibujados a mano
                    </p>
                </div>
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4">
                    <div className="text-2xl mb-2">📚</div>
                    <h3 className="font-bold text-slate-200 mb-1">Vocabulario HSK</h3>
                    <p className="text-sm text-slate-400">
                        Los resultados se vinculan automáticamente con el vocabulario HSK
                    </p>
                </div>
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4">
                    <div className="text-2xl mb-2">🌐</div>
                    <h3 className="font-bold text-slate-200 mb-1">Conexión Requerida</h3>
                    <p className="text-sm text-slate-400">
                        Necesitas conexión a internet para usar el reconocimiento
                    </p>
                </div>
            </div>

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

export default HanziFinder;
