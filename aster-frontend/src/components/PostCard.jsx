import React, { useState } from 'react';
import timeAgo from '../utils/timeAgo';
import SaveToCollectionModal from './SaveToCollectionModal';

export default function PostCard({ post, onOpen, onLike, onOpenProfile, apiBase, currentUserId, onSavedChange }) {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const displayName = post.username || 'usuário';

  const handleAuthorClick = () => {
    if (onOpenProfile && post.username) onOpenProfile(post.username);
  };

  return (
    <article className="post-card">
      <header className="post-card-header">
        <div
          className={`post-card-avatar${onOpenProfile ? ' post-card-author-clickable' : ''}`}
          onClick={handleAuthorClick}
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
            onClick={handleAuthorClick}
          >
            {displayName}
          </span>
          <span className="post-card-time">{timeAgo(post.created_at)}</span>
        </div>
      </header>

      <div
        className={`post-card-media${onOpen ? ' post-card-media-clickable' : ''}`}
        onClick={onOpen ? () => onOpen(post) : undefined}
      >
        <img src={post.photo_url} alt={post.description || `Post de ${displayName}`} />
      </div>

      <div className="post-card-body">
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
          {apiBase && currentUserId && (
            <button
              type="button"
              className={`post-save-btn${post.saved_by_me ? ' saved' : ''}`}
              onClick={() => setShowSaveModal(true)}
              title="Salvar"
            >
              {post.saved_by_me ? '🔖' : '📑'}
            </button>
          )}
        </div>
        {post.description && (
          <p className="post-card-description">
            <strong>{displayName}</strong> {post.description}
          </p>
        )}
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
    </article>
  );
}
