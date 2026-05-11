import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { learningAPI } from '../services/api';

const VocabCollections = () => {
  const { user } = useAuth();
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [collectionWords, setCollectionWords] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [editingCollection, setEditingCollection] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load collections on mount
  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await learningAPI.get('/collections');
      setCollections(data || []);
    } catch (err) {
      setError('Error al cargar las colecciones');
      console.error(err);
      setCollections([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionWords = async (collectionId) => {
    try {
      const data = await learningAPI.get(`/collections/${collectionId}`);
      setCollectionWords(data.words || []);
      setSelectedCollection(data);
    } catch (err) {
      setError('Error al cargar las palabras');
      console.error(err);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    try {
      await learningAPI.post('/collections', {
        name: newCollectionName,
        description: newCollectionDesc
      });
      setNewCollectionName('');
      setNewCollectionDesc('');
      setShowCreateForm(false);
      loadCollections();
    } catch (err) {
      setError('Error al crear la colección');
      console.error(err);
    }
  };

  const handleDeleteCollection = async (collectionId) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta colección?')) return;

    try {
      await learningAPI.delete(`/collections/${collectionId}`);
      if (selectedCollection?.id === collectionId) {
        setSelectedCollection(null);
        setCollectionWords([]);
      }
      loadCollections();
    } catch (err) {
      setError('Error al eliminar la colección');
      console.error(err);
    }
  };

  const handleUpdateCollection = async (e) => {
    e.preventDefault();
    if (!editingCollection || !editName.trim()) return;

    try {
      await learningAPI.put(`/collections/${editingCollection.id}`, {
        name: editName,
        description: editDesc
      });
      setEditingCollection(null);
      loadCollections();
      if (selectedCollection?.id === editingCollection.id) {
        loadCollectionWords(editingCollection.id);
      }
    } catch (err) {
      setError('Error al actualizar la colección');
      console.error(err);
    }
  };

  const handleRemoveWord = async (wordId) => {
    if (!selectedCollection) return;

    try {
      await learningAPI.delete(`/collections/${selectedCollection.id}/words/${wordId}`);
      setCollectionWords(collectionWords.filter(w => w.id !== wordId));
      loadCollections(); // Reload to update word counts
    } catch (err) {
      setError('Error al eliminar la palabra');
      console.error(err);
    }
  };

  const startEditing = (collection) => {
    setEditingCollection(collection);
    setEditName(collection.name);
    setEditDesc(collection.description || '');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 p-8">
        <div className="max-w-6xl mx-auto text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Cargando colecciones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                📚 Mis Colecciones de Vocabulario
              </h1>
              <p className="text-slate-400">
                Organiza y repasa tu vocabulario en grupos personalizados
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-6 py-3 bg-cyan-500 text-white rounded-xl hover:bg-cyan-600 transition-all hover:scale-105 active:scale-95 font-semibold shadow-lg shadow-cyan-500/20"
            >
              ➕ Nueva Colección
            </button>
          </div>

          {/* Create Collection Form */}
          {showCreateForm && (
            <form onSubmit={handleCreateCollection} className="mt-6 p-4 bg-slate-700/30 rounded-xl border border-slate-600">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Nombre de la colección *
                  </label>
                  <input
                    type="text"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    placeholder="Ej: HSK 2 - Lección 2"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-600 text-white rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Descripción (opcional)
                  </label>
                  <input
                    type="text"
                    value={newCollectionDesc}
                    onChange={(e) => setNewCollectionDesc(e.target.value)}
                    placeholder="Ej: Palabras de la familia"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-600 text-white rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
                >
                  Crear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewCollectionName('');
                    setNewCollectionDesc('');
                  }}
                  className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-500"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg">
              {error}
            </div>
          )}
        </div>

        {/* Collections Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Collections List */}
          <div className="lg:col-span-1">
            <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">
                Colecciones ({collections.length})
              </h2>
              
              {collections.length === 0 ? (
                <p className="text-slate-400 text-center py-8">
                  No tienes colecciones aún.<br />
                  Crea una para empezar.
                </p>
              ) : (
                <div className="space-y-2">
                  {collections.map((collection) => (
                    <div
                      key={collection.id}
                      className={`p-4 rounded-xl cursor-pointer transition-all ${
                        selectedCollection?.id === collection.id
                          ? 'bg-cyan-500/20 border-2 border-cyan-500'
                          : 'bg-slate-700/30 hover:bg-slate-700/50 border-2 border-transparent'
                      }`}
                    >
                      {editingCollection?.id === collection.id ? (
                        <form onSubmit={handleUpdateCollection} className="space-y-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-2 py-1 bg-slate-800 border border-slate-600 text-white rounded"
                            required
                          />
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            placeholder="Descripción"
                            className="w-full px-2 py-1 bg-slate-800 border border-slate-600 text-white rounded"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="px-2 py-1 bg-green-600 text-white text-sm rounded"
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCollection(null)}
                              className="px-2 py-1 bg-slate-600 text-white text-sm rounded"
                            >
                              ✕
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div onClick={() => loadCollectionWords(collection.id)}>
                          <div className="flex justify-between items-start mb-1">
                            <h3 className="font-semibold text-white">
                              {collection.name}
                            </h3>
                            <span className="text-sm bg-cyan-500 text-white px-2 py-1 rounded-lg font-bold">
                              {collection.word_count || 0}
                            </span>
                          </div>
                          {collection.description && (
                            <p className="text-sm text-slate-400 mb-2">
                              {collection.description}
                            </p>
                          )}
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditing(collection);
                              }}
                              className="text-sm text-blue-400 hover:underline"
                            >
                              ✏️ Editar
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCollection(collection.id);
                              }}
                              className="text-sm text-red-400 hover:underline"
                            >
                              🗑️ Eliminar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Selected Collection Words */}
          <div className="lg:col-span-2">
            <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-6">
              {selectedCollection ? (
                <>
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white">
                      {selectedCollection.name}
                    </h2>
                    {selectedCollection.description && (
                      <p className="text-slate-400 mt-1">
                        {selectedCollection.description}
                      </p>
                    )}
                    <p className="text-sm text-slate-500 mt-2">
                      {collectionWords.length} palabras en esta colección
                    </p>
                  </div>

                  {collectionWords.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-slate-400 mb-4">
                        Esta colección está vacía
                      </p>
                      <p className="text-xs text-slate-500">
                        Añade palabras desde la lista de vocabulario o el diccionario
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {collectionWords.map((word) => (
                        <div
                          key={word.id}
                          className="p-4 border-2 border-slate-600/50 rounded-xl hover:border-cyan-400 transition-all bg-slate-700/30"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="text-3xl font-bold text-white mb-2">
                                {word.word_simplified}
                              </div>
                              <div className="text-sm text-cyan-400 mb-1">
                                {word.word_pinyin}
                              </div>
                              <div className="text-sm text-slate-300">
                                {word.word_meaning}
                              </div>
                              {word.hsk_level && (
                                <div className="mt-2">
                                  <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-1 rounded border border-orange-500/30">
                                    {word.hsk_level}
                                  </span>
                                </div>
                              )}
                            </div>
                            <button
                              onClick={() => handleRemoveWord(word.id)}
                              className="text-red-400 hover:text-red-300 ml-2 transition-colors"
                              title="Eliminar de la colección"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Study Button */}
                  {collectionWords.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-slate-700">
                      <button
                        onClick={() => {
                          // Store collection data for flashcard review
                          sessionStorage.setItem('collectionReview', JSON.stringify({
                            id: selectedCollection.id,
                            name: selectedCollection.name,
                            words: collectionWords
                          }));
                          // Navigate to flashcards with collection mode
                          const event = new CustomEvent('switchTab', { detail: 'flashcards' });
                          window.dispatchEvent(event);
                        }}
                        className="w-full px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all font-semibold shadow-lg shadow-green-500/20 hover:scale-105 active:scale-95"
                      >
                        🎯 Repasar esta colección ({collectionWords.length} palabras)
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-slate-400">
                    Selecciona una colección para ver su contenido
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VocabCollections;
