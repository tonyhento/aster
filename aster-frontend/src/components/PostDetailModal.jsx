import React, { useEffect, useState } from 'react';
import timeAgo from '../utils/timeAgo';
import SaveToCollectionModal from './SaveToCollectionModal';

// Modal de visualização de um post único: curtir, salvar, comentar e excluir (dono do post ou do comentário).
export default function PostDetailModal({ post, apiBase, currentUserId, onClose, onDeleted, onLike, onCommentAdded, onCommentDeleted, onSavedChange, onOpenProfile }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const [showSaveModal, setShowSaveModal] = useState(false);

  const displayName = post.username || 'usuário';
  const isOwner = currentUserId && post.user_id === currentUserId;

  useEffect(() => {
    let cancelled = false;
    const fetchComments = async () => {
      setCommentsLoading(true);
      try {
        const response = await fetch(`${apiBase}/comments/list.php?post_id=${post.id}`);
        const data = await response.json();
        if (!cancelled && data.status === 'success') {
          setComments(data.comments || []);
        }
      } catch (err) {
        console.warn('Não foi possível carregar os comentários:', err);
      } finally {
        if (!cancelled) setCommentsLoading(false);
      }
    };
    fetchComments();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleAuthorClick = (username) => {
    if (onOpenProfile && username) {
      onClose();
      onOpenProfile(username);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm('Tem certeza que deseja excluir este post? Esta ação não pode ser desfeita.');
    if (!confirmed) return;

    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`${apiBase}/posts/delete.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUserId, post_id: post.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        onDeleted(post.id);
        onClose();
      } else {
        setError(data.message || 'Não foi possível excluir o post.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || submittingComment) return;

    setSubmittingComment(true);
    try {
      const response = await fetch(`${apiBase}/comments/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUserId, post_id: post.id, comment_text: text }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setComments((prev) => [...prev, data.comment]);
        setCommentText('');
        onCommentAdded && onCommentAdded(post.id);
      }
    } catch (err) {
      console.warn('Não foi possível publicar o comentário:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    const confirmed = window.confirm('Excluir este comentário?');
    if (!confirmed) return;

    setDeletingCommentId(commentId);
    try {
      const response = await fetch(`${apiBase}/comments/delete.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUserId, comment_id: commentId }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        onCommentDeleted && onCommentDeleted(post.id);
      }
    } catch (err) {
      console.warn('Não foi possível excluir o comentário:', err);
    } finally {
      setDeletingCommentId(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="post-detail-modal">
        <div className="post-detail-media">
          <img src={post.photo_url} alt={post.description || `Post de ${displayName}`} />
        </div>

        <div className="post-detail-side">
          <header className="post-detail-header">
            <div
              className={`post-card-avatar${onOpenProfile ? ' post-card-author-clickable' : ''}`}
              onClick={() => handleAuthorClick(post.username)}
            >
              {post.avatar_url ? (
                <img src={post.avatar_url} alt={displayName} />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="post-card-author">
              <span
                className={`post-card-username${onOpenProfile ? ' post-card-author-clickable' : ''}`}
                onClick={() => handleAuthorClick(post.username)}
              >
                {displayName}
              </span>
              <span className="post-card-time">{timeAgo(post.created_at)}</span>
            </div>

            <div className="post-detail-header-actions">
              {isOwner && (
                <button
                  type="button"
                  className="post-detail-delete-btn"
                  onClick={handleDelete}
                  disabled={deleting}
                  title="Excluir post"
                >
                  {deleting ? '...' : 'Excluir'}
                </button>
              )}
              <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fechar">×</button>
            </div>
          </header>

          <div className="post-detail-body">
            {error && <div className="message-alert error">{error}</div>}
            {post.description && (
              <p className="post-detail-description">
                <strong>{displayName}</strong> {post.description}
              </p>
            )}

            <div className="post-detail-comments-list">
              {commentsLoading ? (
                <p className="feed-status-text">Carregando comentários...</p>
              ) : comments.length === 0 ? (
                <p className="post-detail-no-comments">Nenhum comentário ainda. Seja o primeiro a comentar!</p>
              ) : (
                comments.map((comment) => {
                  const canDelete = currentUserId && (comment.user_id === currentUserId || isOwner);
                  return (
                    <div key={comment.id} className="post-detail-comment-row">
                      <p className="post-detail-comment">
                        <strong
                          className={onOpenProfile ? 'post-card-author-clickable' : ''}
                          onClick={() => handleAuthorClick(comment.username)}
                        >
                          {comment.username}
                        </strong> {comment.comment_text}
                      </p>
                      {canDelete && (
                        <button
                          type="button"
                          className="post-detail-comment-delete-btn"
                          onClick={() => handleDeleteComment(comment.id)}
                          disabled={deletingCommentId === comment.id}
                          title="Excluir comentário"
                          aria-label="Excluir comentário"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="post-detail-footer">
            <div className="post-card-stats">
              <button
                type="button"
                className={`post-like-btn${post.liked_by_me ? ' liked' : ''}`}
                onClick={() => onLike && onLike(post)}
                disabled={!onLike}
              >
                {post.liked_by_me ? '♥' : '♡'} {post.likes_count}
              </button>
              <span>💬 {post.comments_count}</span>
              <button
                type="button"
                className={`post-save-btn${post.saved_by_me ? ' saved' : ''}`}
                onClick={() => setShowSaveModal(true)}
                title="Salvar"
              >
                {post.saved_by_me ? '🔖' : '📑'}
              </button>
            </div>

            <form className="post-detail-comment-form" onSubmit={handleCommentSubmit}>
              <input
                type="text"
                className="post-detail-comment-input"
                placeholder="Adicione um comentário..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={1000}
              />
              <button type="submit" className="post-detail-comment-submit" disabled={!commentText.trim() || submittingComment}>
                {submittingComment ? '...' : 'Publicar'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {showSaveModal && (
        <SaveToCollectionModal
          post={post}
          apiBase={apiBase}
          userId={currentUserId}
          onClose={() => setShowSaveModal(false)}
          onSavedChange={onSavedChange}
        />
      )}
    </div>
  );
}
