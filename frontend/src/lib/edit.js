export function tokenFromHash() {
  return window.location.hash.replace(/^#/, '');
}

export function editToken(card) {
  if (card?.edit_url) {
    try { return new URL(card.edit_url).hash.replace(/^#/, ''); } catch { /* ignore */ }
  }
  if (card?.id) return localStorage.getItem(`tarjeta-viva-edit-${card.id}`) || '';
  return '';
}

export function rememberEdit(card) {
  if (!card?.id || !card.edit_url) return;
  try { localStorage.setItem(`tarjeta-viva-edit-${card.id}`, editToken(card)); } catch { /* almacenamiento no disponible */ }
}

export function editPath(card) {
  const token = editToken(card);
  return `/editar/${encodeURIComponent(card.id)}${token ? `#${token}` : ''}`;
}

export function recoveryCode(card) {
  if (card?.recovery_code) return card.recovery_code;
  if (card?.id) {
    try { return localStorage.getItem(`tarjeta-viva-recovery-${card.id}`) || ''; } catch { return ''; }
  }
  return '';
}

export function rememberRecovery(card) {
  if (!card?.id || !card?.recovery_code) return;
  try { localStorage.setItem(`tarjeta-viva-recovery-${card.id}`, card.recovery_code); } catch { /* almacenamiento no disponible */ }
}
