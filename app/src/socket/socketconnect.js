import { io } from 'socket.io-client'

/**
 * URL du serveur Socket.IO.
 * Sans VITE_SOCKET_URL : même hôte que la page (ex. http://192.168.0.57:5173 → http://192.168.0.57:3001).
 */
export function getSocketUrl() {
  const env = import.meta.env.VITE_SOCKET_URL
  if (env && String(env).trim()) return String(env).trim()
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location
    const isHttps = protocol === 'https:'
    const port = 3001
    return `${isHttps ? 'https:' : 'http:'}//${hostname}:${port}`
  }
  return 'http://localhost:3001'
}

export const socket = io(getSocketUrl(), {
  transports: ['websocket', 'polling'],
  autoConnect: false,
})
