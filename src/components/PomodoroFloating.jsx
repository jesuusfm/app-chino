import React, { useState, useRef } from 'react';

const POMODORO_MINUTES = 25;
const BREAK_MINUTES = 5;

const PomodoroFloating = () => {
    const [visible, setVisible] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [pomodoroDuration, setPomodoroDuration] = useState(POMODORO_MINUTES);
  const [breakDuration, setBreakDuration] = useState(BREAK_MINUTES);
  const [editMode, setEditMode] = useState(false);
  const [minutes, setMinutes] = useState(POMODORO_MINUTES);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const timerRef = useRef(null);
  const dragRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  React.useEffect(() => {
    if (!isRunning) return;
    timerRef.current = setInterval(() => {
      setSeconds((sec) => {
        if (sec === 0) {
          if (minutes === 0) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            setIsBreak((prev) => !prev);
            setMinutes(isBreak ? pomodoroDuration : breakDuration);
            setSeconds(0);
            return 0;
          }
          setMinutes((min) => min - 1);
          return 59;
        }
        return sec - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, minutes, isBreak, pomodoroDuration, breakDuration]);

  const start = () => setIsRunning(true);
  const stop = () => {
    setIsRunning(false);
    clearInterval(timerRef.current);
  };
  const reset = () => {
    setIsRunning(false);
    setIsBreak(false);
    setMinutes(pomodoroDuration);
    setSeconds(0);
    clearInterval(timerRef.current);
  };

  // Drag logic
  const onMouseDown = (e) => {
    setDragging(true);
    setOffset({ x: e.clientX - position.x, y: e.clientY - position.y });
  };
  const onMouseUp = () => setDragging(false);
  const onMouseMove = (e) => {
    if (dragging) {
      setPosition({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };
  React.useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    } else {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [dragging]);

  return (
    <>
      {visible && (
        <div
          ref={dragRef}
          onMouseDown={onMouseDown}
          style={{
            position: 'fixed',
            left: position.x,
            top: position.y,
            zIndex: 9999,
            background: minimized ? 'rgba(30,41,59,0.85)' : 'rgba(30,41,59,0.95)',
            borderRadius: '1rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            padding: minimized ? '0.5rem 1rem' : '1.5rem',
            minWidth: minimized ? '120px' : '260px',
            cursor: 'move',
            userSelect: 'none',
            color: '#e0e7ef',
            border: '1px solid #334155',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: minimized ? 0 : '0.5rem' }}>
            <span style={{ fontWeight: 'bold', fontSize: '1.1rem', color: isBreak ? '#38bdf8' : '#f87171' }}>
              {isBreak ? 'Break' : 'Pomodoro'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <button
                onClick={e => { e.stopPropagation(); setMinimized(m => !m); }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#38bdf8',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  marginLeft: '0.5rem',
                  padding: 0,
                  lineHeight: 1,
                }}
                title={minimized ? 'Restaurar' : 'Minimizar'}
              >
                {minimized ? '🔼' : '🔽'}
              </button>
              <button
                onClick={e => { e.stopPropagation(); setVisible(false); }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#f87171',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  marginLeft: '0.2rem',
                  padding: 0,
                  lineHeight: 1,
                }}
                title="Cerrar Pomodoro"
              >
                ✖️
              </button>
            </div>
          </div>
          {/* Edit mode icon and fields */}
          {!minimized && editMode && (
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', color: '#e0e7ef' }}>
                Pomodoro:
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={pomodoroDuration}
                  onChange={e => {
                    const val = Math.max(1, Math.min(120, Number(e.target.value)));
                    setPomodoroDuration(val);
                    if (!isBreak) setMinutes(val);
                  }}
                  style={{ marginLeft: 6, width: 50, borderRadius: 6, border: '1px solid #38bdf8', background: 'rgba(56,189,248,0.1)', color: '#38bdf8', padding: '2px 6px', fontWeight: 'bold' }}
                /> min
              </label>
              <label style={{ fontSize: '0.9rem', color: '#e0e7ef' }}>
                Break:
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={breakDuration}
                  onChange={e => {
                    const val = Math.max(1, Math.min(60, Number(e.target.value)));
                    setBreakDuration(val);
                    if (isBreak) setMinutes(val);
                  }}
                  style={{ marginLeft: 6, width: 40, borderRadius: 6, border: '1px solid #38bdf8', background: 'rgba(56,189,248,0.1)', color: '#38bdf8', padding: '2px 6px', fontWeight: 'bold' }}
                /> min
              </label>
            </div>
          )}
          {!minimized && (
            <>
              <div style={{ fontSize: '2.2rem', fontFamily: 'monospace', marginBottom: '1rem', color: '#38bdf8' }}>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {!isRunning && <button onClick={start} style={btnStyle}>Start</button>}
                {isRunning && <button onClick={stop} style={btnStyle}>Stop</button>}
                <button onClick={reset} style={btnStyle}>Reset</button>
                <button
                  onClick={e => { e.stopPropagation(); setEditMode(m => !m); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#38bdf8',
                    fontSize: '1.3rem',
                    cursor: 'pointer',
                    marginLeft: '0.2rem',
                    padding: 0,
                    lineHeight: 1,
                  }}
                  title={editMode ? 'Cerrar edición' : 'Editar duración'}
                >
                  ✏️
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

const btnStyle = {
  background: 'rgba(56,189,248,0.2)',
  color: '#38bdf8',
  border: 'none',
  borderRadius: '0.5rem',
  padding: '0.5rem 1rem',
  fontWeight: 'bold',
  cursor: 'pointer',
};

export default PomodoroFloating;
