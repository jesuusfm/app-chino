import { useState, useEffect } from 'react';
import { IoCheckmarkCircle, IoAddCircle, IoBook, IoFlash } from 'react-icons/io5';
import { packagesAPI } from '../services/api';

const PackageSelection = () => {
    const [packages, setPackages] = useState([]);
    const [userPackages, setUserPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activating, setActivating] = useState(null);

    useEffect(() => {
        loadPackages();
        loadUserPackages();
    }, []);

    const loadPackages = async () => {
        try {
            const data = await packagesAPI.getPackages();
            setPackages(data);
        } catch (error) {
            console.error('Error loading packages:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadUserPackages = async () => {
        try {
            const data = await packagesAPI.getUserPackages();
            setUserPackages(data);
        } catch (error) {
            console.error('Error loading user packages:', error);
        }
    };

    const handleActivatePackage = async (packageId) => {
        setActivating(packageId);
        try {
            await packagesAPI.activatePackage(packageId);
            await loadUserPackages();
            window.dispatchEvent(new Event('packagesChanged'));
        } catch (error) {
            console.error('Error activating package:', error);
            alert('Error al activar el paquete');
        } finally {
            setActivating(null);
        }
    };

    const handleDeactivatePackage = async (packageId) => {
        try {
            await packagesAPI.deactivatePackage(packageId);
            await loadUserPackages();
            window.dispatchEvent(new Event('packagesChanged'));
        } catch (error) {
            console.error('Error deactivating package:', error);
        }
    };

    const isPackageActive = (packageId) => {
        return userPackages.some(up => up.package_id === packageId && up.is_active);
    };

    const getPackageProgress = (packageId) => {
        return userPackages.find(up => up.package_id === packageId);
    };

    if (loading) {
        return (
            <div className="text-center text-slate-400 py-20">
                <div className="text-2xl mb-4">🔄</div>
                <div>Cargando paquetes...</div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-8">
            {/* Header */}
            <div className="text-center space-y-4">
                <h1 className="text-4xl font-bold bg-linear-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                    Paquetes de Aprendizaje HSK
                </h1>
                <p className="text-slate-400 text-lg">
                    Selecciona los niveles que quieres estudiar. Cada paquete tiene 5 palabras diarias.
                </p>
            </div>

            {/* Active Packages Summary */}
            {userPackages.filter(up => up.is_active).length > 0 && (
                <div className="bg-linear-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-2xl p-6">
                    <h2 className="text-xl font-bold text-green-400 mb-4 flex items-center gap-2">
                        <IoCheckmarkCircle className="text-2xl" />
                        Paquetes Activos ({userPackages.filter(up => up.is_active).length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {userPackages.filter(up => up.is_active).map((up) => (
                            <div key={up.id} className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-lg font-bold text-white">{up.package_name}</h3>
                                    <IoCheckmarkCircle className="text-green-400 text-2xl" />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400">Vistas:</span>
                                        <span className="text-cyan-400 font-semibold">
                                            {up.words_learned}/{up.total_words}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-400">Dominadas:</span>
                                        <span className="text-green-400 font-semibold">
                                            {up.words_mastered}
                                        </span>
                                    </div>
                                    <div className="w-full bg-slate-700 rounded-full h-2">
                                        <div
                                            className="bg-linear-to-r from-cyan-500 to-blue-500 h-2 rounded-full transition-all"
                                            style={{ width: `${up.progress_percentage}%` }}
                                        />
                                    </div>
                                    <button
                                        onClick={() => handleDeactivatePackage(up.package_id)}
                                        className="w-full mt-2 px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all text-sm"
                                    >
                                        Desactivar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Available Packages */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <IoBook className="text-cyan-400" />
                    Paquetes Disponibles
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {packages.map((pkg) => {
                        const active = isPackageActive(pkg.id);
                        const progress = getPackageProgress(pkg.id);

                        return (
                            <div
                                key={pkg.id}
                                className={`rounded-2xl p-6 transition-all border-2 ${
                                    active
                                        ? 'bg-linear-to-br from-cyan-500/20 to-blue-500/20 border-cyan-500/50'
                                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <h3 className="text-2xl font-bold text-white mb-1">{pkg.name}</h3>
                                        <p className="text-sm text-slate-400">{pkg.hsk_level}</p>
                                    </div>
                                    {active && (
                                        <IoCheckmarkCircle className="text-green-400 text-3xl" />
                                    )}
                                </div>

                                <p className="text-slate-300 text-sm mb-4">{pkg.description}</p>

                                <div className="space-y-3 mb-4">
                                    <div className="flex items-center gap-2 text-sm">
                                        <IoBook className="text-cyan-400" />
                                        <span className="text-slate-400">Total:</span>
                                        <span className="text-white font-semibold">{pkg.total_words} palabras</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <IoFlash className="text-yellow-400" />
                                        <span className="text-slate-400">Objetivo diario:</span>
                                        <span className="text-white font-semibold">{pkg.daily_goal} palabras/día</span>
                                    </div>
                                </div>

                                {progress && active && (
                                    <div className="mb-4 space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-400">Vistas:</span>
                                            <span className="text-cyan-400 font-semibold">
                                                {progress.words_learned}/{progress.total_words}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-400">Dominadas:</span>
                                            <span className="text-green-400 font-semibold">
                                                {progress.words_mastered}
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-700 rounded-full h-2">
                                            <div
                                                className="bg-linear-to-r from-cyan-500 to-blue-500 h-2 rounded-full"
                                                style={{ width: `${progress.progress_percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <button
                                    onClick={() =>
                                        active
                                            ? handleDeactivatePackage(pkg.id)
                                            : handleActivatePackage(pkg.id)
                                    }
                                    disabled={activating === pkg.id}
                                    className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                                        active
                                            ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30'
                                            : 'bg-linear-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 text-cyan-400 border border-cyan-500/30'
                                    } disabled:opacity-50`}
                                >
                                    {activating === pkg.id ? (
                                        '...'
                                    ) : active ? (
                                        <>
                                            <IoCheckmarkCircle className="text-xl" />
                                            Activado
                                        </>
                                    ) : (
                                        <>
                                            <IoAddCircle className="text-xl" />
                                            Activar Paquete
                                        </>
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
                <h3 className="text-lg font-bold text-blue-400 mb-2">💡 ¿Cómo funciona?</h3>
                <ul className="space-y-2 text-slate-300 text-sm">
                    <li>• Activa uno o varios paquetes HSK según tu nivel</li>
                    <li>• Cada paquete te presenta 5 palabras nuevas por día</li>
                    <li>• Repasa las palabras anteriores con el sistema de repetición espaciada</li>
                    <li>• Completa cada paquete a tu ritmo y desbloquea el siguiente nivel</li>
                </ul>
            </div>
        </div>
    );
};

export default PackageSelection;
