// Clé localStorage pour persister l’historique des messages entre visites
const KEY = 'siochat_messages'
// Nombre maximum de messages conservés (évite de saturer le stockage)
const MAX = 500

/**
 * Nettoie et tronque la liste : garde seulement des objets valides { id, message, ts }.
 * @param {unknown} list - Données brutes (souvent issues de JSON.parse)
 * @returns {Array} Tableau normalisé, au plus MAX éléments (les plus récents)
 */
function normalize(list) {
  // Si ce n’est pas un tableau, on renvoie une liste vide (données corrompues)
  if (!Array.isArray(list)) return []
  return (
    list
      // Ne garde que les entrées avec la forme attendue (évite injections / formats invalides)
      .filter(
        (m) =>
          m &&
          typeof m.id === 'string' &&
          typeof m.message === 'string' &&
          Number.isFinite(m.ts),
      )
      // Garde uniquement les MAX derniers messages
      .slice(-MAX)
  )
}

/** Lit l’historique depuis le navigateur ; renvoie [] si absent ou illisible. */
export function loadChatHistory() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    // Parse JSON puis valide la structure via normalize
    return normalize(JSON.parse(raw))
  } catch {
    // JSON invalide ou accès localStorage refusé
    return []
  }
}

/** Enregistre l’historique après normalisation (même limite MAX). */
export function saveChatHistory(messages) {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalize(messages)))
  } catch {
    /* quota pleine ou navigation privée : on ignore silencieusement */
  }
}
