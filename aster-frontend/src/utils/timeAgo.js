// Traduz uma data ISO (UTC, sem timezone) em "há X min/h/dias", em português.
export default function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString.replace(' ', 'T') + 'Z')) / 1000);
  if (seconds < 60) return 'agora mesmo';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days}d`;
  return new Date(dateString.replace(' ', 'T') + 'Z').toLocaleDateString('pt-BR');
}
