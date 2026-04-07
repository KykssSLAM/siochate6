<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { socket, getSocketUrl } from '../socket/socketconnect.js'
import { loadChatHistory, saveChatHistory } from '../chatHistory.js'
import { getPseudo, clearPseudo } from '../session.js'

const router = useRouter()

const pseudo = computed(() => getPseudo())
const draft = ref('')
const messages = ref(loadChatHistory())

watch(
  messages,
  (v) => {
    saveChatHistory(v)
  },
  { deep: true },
)
const connected = ref(false)
const socketId = ref('')
const error = ref('')
const socketTargetUrl = ref('')

const sortedMessages = computed(() =>
  [...messages.value].sort((a, b) => a.ts - b.ts),
)

function connect() {
  error.value = ''
  if (socket.connected) return
  socket.connect()
}

function disconnectFromServer() {
  socket.disconnect()
  connected.value = false
  socketId.value = ''
  router.replace({ name: 'login', query: { from: 'disconnect' } })
}

function leaveChat() {
  socket.disconnect()
  clearPseudo()
  router.replace({ name: 'login', query: { change: 'pseudo' } })
}

function sendMessage() {
  const text = draft.value.trim()
  if (!text || !socket.connected) return
  const nick = pseudo.value
  const payload = nick ? `${nick} : ${text}` : text
  socket.emit('chat message', payload)
  draft.value = ''
}

function onChatMessage(payload) {
  if (!payload || typeof payload !== 'object') return
  messages.value.push({
    id: payload.id,
    message: String(payload.message ?? ''),
    ts: Number(payload.ts) || Date.now(),
  })
}

function onConnect() {
  connected.value = true
  socketId.value = socket.id || ''
}

function onDisconnect() {
  connected.value = false
  socketId.value = ''
}

function onConnectError(err) {
  error.value = err?.message || 'Connexion impossible (vérifiez le serveur).'
}

onMounted(() => {
  socketTargetUrl.value = getSocketUrl()
  socket.on('connect', onConnect)
  socket.on('disconnect', onDisconnect)
  socket.on('connect_error', onConnectError)
  socket.on('chat message', onChatMessage)
  if (socket.connected) onConnect()
  else socket.connect()
})

onUnmounted(() => {
  socket.off('connect', onConnect)
  socket.off('disconnect', onDisconnect)
  socket.off('connect_error', onConnectError)
  socket.off('chat message', onChatMessage)
  socket.disconnect()
})
</script>

<template>
  <div class="siochat">
    <header class="siochat__header">
      <div class="siochat__headline">
        <h1 class="siochat__title">SIOCHAT</h1>
        <p class="siochat__subtitle">
          Connecté en tant que <strong class="mono">{{ pseudo }}</strong>
          — Vue 3 + Socket.IO
        </p>
      </div>
      <button type="button" class="btn btn--ghost btn--small" @click="leaveChat">
        Changer de pseudo
      </button>
    </header>

    <section class="panel">
      <div class="panel__actions">
        <button
          v-if="!connected"
          type="button"
          class="btn btn--primary"
          @click="connect"
        >
          Reconnexion au serveur
        </button>
        <button
          v-else
          type="button"
          class="btn btn--ghost"
          @click="disconnectFromServer"
        >
          Se déconnecter
        </button>
      </div>
      <p v-if="error" class="panel__error" role="alert">{{ error }}</p>
      <p v-else-if="connected" class="panel__status">
        <span class="mono">socket.id</span> =
        <code class="mono">{{ socketId }}</code>
      </p>
      <p v-else class="panel__hint">
        Démarrez le serveur (<code class="mono">npm run server</code> à la racine du
        projet), puis connectez-vous.
      </p>
      <p v-if="socketTargetUrl" class="panel__target">
        Accès réseau : l’app utilise le même hôte que la barre d’adresse → Socket.IO
        vers <code class="mono">{{ socketTargetUrl }}</code>
      </p>
    </section>

    <section class="chat">
      <ul class="chat__messages" aria-live="polite">
        <li
          v-for="(m, i) in sortedMessages"
          :key="`${m.ts}-${m.id}-${i}`"
          class="bubble"
          :class="{ 'bubble--me': m.id === socketId }"
        >
          <span class="bubble__meta mono">{{ m.id.slice(0, 8) }}…</span>
          <span class="bubble__text">{{ m.message }}</span>
          <time class="bubble__time mono" :datetime="new Date(m.ts).toISOString()">
            {{ new Date(m.ts).toLocaleTimeString() }}
          </time>
        </li>
      </ul>

      <form class="composer" @submit.prevent="sendMessage">
        <input
          v-model="draft"
          class="input input--grow"
          type="text"
          placeholder="Votre message… (envoi actif une fois connecté au serveur)"
          maxlength="2000"
          autocomplete="off"
        />
        <button
          type="submit"
          class="btn btn--primary"
          :disabled="!connected || !draft.trim()"
        >
          Envoyer
        </button>
      </form>
      <p v-if="!connected && draft.trim()" class="composer__note">
        Connexion au serveur en cours… le bouton « Envoyer » s’activera dès que la
        connexion sera prête.
      </p>
    </section>
  </div>
