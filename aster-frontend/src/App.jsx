import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import CreatePostModal from './components/CreatePostModal';
import PostCard from './components/PostCard';
import PostDetailModal from './components/PostDetailModal';
import HeroGallery from './components/HeroGallery';

// URL base do backend
const API_BASE = 'http://localhost/aster/aster-backend/api';

export default function App() {
  // Estados de Visualização: 'login', 'register', 'home', 'viewProfile' ou 'profile'
  const [view, setView] = useState('login');
  
  // Dados do Usuário Autenticado
  const [user, setUser] = useState(null);
  
  // Estados dos formulários de autenticação
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Estados da Tela de Perfil/Configurações
  const [profileTab, setProfileTab] = useState('geral'); // 'geral', 'editar' ou 'senha'
  const [profileName, setProfileName] = useState('');   // Campo: Nome
  const [profileUsername, setProfileUsername] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileBio, setProfileBio] = useState('');     // Campo: Bio (Max 250)
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Foto de perfil (upload real)
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null); // pré-visualização antes de salvar

  // Feed principal (tela Home) — scope: 'foryou' | 'following' | 'explore'
  const [feedPosts, setFeedPosts] = useState([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [feedScope, setFeedScope] = useState('foryou');

  // Posts do perfil sendo visualizado (grid da tela "Ver perfil")
  const [profilePosts, setProfilePosts] = useState([]);
  const [profilePostsLoading, setProfilePostsLoading] = useState(false);

  // Perfil sendo visualizado em "Ver perfil" (pode ser o próprio ou de outra pessoa)
  const [viewProfileUsername, setViewProfileUsername] = useState(null);
  const [viewedUser, setViewedUser] = useState(null);
  const [viewedStats, setViewedStats] = useState({ posts: 0, followers: 0, following: 0 });
  const [viewedIsOwn, setViewedIsOwn] = useState(true);
  const [viewedIsFollowing, setViewedIsFollowing] = useState(false);
  const [viewedProfileLoading, setViewedProfileLoading] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  // Aba de conteúdo do perfil: 'posts' ou 'collections' (Coleções só existe no próprio perfil)
  const [profileContentTab, setProfileContentTab] = useState('posts');
  const [collections, setCollections] = useState([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [openCollection, setOpenCollection] = useState(null);
  const [collectionPosts, setCollectionPosts] = useState([]);
  const [collectionPostsLoading, setCollectionPostsLoading] = useState(false);

  // Busca de usuários na navbar
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  // Modal de criação de post
  const [showCreatePost, setShowCreatePost] = useState(false);

  // Post aberto no modal de detalhe (feed ou grid do perfil)
  const [selectedPost, setSelectedPost] = useState(null);

  // Feedback visual
  const [message, setMessage] = useState({ type: '', text: '' });
  const [settingsMessage, setSettingsMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Gerenciamento de Tema e Menu Dropdown Lateral
  const [theme, setTheme] = useState('light'); // Padrão Branco
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Barra de pesquisa da navbar
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      handleSearchResultClick(searchResults[0].username);
    }
  };

  const handleSearchResultClick = (username) => {
    setSearchQuery('');
    setSearchResults([]);
    setSearchOpen(false);
    openProfile(username);
  };

  // Busca usuários conforme o usuário digita (com debounce)
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setSearchOpen(false);
      return undefined;
    }

    const timeoutId = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const params = new URLSearchParams({ q: query });
        if (user?.id) params.set('viewer_id', user.id);
        const response = await fetch(`${API_BASE}/users/search.php?${params.toString()}`);
        const data = await response.json();
        if (data.status === 'success') {
          setSearchResults(data.users || []);
          setSearchOpen(true);
        }
      } catch (error) {
        console.warn('Erro ao buscar usuários:', error);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // Alternar entre telas limpando os dados anteriores
  const handleSwitchView = (targetView) => {
    setView(targetView);
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setMessage({ type: '', text: '' });
    setSettingsMessage({ type: '', text: '' });
    setProfileMenuOpen(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setAvatarFile(null);
    setAvatarPreview(null);

    // Inicializa os campos de configurações com os dados do usuário logado
    if (targetView === 'profile' && user) {
      setProfileUsername(user.username || '');
      setProfileEmail(user.email || '');
      setProfileName(user.name || '');
      setProfileBio(user.bio || '');
    }
  };

  // Logout
  const handleLogout = () => {
    setUser(null);
    handleSwitchView('login');
  };

  // Alternador de Tema
  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  // Busca o feed da Home de acordo com o scope ativo (Para você / Seguindo / Explorar)
  const fetchFeed = async (scope) => {
    setFeedLoading(true);
    setFeedError('');
    try {
      const params = new URLSearchParams({ scope });
      if (user?.id) params.set('viewer_id', user.id);
      const response = await fetch(`${API_BASE}/posts/feed.php?${params.toString()}`);
      const data = await response.json();
      if (data.status === 'success') {
        setFeedPosts(data.posts || []);
      } else {
        setFeedError(data.message || 'Não foi possível carregar o feed.');
      }
    } catch (error) {
      setFeedError('Erro ao conectar com o servidor.');
    } finally {
      setFeedLoading(false);
    }
  };

  // Busca os posts de um usuário específico (grid da tela "Ver perfil")
  const fetchProfilePosts = async (profileUserId) => {
    setProfilePostsLoading(true);
    try {
      const params = new URLSearchParams({ user_id: profileUserId });
      if (user?.id) params.set('viewer_id', user.id);
      const response = await fetch(`${API_BASE}/posts/list.php?${params.toString()}`);
      const data = await response.json();
      if (data.status === 'success') {
        setProfilePosts(data.posts || []);
      }
    } catch (error) {
      console.warn('Não foi possível buscar os posts do perfil:', error);
    } finally {
      setProfilePostsLoading(false);
    }
  };

  // Busca os dados públicos (info + stats + follow status) de um perfil pelo username
  const fetchViewedProfile = async (username) => {
    setViewedProfileLoading(true);
    try {
      const params = new URLSearchParams({ username });
      if (user?.id) params.set('viewer_id', user.id);
      const response = await fetch(`${API_BASE}/users/profile.php?${params.toString()}`);
      const data = await response.json();
      if (data.status === 'success') {
        setViewedUser(data.user);
        setViewedStats(data.stats);
        setViewedIsOwn(data.is_own);
        setViewedIsFollowing(data.is_following);
        fetchProfilePosts(data.user.id);
      }
    } catch (error) {
      console.warn('Não foi possível buscar o perfil:', error);
    } finally {
      setViewedProfileLoading(false);
    }
  };

  // Abre a tela "Ver perfil" para um username qualquer (próprio ou de outra pessoa)
  const openProfile = (targetUsername) => {
    setSelectedPost(null);
    setProfileMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
    setProfileContentTab('posts');
    setOpenCollection(null);
    setViewProfileUsername(targetUsername);
    setView('viewProfile');
  };

  // Busca as coleções do próprio usuário (aba "Coleções")
  const fetchCollections = async () => {
    if (!user?.id) return;
    setCollectionsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/collections/list.php?user_id=${user.id}`);
      const data = await response.json();
      if (data.status === 'success') {
        setCollections(data.collections || []);
      }
    } catch (error) {
      console.warn('Não foi possível buscar as coleções:', error);
    } finally {
      setCollectionsLoading(false);
    }
  };

  // Cria uma nova coleção a partir da aba "Coleções"
  const createCollection = async (name) => {
    if (!name || creatingCollection || !user?.id) return;

    setCreatingCollection(true);
    try {
      const response = await fetch(`${API_BASE}/collections/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, name }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setCollections((prev) => [...prev, data.collection]);
      } else if (data.message) {
        alert(data.message);
      }
    } catch (error) {
      console.warn('Não foi possível criar a coleção:', error);
    } finally {
      setCreatingCollection(false);
    }
  };

  const handleCreateCollectionClick = () => {
    const name = window.prompt('Nome da nova coleção:');
    if (!name || !name.trim()) return;
    createCollection(name.trim());
  };

  // Abre uma coleção (mostra os posts salvos nela)
  const openCollectionView = async (collection) => {
    setOpenCollection(collection);
    setCollectionPosts([]);
    setCollectionPostsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/collections/posts.php?collection_id=${collection.id}&user_id=${user.id}`);
      const data = await response.json();
      if (data.status === 'success') {
        setCollectionPosts(data.posts || []);
      }
    } catch (error) {
      console.warn('Não foi possível buscar os posts da coleção:', error);
    } finally {
      setCollectionPostsLoading(false);
    }
  };

  // Exclui a coleção atualmente aberta
  const handleDeleteCollection = async () => {
    if (!openCollection) return;
    const confirmed = window.confirm(`Excluir a coleção "${openCollection.name}"? Os posts salvos nela deixarão de aparecer aqui, mas não serão apagados.`);
    if (!confirmed) return;

    try {
      const response = await fetch(`${API_BASE}/collections/delete.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, collection_id: openCollection.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setCollections((prev) => prev.filter((c) => c.id !== openCollection.id));
        setOpenCollection(null);
      }
    } catch (error) {
      console.warn('Não foi possível excluir a coleção:', error);
    }
  };

  // Busca as coleções sempre que o próprio perfil é aberto (para o contador da aba já vir certo)
  useEffect(() => {
    if (view === 'viewProfile' && viewedIsOwn) {
      fetchCollections();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, viewedIsOwn]);

  // Sempre que a tela Home for aberta (ou o scope mudar), busca os posts do feed
  useEffect(() => {
    if (view === 'home') {
      fetchFeed(feedScope);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, feedScope]);

  // Sempre que a tela "Ver perfil" for aberta (ou o username-alvo mudar), busca o perfil
  useEffect(() => {
    if (view === 'viewProfile' && viewProfileUsername) {
      fetchViewedProfile(viewProfileUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, viewProfileUsername]);

  // Segue / deixa de seguir o perfil sendo visualizado
  const handleFollowToggle = async () => {
    if (!user?.id || !viewedUser?.id || followBusy) return;
    setFollowBusy(true);
    try {
      const response = await fetch(`${API_BASE}/follows/toggle.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ follower_id: user.id, following_id: viewedUser.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setViewedIsFollowing(data.is_following);
        setViewedStats((prev) => ({ ...prev, followers: data.followers_count }));
      }
    } catch (error) {
      console.warn('Não foi possível atualizar o status de seguir:', error);
    } finally {
      setFollowBusy(false);
    }
  };

  // Alterna curtida num post — atualiza o feed, o grid do perfil e o modal de detalhe
  const handleToggleLike = async (post) => {
    if (!user?.id) return;
    const wasLiked = post.liked_by_me;
    const delta = wasLiked ? -1 : 1;
    const applyLocal = (arr) => arr.map((p) => (
      p.id === post.id ? { ...p, liked_by_me: !wasLiked, likes_count: p.likes_count + delta } : p
    ));
    setFeedPosts(applyLocal);
    setProfilePosts(applyLocal);
    setSelectedPost((prev) => (prev && prev.id === post.id ? applyLocal([prev])[0] : prev));

    try {
      const response = await fetch(`${API_BASE}/likes/toggle.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, post_id: post.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        const sync = (arr) => arr.map((p) => (
          p.id === post.id ? { ...p, liked_by_me: data.liked, likes_count: data.likes_count } : p
        ));
        setFeedPosts(sync);
        setProfilePosts(sync);
        setSelectedPost((prev) => (prev && prev.id === post.id ? sync([prev])[0] : prev));
      }
    } catch (error) {
      console.warn('Não foi possível curtir o post:', error);
    }
  };

  // Chamado pelo CreatePostModal quando um post é publicado com sucesso
  const handlePostCreated = (post) => {
    setFeedPosts((prev) => [post, ...prev]);
    setProfilePosts((prev) => [post, ...prev]);
    if (viewedIsOwn) {
      setViewedStats((prev) => ({ ...prev, posts: prev.posts + 1 }));
    }
    setShowCreatePost(false);
  };

  // Chamado pelo PostDetailModal quando um post é excluído com sucesso
  const handlePostDeleted = (postId) => {
    setFeedPosts((prev) => prev.filter((p) => p.id !== postId));
    setProfilePosts((prev) => prev.filter((p) => p.id !== postId));
    if (viewedIsOwn) {
      setViewedStats((prev) => ({ ...prev, posts: Math.max(0, prev.posts - 1) }));
    }
  };

  // Chamado pelo PostDetailModal quando um comentário é adicionado
  const handleCommentAdded = (postId) => {
    const bump = (arr) => arr.map((p) => (p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p));
    setFeedPosts(bump);
    setProfilePosts(bump);
    setSelectedPost((prev) => (prev && prev.id === postId ? bump([prev])[0] : prev));
  };

  // Chamado pelo PostDetailModal quando um comentário é excluído
  const handleCommentRemoved = (postId) => {
    const drop = (arr) => arr.map((p) => (p.id === postId ? { ...p, comments_count: Math.max(0, p.comments_count - 1) } : p));
    setFeedPosts(drop);
    setProfilePosts(drop);
    setSelectedPost((prev) => (prev && prev.id === postId ? drop([prev])[0] : prev));
  };

  // Alterna um post dentro/fora de uma coleção salva — atualiza saved_by_me em todo lugar
  const handleSavedChanged = (postId, savedByMe) => {
    const apply = (arr) => arr.map((p) => (p.id === postId ? { ...p, saved_by_me: savedByMe } : p));
    setFeedPosts(apply);
    setProfilePosts(apply);
    setCollectionPosts(apply);
    setSelectedPost((prev) => (prev && prev.id === postId ? apply([prev])[0] : prev));
  };

  // Callbacks dos CTAs da HeroGallery — useCallback mantém a mesma referência
  // entre renders, para o React.memo do componente evitar trabalho à toa.
  const handleHeroExploreClick = useCallback(() => setFeedScope('explore'), []);
  const handleHeroCreatePostClick = useCallback(() => setShowCreatePost(true), []);

  // Envio do formulário de Login/Cadastro
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    if (view === 'register' && password !== confirmPassword) {
      setMessage({ type: 'error', text: 'As senhas não coincidem.' });
      setLoading(false);
      return;
    }

    const endpoint = view === 'login'
      ? `${API_BASE}/auth/login.php`
      : `${API_BASE}/auth/register.php`;

    const payload = view === 'login'
      ? { email, password }
      : { username, email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.status === 'success') {
        if (view === 'login') {
          setUser(data.user);
          setView('home');
        } else {
          setMessage({ type: 'success', text: 'Cadastro realizado com sucesso! Redirecionando...' });
          setTimeout(() => handleSwitchView('login'), 2000);
        }
      } else {
        setMessage({ type: 'error', text: data.message });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor.' });
    } finally {
      setLoading(false);
    }
  };

  // Calcula a força da senha nova (usado na aba Senha)
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', score: 0 };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) return { label: 'Fraca', score };
    if (score <= 3) return { label: 'Média', score };
    return { label: 'Forte', score };
  };

  // Seleção de nova foto de perfil (só gera preview local; o upload real acontece ao salvar)
  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  // Salvar alterações do perfil — cada aba fala com um endpoint diferente do backend.
  // ATENÇÃO: as rotas abaixo são sugestões; ajuste para os nomes reais do seu backend PHP.
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSettingsMessage({ type: '', text: '' });

    // --- Aba Senha: valida antes de enviar ---
    if (profileTab === 'senha') {
      if (!oldPassword || !newPassword || !confirmNewPassword) {
        setSettingsMessage({ type: 'error', text: 'Preencha todos os campos de senha.' });
        return;
      }
      if (newPassword.length < 8) {
        setSettingsMessage({ type: 'error', text: 'A nova senha precisa ter no mínimo 8 caracteres.' });
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setSettingsMessage({ type: 'error', text: 'A confirmação não coincide com a nova senha.' });
        return;
      }
    }

    setSavingProfile(true);
    try {
      let endpoint = `${API_BASE}/users/update.php`;
      let payload = { user_id: user?.id, username: profileUsername, email: profileEmail };

      if (profileTab === 'editar') {
        payload = { user_id: user?.id, name: profileName, username: profileUsername, bio: profileBio };
      }
      if (profileTab === 'senha') {
        endpoint = `${API_BASE}/users/change-password.php`;
        payload = { user_id: user?.id, old_password: oldPassword, new_password: newPassword };
      }

      // Upload de foto (aba Editar Perfil), enviado separadamente pois é multipart/form-data
      let uploadedAvatarUrl = null;
      if (profileTab === 'editar' && avatarFile) {
        const formData = new FormData();
        formData.append('user_id', user?.id);
        formData.append('avatar', avatarFile);
        const avatarResponse = await fetch(`${API_BASE}/users/upload-avatar.php`, { method: 'POST', body: formData });
        const avatarData = await avatarResponse.json();
        if (avatarData.status === 'success') {
          uploadedAvatarUrl = avatarData.avatar_url;
        } else {
          setSettingsMessage({ type: 'error', text: avatarData.message || 'Não foi possível enviar a foto.' });
          setSavingProfile(false);
          return;
        }
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.status === 'success') {
        setSettingsMessage({ type: 'success', text: 'Alterações salvas com sucesso!' });

        // Atualiza o objeto "user" com os dados novos — é isso que faz a foto/nome
        // aparecerem imediatamente na navbar, no dropdown e no cabeçalho, sem precisar
        // dar F5 ou logar de novo.
        setUser((prevUser) => ({
          ...prevUser,
          ...(data.user || {}),
          ...(uploadedAvatarUrl ? { avatar_url: uploadedAvatarUrl } : {}),
        }));
        setAvatarFile(null);
        setAvatarPreview(null);
        if (profileTab === 'senha') {
          setOldPassword('');
          setNewPassword('');
          setConfirmNewPassword('');
        }
      } else {
        setSettingsMessage({ type: 'error', text: data.message || 'Não foi possível salvar as alterações.' });
      }
    } catch (error) {
      setSettingsMessage({ type: 'error', text: 'Erro ao conectar com o servidor.' });
    } finally {
      setSavingProfile(false);
    }
  };

  // Desativar conta (reversível) — pede confirmação antes de chamar o backend
  const handleDeactivateAccount = async () => {
    const confirmed = window.confirm('Tem certeza que deseja desativar sua conta? Você poderá reativá-la fazendo login novamente.');
    if (!confirmed) return;
    try {
      const response = await fetch(`${API_BASE}/users/deactivate.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        handleLogout();
      } else {
        setSettingsMessage({ type: 'error', text: data.message || 'Não foi possível desativar a conta.' });
      }
    } catch (error) {
      setSettingsMessage({ type: 'error', text: 'Erro ao conectar com o servidor.' });
    }
  };

  // Excluir conta (permanente) — exige uma segunda confirmação por ser destrutivo
  const handleDeleteAccount = async () => {
    const confirmed = window.confirm('Esta ação é PERMANENTE e apagará todos os seus dados. Deseja continuar?');
    if (!confirmed) return;
    const doubleConfirmed = window.confirm('Confirme novamente: excluir sua conta não pode ser desfeito. Prosseguir?');
    if (!doubleConfirmed) return;

    try {
      const response = await fetch(`${API_BASE}/users/delete.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        handleLogout();
      } else {
        setSettingsMessage({ type: 'error', text: data.message || 'Não foi possível excluir a conta.' });
      }
    } catch (error) {
      setSettingsMessage({ type: 'error', text: 'Erro ao conectar com o servidor.' });
    }
  };

  /* =========================================================================
      NAVBAR SUPERIOR
     ========================================================================= */
  const renderNavbar = () => (
    <header className="feed-header">
      <div className="header-left">
        <div className="feed-logo-star" onClick={() => handleSwitchView('home')} style={{ cursor: 'pointer' }}>
          <svg viewBox="0 0 100 100" className="aster-star-icon-nav">
            <line x1="50" y1="18" x2="50" y2="82" stroke="currentColor" strokeWidth="12" strokeLinecap="square" />
            <line x1="18" y1="50" x2="82" y2="50" stroke="currentColor" strokeWidth="12" strokeLinecap="square" />
            <line x1="27" y1="73" x2="73" y2="27" stroke="currentColor" strokeWidth="12" strokeLinecap="square" />
          </svg>
        </div>
        
        <nav className="feed-menu-left">
          <a
            href="#feed"
            className={`feed-menu-item ${view === 'home' && feedScope === 'foryou' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); setFeedScope('foryou'); handleSwitchView('home'); }}
          >
            Para você
          </a>
          <a
            href="#explore"
            className={`feed-menu-item ${view === 'home' && feedScope === 'explore' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); setFeedScope('explore'); handleSwitchView('home'); }}
          >
            Explorar
          </a>
        </nav>
      </div>

      <div className="header-center">
        <div className="search-bar-wrapper">
          <form className="search-bar-form" onSubmit={handleSearchSubmit}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="search-icon">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="search-bar-input"
              placeholder="Pesquisar no Aster..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => { if (searchResults.length > 0) setSearchOpen(true); }}
              onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => { setSearchQuery(''); setSearchResults([]); setSearchOpen(false); }}
                aria-label="Limpar pesquisa"
              >
                ×
              </button>
            )}
          </form>

          {searchOpen && (
            <div className="search-results-dropdown">
              {searchLoading ? (
                <div className="search-result-status">Buscando...</div>
              ) : searchResults.length === 0 ? (
                <div className="search-result-status">Nenhum usuário encontrado.</div>
              ) : (
                searchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    className="search-result-item"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSearchResultClick(result.username)}
                  >
                    <div className="search-result-avatar">
                      {result.avatar_url ? (
                        <img src={result.avatar_url} alt={result.username} />
                      ) : (
                        result.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="search-result-info">
                      <span className="search-result-username">{result.username}</span>
                      {result.name && <span className="search-result-name">{result.name}</span>}
                    </div>
                    {result.is_following && <span className="search-result-following-badge">Seguindo</span>}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="header-right">
        <button className="nav-create-btn" onClick={() => setShowCreatePost(true)}>+ Criar</button>
        
        <div className="avatar-container" onClick={() => setProfileMenuOpen(!profileMenuOpen)}>
          <div className="nav-avatar-btn">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user?.username} className="nav-avatar-img" />
            ) : (
              user?.username?.charAt(0).toUpperCase() || 'U'
            )}
          </div>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="nav-chevron-icon">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>

        {profileMenuOpen && (
          <div className="profile-dropdown-menu">
            <button className="dropdown-item" onClick={() => openProfile(user?.username)}>
              <span className="item-text">Ver perfil</span>
              <div className="avatar-mini">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user?.username} className="avatar-mini-img" />
                ) : (
                  user?.username?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
            </button>
            
            <a href="#elements" className="dropdown-item" onClick={() => setProfileMenuOpen(false)}>
              <span className="item-text">Todos os elementos</span>
              <span className="item-icon">🔖</span>
            </a>

            <button className="dropdown-item" onClick={() => handleSwitchView('profile')}>
              <span className="item-text">Configurações</span>
              <span className="item-icon">⚙️</span>
            </button>

            <div className="dropdown-item theme-toggler" onClick={toggleTheme}>
              <span className="item-text">Tema ({theme === 'light' ? 'Claro' : 'Escuro'})</span>
              <div className="toggle-icons-wrapper">
                <span className={`mode-icon ${theme === 'light' ? 'active-mode' : ''}`}>☀️</span>
                <span className={`mode-icon ${theme === 'dark' ? 'active-mode' : ''}`}>🌙</span>
              </div>
            </div>

            <hr className="dropdown-divider" />

            <button onClick={handleLogout} className="dropdown-item logout-action">
              <span className="item-text">Sair</span>
              <span className="item-icon">➡️</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );

  /* =========================================================================
      TELA HOME
     ========================================================================= */
  if (view === 'home') {
    return (
      <div className={`home-feed-container ${theme}-theme`}>
        {renderNavbar()}
        <main className="feed-main-content">
          {!feedLoading && !feedError && feedPosts.length === 0 && feedScope === 'foryou' && (
            <HeroGallery onExploreClick={handleHeroExploreClick} onCreatePostClick={handleHeroCreatePostClick} />
          )}

          {/* Feed de posts */}
          <section className="feed-posts-section">
            {feedLoading && feedPosts.length === 0 ? (
              <p className="feed-status-text">Carregando posts...</p>
            ) : feedError ? (
              <p className="feed-status-text">{feedError}</p>
            ) : feedPosts.length === 0 ? (
              feedScope !== 'foryou' && (
                <div className="feed-empty-state-section">
                  <p className="feed-status-text">
                    {feedScope === 'following' && 'Você ainda não segue ninguém que tenha publicado algo.'}
                    {feedScope === 'explore' && 'Ainda não há posts por aqui. Seja o primeiro a compartilhar!'}
                  </p>
                </div>
              )
            ) : (
              <div className="feed-posts-list">
                {feedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onOpen={setSelectedPost}
                    onLike={handleToggleLike}
                    onOpenProfile={openProfile}
                    apiBase={API_BASE}
                    currentUserId={user?.id}
                    onSavedChange={handleSavedChanged}
                  />
                ))}
              </div>
            )}
          </section>
        </main>

        {showCreatePost && (
          <CreatePostModal
            apiBase={API_BASE}
            userId={user?.id}
            onClose={() => setShowCreatePost(false)}
            onCreated={handlePostCreated}
          />
        )}

        {selectedPost && (
          <PostDetailModal
            post={selectedPost}
            apiBase={API_BASE}
            currentUserId={user?.id}
            onClose={() => setSelectedPost(null)}
            onDeleted={handlePostDeleted}
            onLike={handleToggleLike}
            onCommentAdded={handleCommentAdded}
            onCommentDeleted={handleCommentRemoved}
            onSavedChange={handleSavedChanged}
            onOpenProfile={openProfile}
          />
        )}
      </div>
    );
  }

  /* =========================================================================
      TELA "VER PERFIL" (ESTILO cosmos.so)
     ========================================================================= */
  if (view === 'viewProfile') {
    const displayName = viewedUser?.username || 'usuario';
    const fullName = viewedUser?.name || displayName;
    const bio = viewedUser?.bio || '';
    const followerLabel = viewedStats.followers === 1 ? 'Seguidor' : 'Seguidores';

    return (
      <div className={`home-feed-container ${theme}-theme`}>
        {renderNavbar()}

        <main className="feed-main-content profile-view-layout">
          <div className="profile-view-wrapper">

            {/* Cabeçalho: Avatar + Nome à esquerda, Stats à direita */}
            <header className="profile-view-header">
              <div className="profile-view-identity">
                <div className="profile-view-avatar">
                  {viewedUser?.avatar_url ? (
                    <img src={viewedUser.avatar_url} alt={displayName} />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="profile-view-namebox">
                  <h2 className="profile-view-name">{fullName}</h2>
                  <span className="profile-view-handle">@{displayName}</span>
                </div>
              </div>

              <div className="profile-view-stats">
                <div className="profile-view-stat">
                  <strong>{viewedProfileLoading ? '…' : viewedStats.followers}</strong> {followerLabel}
                </div>
                <div className="profile-view-stat">
                  <strong>{viewedProfileLoading ? '…' : viewedStats.following}</strong> Seguindo
                </div>
              </div>
            </header>

            <p className="profile-view-bio">
              {bio || (viewedIsOwn && <span className="profile-view-bio-placeholder">Adicione uma bio...</span>)}
            </p>

            <div className="profile-view-controls-row">
              {viewedIsOwn ? (
                <button className="profile-view-edit-btn" onClick={() => handleSwitchView('profile')}>
                  Editar perfil
                </button>
              ) : (
                <button
                  className={`profile-view-follow-btn ${viewedIsFollowing ? 'following' : ''}`}
                  onClick={handleFollowToggle}
                  disabled={followBusy}
                >
                  {viewedIsFollowing ? 'Seguindo' : 'Seguir'}
                </button>
              )}

              <nav className="profile-view-tabs">
                <button
                  className={`profile-view-tab ${profileContentTab === 'posts' ? 'active' : ''}`}
                  onClick={() => setProfileContentTab('posts')}
                >
                  Perfil <span className="profile-view-tab-count">{viewedProfileLoading ? '…' : viewedStats.posts}</span>
                </button>
                {viewedIsOwn && (
                  <button
                    className={`profile-view-tab ${profileContentTab === 'collections' ? 'active' : ''}`}
                    onClick={() => { setProfileContentTab('collections'); setOpenCollection(null); }}
                  >
                    Coleções <span className="profile-view-tab-count">{collections.length}</span>
                  </button>
                )}
              </nav>
            </div>

            {profileContentTab === 'posts' && (
              /* Grade de Postagens ou Estado Vazio */
              profilePostsLoading && profilePosts.length === 0 ? (
                <p className="feed-status-text">Carregando posts...</p>
              ) : profilePosts.length > 0 ? (
                <section className="ig-posts-grid">
                  {profilePosts.map((post) => (
                    <div
                      key={post.id}
                      className="ig-posts-grid-item"
                      onClick={() => setSelectedPost({ ...post, username: displayName, name: viewedUser?.name, avatar_url: viewedUser?.avatar_url })}
                    >
                      <img src={post.photo_url} alt={post.description || 'Post'} />
                    </div>
                  ))}
                </section>
              ) : (
                <section className="ig-posts-empty-state">
                  <div className="ig-empty-icon-circle">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                      <circle cx="12" cy="13" r="4"></circle>
                    </svg>
                  </div>
                  <h3 className="ig-empty-title">{viewedIsOwn ? 'Compartilhar fotos' : 'Nenhum post ainda'}</h3>
                  <p className="ig-empty-subtitle">
                    {viewedIsOwn
                      ? 'Quando você compartilhar fotos, elas aparecerão no seu perfil.'
                      : `Quando ${displayName} compartilhar fotos, elas aparecerão aqui.`}
                  </p>
                  {viewedIsOwn && (
                    <a
                      href="#newpost"
                      className="ig-empty-cta"
                      onClick={(e) => { e.preventDefault(); setShowCreatePost(true); }}
                    >
                      Compartilhar sua primeira foto
                    </a>
                  )}
                </section>
              )
            )}

            {profileContentTab === 'collections' && viewedIsOwn && (
              openCollection ? (
                <section className="collections-open-view">
                  <div className="collections-open-header">
                    <button type="button" className="collections-back-btn" onClick={() => setOpenCollection(null)}>
                      ← Voltar
                    </button>
                    <h3 className="collections-open-title">{openCollection.name}</h3>
                    <button type="button" className="collections-delete-btn" onClick={handleDeleteCollection}>
                      Excluir coleção
                    </button>
                  </div>

                  {collectionPostsLoading ? (
                    <p className="feed-status-text">Carregando posts...</p>
                  ) : collectionPosts.length === 0 ? (
                    <p className="feed-status-text">Nenhum post salvo nesta coleção ainda.</p>
                  ) : (
                    <section className="ig-posts-grid">
                      {collectionPosts.map((post) => (
                        <div
                          key={post.id}
                          className="ig-posts-grid-item"
                          onClick={() => setSelectedPost(post)}
                        >
                          <img src={post.photo_url} alt={post.description || 'Post'} />
                        </div>
                      ))}
                    </section>
                  )}
                </section>
              ) : (
                <section className="collections-folders-grid">
                  {collectionsLoading ? (
                    <p className="feed-status-text">Carregando coleções...</p>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="collection-folder-card collection-folder-create-card"
                        onClick={handleCreateCollectionClick}
                        disabled={creatingCollection}
                      >
                        <div className="collection-folder-cover collection-folder-create-cover">
                          <span className="collection-folder-create-icon">+</span>
                        </div>
                        <span className="collection-folder-name">Nova coleção</span>
                        <span className="collection-folder-count">Agrupe elementos relacionados</span>
                      </button>

                      {collections.map((collection) => (
                        <button
                          key={collection.id}
                          type="button"
                          className="collection-folder-card"
                          onClick={() => openCollectionView(collection)}
                        >
                          <div className="collection-folder-cover">
                            {collection.cover_photo_url ? (
                              <img src={collection.cover_photo_url} alt={collection.name} />
                            ) : (
                              <span className="collection-folder-placeholder">🔖</span>
                            )}
                          </div>
                          <span className="collection-folder-name">{collection.name}</span>
                          <span className="collection-folder-count">
                            {collection.posts_count} {collection.posts_count === 1 ? 'elemento' : 'elementos'} · Privado
                          </span>
                        </button>
                      ))}
                    </>
                  )}
                </section>
              )
            )}

          </div>
        </main>

        {showCreatePost && (
          <CreatePostModal
            apiBase={API_BASE}
            userId={user?.id}
            onClose={() => setShowCreatePost(false)}
            onCreated={handlePostCreated}
          />
        )}

        {selectedPost && (
          <PostDetailModal
            post={selectedPost}
            apiBase={API_BASE}
            currentUserId={user?.id}
            onClose={() => setSelectedPost(null)}
            onDeleted={handlePostDeleted}
            onLike={handleToggleLike}
            onCommentAdded={handleCommentAdded}
            onCommentDeleted={handleCommentRemoved}
            onSavedChange={handleSavedChanged}
            onOpenProfile={openProfile}
          />
        )}
      </div>
    );
  }

  /* =========================================================================
      TELA DE CONFIGURAÇÃO DE PERFIL (TODAS AS ABAS ALINHADAS À ESQUERDA)
     ========================================================================= */
  if (view === 'profile') {
    return (
      <div className={`home-feed-container ${theme}-theme`}>
        {renderNavbar()}
        
        <main className="feed-main-content profile-layout-content">
          <div className="profile-wrapper-box">
            
            {/* Cabeçalho Interno do Perfil */}
            <header className="profile-internal-header">
              <div className="profile-header-avatar">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user?.username} className="avatar-preview-img" />
                ) : (
                  user?.username?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              <div className="profile-header-info">
                <h2>
                  {profileUsername || 'user'} / {
                    profileTab === 'geral' ? 'Geral' : profileTab === 'editar' ? 'Editar Perfil' : profileTab === 'senha' ? 'Senha' : 'Conta'
                  }
                </h2>
                <p>
                  {profileTab === 'geral' && 'Atualize seu nome de usuário e gerencie sua conta'}
                  {profileTab === 'editar' && 'Configure sua presença no Aster'}
                  {profileTab === 'senha' && 'Gerencie sua senha'}
                  {profileTab === 'conta' && 'Desative ou exclua permanentemente sua conta'}
                </p>
              </div>
            </header>

            {/* Corpo com Menu Lateral + Formulário Dinâmico */}
            <div className="profile-body-container">
              
              {/* Menu Lateral Interno */}
              <aside className="profile-internal-sidebar">
                <button 
                  className={`sidebar-tab-btn ${profileTab === 'geral' ? 'active' : ''}`}
                  onClick={() => setProfileTab('geral')}
                >
                  Em Geral
                </button>
                <button 
                  className={`sidebar-tab-btn ${profileTab === 'editar' ? 'active' : ''}`}
                  onClick={() => setProfileTab('editar')}
                >
                  Editar Perfil
                </button>
                <button 
                  className={`sidebar-tab-btn ${profileTab === 'senha' ? 'active' : ''}`}
                  onClick={() => setProfileTab('senha')}
                >
                  Senha
                </button>
                <button 
                  className={`sidebar-tab-btn ${profileTab === 'conta' ? 'active' : ''}`}
                  onClick={() => setProfileTab('conta')}
                >
                  Conta
                </button>
              </aside>

              {/* Área do Formulário */}
              <section className="profile-form-area">
                {settingsMessage.text && (
                  <div className={`message-alert ${settingsMessage.type}`}>{settingsMessage.text}</div>
                )}

                <form onSubmit={handleSaveProfile}>
                  
                  {/* CONTEÚDO: ABA EM GERAL */}
                  {profileTab === 'geral' && (
                    <>
                      <div className="profile-input-group">
                        <label>Nome de Usuário</label>
                        <input 
                          type="text" 
                          value={profileUsername} 
                          onChange={(e) => setProfileUsername(e.target.value)}
                        />
                      </div>
                      <div className="profile-input-group">
                        <label>Email</label>
                        <input 
                          type="email" 
                          value={profileEmail} 
                          onChange={(e) => setProfileEmail(e.target.value)}
                        />
                      </div>
                      <div className="profile-btn-row">
                        <button type="submit" className="profile-submit-btn" disabled={savingProfile}>
                          {savingProfile ? 'Salvando...' : 'Salvar Alterações'}
                        </button>
                      </div>
                    </>
                  )}

                  {/* CONTEÚDO: ABA EDITAR PERFIL */}
                  {profileTab === 'editar' && (
                    <>
                      <div className="avatar-edit-row">
                        <div className="profile-header-avatar large">
                          {avatarPreview ? (
                            <img src={avatarPreview} alt="Pré-visualização" className="avatar-preview-img" />
                          ) : user?.avatar_url ? (
                            <img src={user.avatar_url} alt={user?.username} className="avatar-preview-img" />
                          ) : (
                            user?.username?.charAt(0).toUpperCase() || 'U'
                          )}
                        </div>
                        <label className="avatar-action-btn outline avatar-upload-label">
                          Alterar foto
                          <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp"
                            onChange={handleAvatarSelect}
                            className="avatar-file-input"
                          />
                        </label>
                      </div>

                      <div className="profile-input-group">
                        <label>Nome</label>
                        <input 
                          type="text" 
                          placeholder="Seu nome de exibição"
                          value={profileName} 
                          onChange={(e) => setProfileName(e.target.value)}
                        />
                      </div>

                      <div className="profile-input-group">
                        <label>Nome de Usuário</label>
                        <input 
                          type="text" 
                          value={profileUsername} 
                          onChange={(e) => setProfileUsername(e.target.value)}
                        />
                      </div>

                      <div className="profile-input-group">
                        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label>Bio</label>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {profileBio.length}/250
                          </span>
                        </div>
                        <input 
                          type="text" 
                          placeholder="ex: Apaixonado por design minimalista"
                          maxLength={250}
                          value={profileBio} 
                          onChange={(e) => setProfileBio(e.target.value)}
                        />
                      </div>

                      <div className="profile-btn-row">
                        <button type="submit" className="profile-submit-btn" disabled={savingProfile}>
                          {savingProfile ? 'Salvando...' : 'Salvar Perfil'}
                        </button>
                      </div>
                    </>
                  )}

                  {/* CONTEÚDO: ABA SENHA */}
                  {profileTab === 'senha' && (
                    <>
                      <div className="profile-input-group">
                        <label>Senha Antiga</label>
                        <input 
                          type="password" 
                          value={oldPassword} 
                          onChange={(e) => setOldPassword(e.target.value)}
                        />
                      </div>
                      <div className="profile-input-group">
                        <label>Nova Senha</label>
                        <input 
                          type="password" 
                          value={newPassword} 
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <span className="input-hint-text">Mínimo 8 caracteres</span>
                        {newPassword && (
                          <div className="password-strength-row">
                            <div className="password-strength-bar">
                              <div
                                className={`password-strength-fill strength-${getPasswordStrength(newPassword).score}`}
                              ></div>
                            </div>
                            <span className="password-strength-label">
                              {getPasswordStrength(newPassword).label}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="profile-input-group">
                        <label>Confirmar Nova Senha</label>
                        <input 
                          type="password" 
                          value={confirmNewPassword} 
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                        />
                        {confirmNewPassword && confirmNewPassword !== newPassword && (
                          <span className="input-hint-text input-hint-error">As senhas não coincidem</span>
                        )}
                      </div>
                      <div className="profile-btn-row">
                        <button type="submit" className="profile-submit-btn" disabled={savingProfile}>
                          {savingProfile ? 'Salvando...' : 'Mudar'}
                        </button>
                      </div>
                    </>
                  )}

                  {/* CONTEÚDO: ABA CONTA (desativar / excluir) */}
                  {profileTab === 'conta' && (
                    <div className="danger-zone">
                      <div className="danger-zone-item">
                        <div className="danger-zone-text">
                          <h4>Desativar conta</h4>
                          <p>Sua conta e seus posts ficam ocultos até você fazer login novamente.</p>
                        </div>
                        <button type="button" className="danger-btn outline" onClick={handleDeactivateAccount}>
                          Desativar
                        </button>
                      </div>

                      <hr className="dropdown-divider" />

                      <div className="danger-zone-item">
                        <div className="danger-zone-text">
                          <h4>Excluir conta</h4>
                          <p>Remove permanentemente sua conta, posts e dados. Esta ação não pode ser desfeita.</p>
                        </div>
                        <button type="button" className="danger-btn solid" onClick={handleDeleteAccount}>
                          Excluir conta
                        </button>
                      </div>
                    </div>
                  )}

                </form>
              </section>

            </div>
          </div>
        </main>

        {showCreatePost && (
          <CreatePostModal
            apiBase={API_BASE}
            userId={user?.id}
            onClose={() => setShowCreatePost(false)}
            onCreated={handlePostCreated}
          />
        )}
      </div>
    );
  }

  /* =========================================================================
      TELAS DE AUTENTICAÇÃO (LOGIN / REGISTRO)
     ========================================================================= */
  return (
    <div className="login-container">
      <div className="login-art-panel">
        <div className="aster-star-wrapper">
          <svg viewBox="0 0 100 100" className="aster-star-svg">
            <line x1="50" y1="18" x2="50" y2="82" className="star-stroke line-vertical" />
            <line x1="18" y1="50" x2="82" y2="50" className="star-stroke line-horizontal" />
            <line x1="27" y1="73" x2="73" y2="27" className="star-stroke line-diagonal" />
          </svg>
        </div>
        <span className="art-brand-sub">ASTER PROJECT // 2026</span>
      </div>

      <div className="login-form-panel">
        <div className="login-header">
          <span className="brand-logo">ASTER</span>
          <div className="language-selector">Pt / En</div>
        </div>

        <div className="login-box">
          {view === 'login' ? (
            <>
              <h2>Olá,</h2>
              <p className="subtitle">Seja bem-vindo ao Aster. Insira suas credenciais.</p>

              {message.text && (
                <div className={`message-alert ${message.type}`}>{message.text}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="input-group">
                  <label htmlFor="email">E-mail</label>
                  <input
                    type="email"
                    id="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group">
                  <div className="label-row">
                    <label htmlFor="password">Senha</label>
                    <a href="#forgot" className="forgot-link">Esqueceu a senha?</a>
                  </div>
                  <input
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="login-btn" disabled={loading}>
                  {loading ? 'Carregando...' : 'Entrar'}
                </button>
              </form>

              <p className="signup-redirect">
                Não tem uma conta? <a href="#signup" onClick={(e) => { e.preventDefault(); handleSwitchView('register'); }}>Cadastre-se</a>
              </p>
            </>
          ) : (
            <>
              <h2>Criar conta,</h2>
              <p className="subtitle">Insira seus dados para começar a usar o Aster.</p>

              {message.text && (
                <div className={`message-alert ${message.type}`}>{message.text}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="input-group">
                  <label htmlFor="username">Nome de usuário</label>
                  <input
                    type="text"
                    id="username"
                    placeholder="ex: john_doe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="email">E-mail</label>
                  <input
                    type="email"
                    id="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="password">Senha</label>
                  <input
                    type="password"
                    id="password"
                    placeholder="Mínimo 8 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="confirmPassword">Confirmar Senha</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    placeholder="Repita sua senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="login-btn" disabled={loading}>
                  {loading ? 'Processando...' : 'Finalizar Cadastro'}
                </button>
              </form>

              <p className="signup-redirect">
                Já tem uma conta? <a href="#login" onClick={(e) => { e.preventDefault(); handleSwitchView('login'); }}>Entre aqui</a>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}