import { useState, useEffect } from 'react';
import { learningAPI } from '../services/api';

export default function Settings() {
    const [dailyLimit, setDailyLimit] = useState(5);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const settings = await learningAPI.getSettings();
            setDailyLimit(settings.daily_new_words_limit);
        } catch (error) {
            console.error('Error loading settings:', error);
            setMessage('Error al cargar configuración');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setMessage('');
            await learningAPI.updateSettings({
                daily_new_words_limit: dailyLimit
            });
            setMessage('Configuración guardada correctamente');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error saving settings:', error);
            setMessage('Error al guardar configuración');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-xl">Cargando...</div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-2xl">
            <h1 className="text-3xl font-bold mb-8 text-slate-100">Configuración</h1>

            <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg shadow-md p-6 border border-slate-700/50">
                <div className="mb-6">
                    <label className="block text-lg font-semibold mb-4 text-slate-200">
                        Palabras nuevas por día
                    </label>
                    
                    <div className="flex items-center gap-4">
                        <input
                            type="number"
                            min="1"
                            max="100"
                            value={dailyLimit}
                            onChange={(e) => {
                                const value = parseInt(e.target.value) || 1;
                                setDailyLimit(Math.min(100, Math.max(1, value)));
                            }}
                            className="w-24 px-4 py-2 text-2xl font-bold text-center bg-slate-900 border-2 border-blue-500 rounded-lg text-blue-400 focus:outline-none focus:border-blue-400"
                        />
                        <span className="text-slate-300">palabras</span>
                    </div>

                    <p className="text-sm text-slate-400 mt-2">
                        Establece cuántas palabras nuevas quieres aprender cada día (1-100)
                    </p>
                </div>

                <div className="flex items-center justify-between">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                        {saving ? 'Guardando...' : 'Guardar cambios'}
                    </button>

                    {message && (
                        <div className={`px-4 py-2 rounded ${
                            message.includes('Error') 
                                ? 'bg-red-100 text-red-700' 
                                : 'bg-green-100 text-green-700'
                        }`}>
                            {message}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-8 bg-blue-900/20 backdrop-blur-sm rounded-lg p-6 border border-blue-500/30">
                <h2 className="text-xl font-semibold mb-3 text-slate-100">Sobre el límite diario</h2>
                <ul className="space-y-2 text-slate-300">
                    <li>• Las palabras se añaden automáticamente a tu repaso diario</li>
                    <li>• Puedes revisar palabras antiguas sin límite</li>
                    <li>• El contador se reinicia a las 00:00 cada día</li>
                    <li>• Las palabras marcadas como "conocidas" cuentan para el límite</li>
                </ul>
            </div>
        </div>
    );
}