</template>

<style scoped>
.mono {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.85em;
}

.siochat {
  max-width: 720px;
  margin: 0 auto;
  padding: 1.25rem 1rem 2rem;
  min-height: 100svh;
  box-sizing: border-box;
  text-align: left;
}

.siochat__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.siochat__headline {
  flex: 1;
  min-width: 200px;
}

.siochat__title {
  margin: 0 0 0.35rem;
  font-size: 1.75rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-h, #08060d);
}

.siochat__subtitle {
  margin: 0;
  font-size: 0.95rem;
  color: var(--text, #6b6375);
  line-height: 1.45;
}

.panel {
  padding: 1rem 1.1rem;
  border: 1px solid var(--border, #e5e4e7);
  border-radius: 12px;
  background: var(--bg, #fff);
  box-shadow: var(--shadow, 0 4px 12px rgba(0, 0, 0, 0.06));
  margin-bottom: 1.25rem;
}

.panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.panel__error {
  margin: 0.75rem 0 0;
  color: #b91c1c;
  font-size: 0.9rem;
}

.panel__status {
  margin: 0.75rem 0 0;
  font-size: 0.9rem;
  color: var(--text, #6b6375);
}

.panel__hint {
  margin: 0.75rem 0 0;
  font-size: 0.88rem;
  color: var(--text, #6b6375);
}

.panel__target {
  margin: 0.6rem 0 0;
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--text, #6b6375);
}

.panel__target .mono {
  word-break: break-all;
}

.btn {
  cursor: pointer;
  border-radius: 8px;
  padding: 0.55rem 1rem;
  font: inherit;
  font-weight: 500;
  border: 2px solid transparent;
  transition: border-color 0.2s, background 0.2s;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn--small {
  padding: 0.4rem 0.75rem;
  font-size: 0.88rem;
}

.btn--primary {
  background: var(--accent-bg, rgba(170, 59, 255, 0.1));
  color: var(--accent, #aa3bff);
  border-color: var(--accent-border, rgba(170, 59, 255, 0.5));
}

.btn--primary:not(:disabled):hover {
  border-color: var(--accent, #aa3bff);
}

.btn--ghost {
  background: transparent;
  color: var(--text-h, #08060d);
  border-color: var(--border, #e5e4e7);
}

.btn--ghost:hover {
  border-color: var(--text, #6b6375);
}

.input {
  border: 1px solid var(--border, #e5e4e7);
  border-radius: 8px;
  padding: 0.55rem 0.75rem;
  font: inherit;
  color: var(--text-h, #08060d);
  background: var(--bg, #fff);
  width: 100%;
  box-sizing: border-box;
}

.input:focus-visible {
  outline: 2px solid var(--accent, #aa3bff);
  outline-offset: 2px;
}

.input--grow {
  flex: 1;
  min-width: 0;
}

.chat {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-height: 320px;
}

.chat__messages {
  list-style: none;
  margin: 0;
  padding: 0.75rem;
  border: 1px solid var(--border, #e5e4e7);
  border-radius: 12px;
  background: var(--code-bg, #f4f3ec);
  flex: 1;
  max-height: 50svh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.bubble {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.2rem;
  padding: 0.55rem 0.75rem;
  border-radius: 10px;
  background: var(--bg, #fff);
  border: 1px solid var(--border, #e5e4e7);
  max-width: 95%;
}

.bubble--me {
  align-self: flex-end;
  align-items: flex-end;
  border-color: var(--accent-border, rgba(170, 59, 255, 0.5));
  background: var(--accent-bg, rgba(170, 59, 255, 0.08));
}

.bubble__meta {
  font-size: 0.72rem;
  color: var(--text, #6b6375);
}

.bubble__text {
  color: var(--text-h, #08060d);
  word-break: break-word;
  white-space: pre-wrap;
}

.bubble__time {
  font-size: 0.7rem;
  color: var(--text, #6b6375);
}

.composer {
  display: flex;
  gap: 0.5rem;
  align-items: stretch;
}

.composer__note {
  margin: 0;
  font-size: 0.82rem;
  color: var(--text, #6b6375);
}

@media (prefers-color-scheme: dark) {
  .siochat__title {
    color: var(--text-h, #f3f4f6);
  }
  .bubble__text {
    color: var(--text-h, #f3f4f6);
  }
}
</style>
