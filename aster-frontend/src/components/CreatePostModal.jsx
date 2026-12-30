import React, { useState } from 'react';

// Modal de criação de post: escolhe uma imagem, escreve uma descrição e publica.
export default function CreatePostModal({ apiBase, userId, onClose, onCreated }) {
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!photoFile) {
      setError('Selecione uma imagem para publicar.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('user_id', userId);
      formData.append('description', description);
      formData.append('photo', photoFile);

      const response = await fetch(`${apiBase}/posts/create.php`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();

      if (data.status === 'success') {
        onCreated(data.post);
      } else {
        setError(data.message || 'Não foi possível publicar o post.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="create-post-modal">
        <header className="create-post-header">
          <h3>Criar novo post</h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        <form onSubmit={handleSubmit} className="create-post-form">
          {error && <div className="message-alert error">{error}</div>}

          <label className="create-post-dropzone">
            {photoPreview ? (
              <img src={photoPreview} alt="Pré-visualização" className="create-post-preview-img" />
            ) : (
              <div className="create-post-dropzone-placeholder">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                  <circle cx="12" cy="13" r="4"></circle>
                </svg>
                <span>Clique para escolher uma foto</span>
              </div>
            )}
            <input
              type="file"
              accept="image/png, image/jpeg, image/webp, image/gif"
              onChange={handlePhotoSelect}
              className="create-post-file-input"
            />
          </label>

          <div className="profile-input-group">
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Descrição</label>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{description.length}/2200</span>
            </div>
            <textarea
              className="create-post-textarea"
              placeholder="Escreva uma legenda..."
              maxLength={2200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="profile-btn-row">
            <button type="submit" className="profile-submit-btn" disabled={submitting}>
              {submitting ? 'Publicando...' : 'Publicar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
