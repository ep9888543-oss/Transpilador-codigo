const ICONS = { success: '✔', error: '✖', warning: '⚠', info: 'ℹ' };

/** Alerta personalizada que desaparece sola. */
export function showAlert(message, type = 'info', ms = 4000) {
  const el = document.createElement('div');
  el.className = `alert alert--${type}`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<strong>${ICONS[type]}</strong><span></span>`;
  el.lastChild.textContent = message;
  document.getElementById('alerts').append(el);
  setTimeout(() => el.remove(), ms);
}
