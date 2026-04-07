const KEY = 'siochat_messages'
const MAX = 500

function normalize(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter(
      (m) =>
        m &&
        typeof m.id === 'string' &&
        typeof m.message === 'string' &&
        Number.isFinite(m.ts),
    )
    .slice(-MAX)
}

export function loadChatHistory() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    return normalize(JSON.parse(raw))
  } catch {
    return []
  }
}

export function saveChatHistory(messages) {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalize(messages)))
  } catch {
    /* quota pleine ou navigation privée */
  }
}
