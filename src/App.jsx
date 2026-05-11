import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import VocabularyList from './components/VocabularyList';
import FlashcardGame from './components/FlashcardGame';
import FlashcardGamePackages from './components/FlashcardGamePackages';
import GrammarPoints from './components/GrammarPoints';
import Reading from './components/Reading';
import SentenceGenerator from './components/SentenceGenerator';
import Login from './components/Login';
import Register from './components/Register';
import AdminPanel from './components/AdminPanel';
import HanziFinder from './components/HanziFinder';
import PackageSelection from './components/PackageSelection';
import Pomodoro from './components/Pomodoro';
import Settings from './components/Settings';
import VocabCollections from './components/VocabCollections';

function AppContent() {
    const [currentTab, setCurrentTab] = useState('packages');
    const [showLogin, setShowLogin] = useState(true);
    const { isAuthenticated, loading } = useAuth();

    // Listen for custom tab switch events
    useEffect(() => {
        const handleSwitchTab = (e) => {
            setCurrentTab(e.detail);
        };
        
        window.addEventListener('switchTab', handleSwitchTab);
        
        return () => {
            window.removeEventListener('switchTab', handleSwitchTab);
        };
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400">Loading...</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return showLogin ? (
            <Login onSwitchToRegister={() => setShowLogin(false)} />
        ) : (
            <Register onSwitchToLogin={() => setShowLogin(true)} />
        );
    }

    return (
        <Layout currentTab={currentTab} setTab={setCurrentTab}>
            {currentTab === 'packages' && <PackageSelection />}
            {currentTab === 'vocab' && <VocabularyList />}
            {currentTab === 'flashcards' && <FlashcardGame />}
            {currentTab === 'study' && <FlashcardGamePackages />}
            {currentTab === 'finder' && <HanziFinder />}
            {currentTab === 'grammar' && <GrammarPoints />}
            {currentTab === 'reading' && <Reading />}
            {currentTab === 'sentences' && <SentenceGenerator />}
            {currentTab === 'collections' && <VocabCollections />}
            {currentTab === 'Pomodoro' && <Pomodoro />}
            {currentTab === 'settings' && <Settings />}
            {currentTab === 'admin' && <AdminPanel />}
        </Layout>
    );
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;
