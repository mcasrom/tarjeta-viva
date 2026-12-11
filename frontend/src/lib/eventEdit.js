export function eventTokenFromHash() {
  return window.location.hash.replace(/^#/, '');
}

export function eventToken(id) {
  return eventTokenFromHash() || localStorage.getItem(`tarjeta-viva-event-edit-${id}`) || '';
}

export function rememberEventToken(id, editUrl) {
  try {
    const token = editUrl ? new URL(editUrl).hash.slice(1) : eventTokenFromHash();
    if (token) localStorage.setItem(`tarjeta-viva-event-edit-${id}`, token);
  } catch { /* sin almacenamiento */ }
}
