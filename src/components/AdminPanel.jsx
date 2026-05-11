import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const AdminPanel = () => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            
            // Fetch users
            const usersRes = await fetch('http://localhost:8000/api/admin/users', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!usersRes.ok) throw new Error('Failed to fetch users');
            const usersData = await usersRes.json();
            setUsers(usersData);
            
            // Fetch stats
            const statsRes = await fetch('http://localhost:8000/api/admin/stats', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!statsRes.ok) throw new Error('Failed to fetch stats');
            const statsData = await statsRes.json();
            setStats(statsData);
            
            setLoading(false);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    const updateUserRole = async (userId, role, subscriptionDays = null) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:8000/api/admin/users/${userId}/role`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ role, subscription_days: subscriptionDays })
            });
            
            if (!res.ok) throw new Error('Failed to update role');
            
            alert('Usuario actualizado exitosamente');
            fetchData();
        } catch (err) {
            alert('Error: ' + err.message);
        }
    };

    const toggleUserActive = async (userId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:8000/api/admin/users/${userId}/toggle-active`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!res.ok) throw new Error('Failed to toggle user');
            
            fetchData();
        } catch (err) {
            alert('Error: ' + err.message);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-xl text-slate-400">Cargando panel de administración...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-xl text-red-400">Error: {error}</div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Panel de Administración
                </h1>
                <button
                    onClick={fetchData}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                >
                    🔄 Actualizar
                </button>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50">
                        <div className="text-sm text-slate-400 mb-2">Total Usuarios</div>
                        <div className="text-3xl font-bold text-cyan-400">{stats.users.total}</div>
                    </div>
                    <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50">
                        <div className="text-sm text-slate-400 mb-2">Usuarios Premium</div>
                        <div className="text-3xl font-bold text-yellow-400">{stats.users.premium}</div>
                    </div>
                    <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50">
                        <div className="text-sm text-slate-400 mb-2">Usuarios Activos</div>
                        <div className="text-3xl font-bold text-emerald-400">{stats.users.active}</div>
                    </div>
                    <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50">
                        <div className="text-sm text-slate-400 mb-2">Palabras Aprendidas</div>
                        <div className="text-3xl font-bold text-pink-400">{stats.platform.total_words_learned}</div>
                    </div>
                </div>
            )}

            {/* Users Table */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-700/50">
                    <h2 className="text-2xl font-bold">Gestión de Usuarios</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-900/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Usuario</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Email</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Role</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Estado</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Palabras</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-slate-700/20">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="font-medium">{u.username}</div>
                                        {u.id === user.id && (
                                            <span className="text-xs text-cyan-400">(tú)</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                                        {u.email}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {u.role === 'admin' && (
                                            <span className="px-2 py-1 rounded-md bg-purple-500/10 text-purple-400 text-xs font-bold border border-purple-500/20">
                                                👑 Admin
                                            </span>
                                        )}
                                        {u.role === 'premium' && (
                                            <span className="px-2 py-1 rounded-md bg-yellow-500/10 text-yellow-400 text-xs font-bold border border-yellow-500/20">
                                                ⭐ Premium
                                            </span>
                                        )}
                                        {u.role === 'free' && (
                                            <span className="px-2 py-1 rounded-md bg-slate-500/10 text-slate-400 text-xs font-bold border border-slate-500/20">
                                                Free
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {u.is_active ? (
                                            <span className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs">
                                                ✓ Activo
                                            </span>
                                        ) : (
                                            <span className="px-2 py-1 rounded-md bg-red-500/10 text-red-400 text-xs">
                                                ✗ Inactivo
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        {u.total_words}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                                        {u.id !== user.id && (
                                            <>
                                                <select
                                                    value={u.role}
                                                    onChange={(e) => {
                                                        const newRole = e.target.value;
                                                        const days = newRole === 'premium' ? 365 : null;
                                                        if (confirm(`¿Cambiar rol de ${u.username} a ${newRole}?`)) {
                                                            updateUserRole(u.id, newRole, days);
                                                        }
                                                    }}
                                                    className="px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs"
                                                >
                                                    <option value="free">Free</option>
                                                    <option value="premium">Premium</option>
                                                    <option value="admin">Admin</option>
                                                </select>
                                                <button
                                                    onClick={() => toggleUserActive(u.id)}
                                                    className={`px-2 py-1 rounded text-xs ${
                                                        u.is_active
                                                            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                                                            : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                                    }`}
                                                >
                                                    {u.is_active ? 'Desactivar' : 'Activar'}
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminPanel;
