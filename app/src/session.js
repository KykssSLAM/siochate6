export const PSEUDO_KEY = 'siochat_pseudo'

export function getPseudo() {
  return (localStorage.getItem(PSEUDO_KEY) || '').trim()
}

export function setPseudo(value) {
  const t = String(value || '').trim()
  if (!t) return false
  localStorage.setItem(PSEUDO_KEY, t)
  return true
}

export function clearPseudo() {
  localStorage.removeItem(PSEUDO_KEY)
}

export function hasPseudo() {
  return getPseudo().length > 0
}
