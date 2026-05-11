import React, { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';

const StrokeOrderDisplay = ({ character, characterIndex = 0, radical = null }) => {
    const writerRef = useRef(null);
    const [writer, setWriter] = useState(null);
    const [isAnimating, setIsAnimating] = useState(false);
    const [showGrid, setShowGrid] = useState(true);
    const [radicals, setRadicals] = useState([]);
    const animationRef = useRef(null);

    useEffect(() => {
        if (!writerRef.current || !character) return;

        // Clear previous writer
        writerRef.current.innerHTML = '';

        // Set radical if provided
        if (radical) {
            setRadicals([radical]);
        }

        // Create new HanziWriter instance
        const newWriter = HanziWriter.create(writerRef.current, character, {
            width: 200,
            height: 200,
            padding: 5,
            strokeColor: '#06b6d4', // cyan-500
            radicalColor: '#22d3ee', // cyan-400
            outlineColor: '#334155', // slate-700
            showOutline: true,
            showCharacter: false,
            delayBetweenStrokes: 300,
            strokeAnimationSpeed: 1,
            delayBetweenLoops: 2000,
            // Grid settings
            showHintAfterMisses: 1,
            highlightOnComplete: true,
            drawingWidth: 20,
            drawingColor: '#06b6d4'
        });

        setWriter(newWriter);

        // Update grid visibility
        updateGridVisibility(newWriter, showGrid);

        return () => {
            if (newWriter) {
                newWriter.hideCharacter();
            }
        };
    }, [character, showGrid, radical]);

    const updateGridVisibility = (writerInstance, show) => {
        if (!writerInstance || !writerRef.current) return;
        
        // Get the SVG element
        const svg = writerRef.current.querySelector('svg');
        if (!svg) return;

        // Remove existing grid if any
        const existingGrid = svg.querySelector('#guideGrid');
        if (existingGrid) {
            existingGrid.remove();
        }

        if (!show) return;

        // Create grid lines
        const gridGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        gridGroup.id = 'guideGrid';
        
        // Grid color - more visible
        const gridColor = '#334155'; // slate-700
        const strokeWidth = 0.5;
        
        // Vertical center line
        const vLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        vLine.setAttribute('x1', '100');
        vLine.setAttribute('y1', '5');
        vLine.setAttribute('x2', '100');
        vLine.setAttribute('y2', '195');
        vLine.setAttribute('stroke', gridColor);
        vLine.setAttribute('stroke-width', strokeWidth);
        vLine.setAttribute('stroke-dasharray', '2,2');
        gridGroup.appendChild(vLine);
        
        // Horizontal center line
        const hLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        hLine.setAttribute('x1', '5');
        hLine.setAttribute('y1', '100');
        hLine.setAttribute('x2', '195');
        hLine.setAttribute('y2', '100');
        hLine.setAttribute('stroke', gridColor);
        hLine.setAttribute('stroke-width', strokeWidth);
        hLine.setAttribute('stroke-dasharray', '2,2');
        gridGroup.appendChild(hLine);
        
        // Insert grid before character strokes
        svg.insertBefore(gridGroup, svg.firstChild);
    };

    const handleAnimate = () => {
        if (writer && !isAnimating) {
            setIsAnimating(true);
            writer.animateCharacter({
                onComplete: () => {
                    setIsAnimating(false);
                    animationRef.current = null;
                }
            });
            animationRef.current = 'animating';
        }
    };

    const handlePauseAnimation = () => {
        if (writer && isAnimating) {
            writer.cancelAnimation();
            setIsAnimating(false);
            animationRef.current = null;
        }
    };

    const handleQuiz = () => {
        if (writer) {
            writer.quiz({
                onMistake: (strokeData) => {
                    console.log('Stroke mistake!', strokeData);
                },
                onCorrectStroke: (strokeData) => {
                    console.log('Correct stroke!', strokeData);
                },
                onComplete: (summaryData) => {
                    console.log('Quiz complete!', summaryData);
                    alert(`Quiz complete! Total mistakes: ${summaryData.totalMistakes}`);
                }
            });
        }
    };

    const handleShowCharacter = () => {
        if (writer) {
            writer.showCharacter();
        }
    };

    const handleHideCharacter = () => {
        if (writer) {
            writer.hideCharacter();
        }
    };

    return (
        <div className="space-y-4">
            {/* Character Title with Grid Toggle */}
            <div className="flex items-center justify-center gap-2 text-sm text-slate-400 font-medium">
                <span>Character {characterIndex + 1}:</span>
                <span className="text-white text-lg">{character}</span>
                <button
                    onClick={() => setShowGrid(!showGrid)}
                    className={`px-2 py-1 rounded-lg border text-xs font-medium transition-all hover:scale-110 active:scale-95 ${
                        showGrid 
                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' 
                            : 'bg-slate-700/30 border-slate-600 text-slate-400 hover:bg-slate-700/50'
                    }`}
                    title={showGrid ? 'Hide grid' : 'Show grid'}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                    </svg>
                </button>
            </div>

            {/* Canvas */}
            <div className="flex justify-center">
                <div 
                    ref={writerRef} 
                    className="bg-slate-900 rounded-xl border-2 border-slate-700"
                />
            </div>

            {/* Radical info */}
            {radicals && radicals.length > 0 && (
                <div className="text-center text-sm py-2 border-t border-slate-700">
                    <span className="text-slate-400">Radical: </span>
                    <span className="text-cyan-400 font-bold text-lg">
                        {radicals.join(', ')}
                    </span>
                </div>
            )}

            {/* Controls */}
            <div className="grid grid-cols-2 gap-2">
                {!isAnimating ? (
                    <button
                        onClick={handleAnimate}
                        className="py-2 px-4 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-bold rounded-lg border border-cyan-500/30 transition-all text-sm"
                    >
                        ▶️ Animate
                    </button>
                ) : (
                    <button
                        onClick={handlePauseAnimation}
                        className="py-2 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold rounded-lg border border-red-500/30 transition-all text-sm"
                    >
                        ⏸️ Stop
                    </button>
                )}
                <button
                    onClick={handleQuiz}
                    className="py-2 px-4 bg-green-500/10 hover:bg-green-500/20 text-green-400 font-bold rounded-lg border border-green-500/30 transition-all text-sm"
                >
                    ✍️ Practice
                </button>
                <button
                    onClick={handleShowCharacter}
                    className="py-2 px-4 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-bold rounded-lg border border-blue-500/30 transition-all text-sm"
                >
                    👁️ Show
                </button>
                <button
                    onClick={handleHideCharacter}
                    className="py-2 px-4 bg-slate-700/50 hover:bg-slate-700 text-slate-300 font-bold rounded-lg border border-slate-600 transition-all text-sm"
                >
                    🚫 Hide
                </button>
            </div>
        </div>
    );
};

export default StrokeOrderDisplay;
