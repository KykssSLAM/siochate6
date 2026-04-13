// Clé localStorage pour mémoriser le pseudo de l’utilisateur sur cet appareil
export const PSEUDO_KEY = 'siochat_pseudo'

/** Retourne le pseudo stocké, sans espaces en tête/fin ; chaîne vide si absent. */
export function getPseudo() {
  return (localStorage.getItem(PSEUDO_KEY) || '').trim()
}

/**
 * Enregistre un pseudo après nettoyage (trim).
 * @returns {boolean} false si la valeur est vide après trim, true si enregistré
 */
export function setPseudo(value) {
  const t = String(value || '').trim()
  if (!t) return false
  localStorage.setItem(PSEUDO_KEY, t)
  return true
}

/** Supprime le pseudo du stockage (ex. « Changer de pseudo »). */
export function clearPseudo() {
  localStorage.removeItem(PSEUDO_KEY)
}

/** Indique si un pseudo non vide est déjà enregistré (redirection auto vers le chat). */
export function hasPseudo() {
  return getPseudo().length > 0
}
