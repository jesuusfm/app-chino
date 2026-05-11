import React from 'react';
import PomodoroFloating from './PomodoroFloating';
import { useAuth } from '../contexts/AuthContext';

const Layout = ({ children, currentTab, setTab, pomodoroVisible, onTogglePomodoro }) => {
    const { user, logout, isPremium } = useAuth();
    
    const baseTabs = [
        { id: 'packages', label: 'Mis Paquetes', icon: '📦' },
        { id: 'flashcards', label: 'Flashcards', icon: '🎴' },
        { id: 'study', label: 'Sesión de estudio', icon: '🧠' },
        { id: 'vocab', label: 'Vocabulary', icon: '📚' },
        { id: 'collections', label: 'Colecciones', icon: '🗂️' },
        { id: 'finder', label: 'Finder', icon: '✍️' },
        { id: 'grammar', label: 'Grammar', icon: '📖' },
        { id: 'reading', label: 'Reading', icon: '📰' },
        { id: 'sentences', label: 'Sentences', icon: '💬' },
        { id: 'settings', label: 'Configuración', icon: '⚙️' },
    ];
    
    // Add admin tab if user is admin
    const tabs = user?.role === 'admin'
        ? [...baseTabs, { id: 'admin', label: 'Admin', icon: '👑' }]
        : baseTabs;

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-cyan-500 selection:text-white">
            <div className="flex flex-col md:flex-row min-h-screen">
                {/* Sidebar / Navigation */}
                <nav className="w-full md:w-64 bg-slate-800/50 backdrop-blur-xl border-b md:border-b-0 md:border-r border-slate-700/50 p-6 flex flex-col sticky top-0 z-50">
                    <div className="mb-8 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-xl font-bold shadow-lg shadow-cyan-500/20">
                            中
                        </div>
                        <h1 className="text-2xl font-bold bg-linear-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                            Hanyu
                        </h1>
                    </div>

                    <div className="flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setTab(tab.id)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 whitespace-nowrap ${currentTab === tab.id
                                        ? 'bg-cyan-500/10 text-cyan-400 shadow-sm border border-cyan-500/20'
                                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                                    }`}
                            >
                                <span className="text-xl">{tab.icon}</span>
                                <span className="font-medium">{tab.label}</span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-6">
                        <button
                            onClick={onTogglePomodoro}
                            className="w-full px-3 py-2 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-all border border-cyan-500/20 flex items-center gap-2 justify-center"
                        >
                            ⏲️ {pomodoroVisible ? 'Cerrar Pomodoro' : 'Abrir Pomodoro'}
                        </button>
                    </div>

                    {/* User info - moved after navigation */}
                    <div className="mt-6 hidden md:block">
                        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                            <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-2">Account</p>
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-sm truncate">{user?.username}</span>
                                {user?.role === 'admin' ? (
                                    <span className="px-2 py-1 rounded-md bg-purple-500/10 text-purple-400 text-xs font-bold border border-purple-500/20">
                                        👑 Admin
                                    </span>
                                ) : isPremium() ? (
                                    <span className="px-2 py-1 rounded-md bg-yellow-500/10 text-yellow-400 text-xs font-bold border border-yellow-500/20">
                                        ⭐ Premium
                                    </span>
                                ) : (
                                    <span className="px-2 py-1 rounded-md bg-slate-500/10 text-slate-400 text-xs font-bold border border-slate-500/20">
                                        Free
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={logout}
                                className="w-full mt-2 px-3 py-2 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-all border border-red-500/20"
                            >
                                🚪 Logout
                            </button>
                        </div>
                    </div>

                    <div className="mt-auto pt-6 hidden md:block">
                        {/* HSK Level */}
                        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                            <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-2">Current Level</p>
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-lg">HSK 2</span>
                                <span className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20">Active</span>
                            </div>
                        </div>
                    </div>
                </nav>

                {/* Main Content */}
                <main className="flex-1 p-6 md:p-10 overflow-y-auto">
                    <div className="max-w-5xl mx-auto animate-fade-in">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

    // Render PomodoroFloating en toda la app
    export default function LayoutWithPomodoro(props) {
        const [pomodoroVisible, setPomodoroVisible] = React.useState(false);
        return (
            <>
                <Layout
                    {...props}
                    pomodoroVisible={pomodoroVisible}
                    onTogglePomodoro={() => setPomodoroVisible(v => !v)}
                />
                {pomodoroVisible && <PomodoroFloating />}
            </>
        );
    }
