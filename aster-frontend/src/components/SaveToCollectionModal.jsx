import React, { useEffect, useState } from 'react';

// Modal para salvar um post em uma ou mais coleções do usuário (criar coleção na hora, se precisar).
export default function SaveToCollectionModal({ post, apiBase, userId, onClose, onSavedChange }) {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchStatus = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${apiBase}/saved/status.php?post_id=${post.id}&user_id=${userId}`);
      const data = await response.json();
      if (data.status === 'success') {
        setCollections(data.collections || []);
      } else {
        setError(data.message || 'Não foi possível carregar suas coleções.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  const notifySavedAnywhere = (list) => {
    const savedAnywhere = list.some((c) => c.contains_post);
    onSavedChange(post.id, savedAnywhere);
  };

  const handleToggleCollection = async (collectionId) => {
    setBusyId(collectionId);
    try {
      const response = await fetch(`${apiBase}/saved/toggle.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, post_id: post.id, collection_id: collectionId }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setCollections((prev) => {
          const updated = prev.map((c) => (
            c.id === collectionId ? { ...c, contains_post: data.saved_in_collection } : c
          ));
          notifySavedAnywhere(updated);
          return updated;
        });
      }
    } catch (err) {
      console.warn('Não foi possível salvar o post nesta coleção:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name || creating) return;

    setCreating(true);
    setError('');
    try {
      const response = await fetch(`${apiBase}/collections/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, name }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setNewName('');
        setCollections((prev) => [...prev, { id: data.collection.id, name: data.collection.name, contains_post: false }]);
        // Já salva o post na coleção recém-criada, para agilizar o fluxo
        handleToggleCollection(data.collection.id);
      } else {
        setError(data.message || 'Não foi possível criar a coleção.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor.');
    } finally {
      setCreating(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="save-collection-modal">
        <header className="create-post-header">
          <h3>Salvar em...</h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        {error && <div className="message-alert error">{error}</div>}

        {loading ? (
          <p className="feed-status-text">Carregando coleções...</p>
        ) : (
          <div className="save-collection-list">
            {collections.length === 0 && (
              <p className="post-detail-no-comments">Você ainda não tem coleções. Crie uma abaixo.</p>
            )}
            {collections.map((collection) => (
              <button
                key={collection.id}
                type="button"
                className="save-collection-item"
                onClick={() => handleToggleCollection(collection.id)}
                disabled={busyId === collection.id}
              >
                <span
                  className={`save-collection-checkbox ${collection.contains_post ? 'checked' : ''}`}
                  aria-hidden="true"
                >
                  {collection.contains_post ? '✓' : ''}
                </span>
                <span className="save-collection-name">{collection.name}</span>
              </button>
            ))}
          </div>
        )}

        <form className="save-collection-create-form" onSubmit={handleCreateCollection}>
          <input
            type="text"
            className="save-collection-input"
            placeholder="Nova coleção..."
            maxLength={60}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="save-collection-create-btn" disabled={!newName.trim() || creating}>
            {creating ? '...' : 'Criar'}
          </button>
        </form>
      </div>
    </div>
  );
}
