<script setup>
// Composants réactifs Vue + cycle de vie (montage / démontage)
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
// Navigation vers login après déco ou changement de pseudo
import { useRouter } from 'vue-router'
// Instance Socket.IO + URL affichée (même origine que la page)
import { socket, getSocketUrl } from '../socket/socketconnect.js'
// Persistance locale des messages (localStorage, max 500)
import { loadChatHistory, saveChatHistory } from '../chatHistory.js'
// Lecture du pseudo et reset pour « Changer de pseudo »
import { getPseudo, clearPseudo } from '../session.js'

const router = useRouter()

// Pseudo connecté (lecture seule, vient du stockage session)
const pseudo = computed(() => getPseudo())
// Texte saisi dans le champ d’envoi
const draft = ref('')
// Fil de discussion : chargé depuis l’historique local au démarrage
const messages = ref(loadChatHistory())

// Sauvegarde automatique à chaque modification du tableau de messages
watch(
  messages,
  (v) => {
    saveChatHistory(v)
  },
  { deep: true },
)
// true quand la socket est connectée au serveur
const connected = ref(false)
// Identifiant Socket.IO côté client (pour aligner « mes » messages à droite)
const socketId = ref('')
// Erreur de connexion affichée dans le panneau
const error = ref('')
// URL Socket.IO calculée (info pour l’utilisateur / debug réseau)
const socketTargetUrl = ref('')

// Copie triée par date pour l’affichage (ordre stable même si réception désordonnée)
const sortedMessages = computed(() =>
  [...messages.value].sort((a, b) => a.ts - b.ts),
)

/** Indique si la bulle courante est la dernière d’un groupe (coin « queue » style iMessage). */
function bubbleTail(list, index, isMe) {
  const next = list[index + 1]
  if (!next) return true
  const nextIsMe = next.id === socketId.value
  return nextIsMe !== isMe
}

/** Heure locale HH:MM pour l’affichage sous chaque bulle. */
function formatMsgTime(ts) {
  const d = new Date(Number(ts) || Date.now())
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/** Tente une reconnexion manuelle si la socket n’est pas déjà connectée. */
function connect() {
  error.value = ''
  if (socket.connected) return
  socket.connect()
}

/** Coupe la socket et renvoie au login en expliquant que c’est une déco serveur. */
function disconnectFromServer() {
  socket.disconnect()
  connected.value = false
  socketId.value = ''
  router.replace({ name: 'login', query: { from: 'disconnect' } })
}

/** Déconnexion + oubli du pseudo : retour login pour en choisir un autre. */
function leaveChat() {
  socket.disconnect()
  clearPseudo()
  router.replace({ name: 'login', query: { change: 'pseudo' } })
}

/** Émet l’événement « chat message » avec le texte (préfixé par le pseudo si présent). */
function sendMessage() {
  const text = draft.value.trim()
  if (!text || !socket.connected) return
  const nick = pseudo.value
  const payload = nick ? `${nick} : ${text}` : text
  socket.emit('chat message', payload)
  draft.value = ''
}

/** Réception d’un message structuré { id, message, ts } depuis le serveur. */
function onChatMessage(payload) {
  if (!payload || typeof payload !== 'object') return
  messages.value.push({
    id: payload.id,
    message: String(payload.message ?? ''),
    ts: Number(payload.ts) || Date.now(),
  })
}

/** Handler Socket : connexion réussie. */
function onConnect() {
  connected.value = true
  socketId.value = socket.id || ''
}

/** Handler Socket : perte de connexion. */
function onDisconnect() {
  connected.value = false
  socketId.value = ''
}

/** Handler Socket : échec de connexion (serveur arrêté, CORS, etc.). */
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
  // Retire les listeners pour éviter fuites / doubles appels si on revient sur la vue
  socket.off('connect', onConnect)
  socket.off('disconnect', onDisconnect)
  socket.off('connect_error', onConnectError)
  socket.off('chat message', onChatMessage)
  socket.disconnect()
})
</script>

<template>
  <!-- Vue principale du salon : socket temps réel + historique local -->
  <div class="siochat">
    <!-- En-tête : titre, pseudo courant, bouton changer de pseudo -->
    <header class="siochat__header">
      <div class="siochat__headline">
        <h1 class="siochat__title">
          SIO<span class="siochat__accent">CHAT</span>
        </h1>
        <p class="siochat__subtitle">
          Connecté en tant que <strong class="mono">{{ pseudo }}</strong>
          — Vue 3 + Socket.IO
        </p>
      </div>
      <button type="button" class="btn btn--ghost btn--small" @click="leaveChat">
        Changer de pseudo
      </button>
    </header>

    <!-- État connexion : reconnexion / déconnexion, erreurs, URL socket -->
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

    <!-- Liste des bulles + formulaire d’envoi -->
    <section class="chat">
      <!-- aria-live : lecteurs d’écran annoncent les nouveaux messages -->
      <ul class="chat__messages" aria-live="polite">
        <li
          v-for="(m, i) in sortedMessages"
          :key="`${m.ts}-${m.id}-${i}`"
          class="bubble-row"
          :class="{
            'bubble-row--me': m.id === socketId,
            'bubble-row--tail': bubbleTail(sortedMessages, i, m.id === socketId),
          }"
        >
          <!-- bubble-row--me : alignement droite ; --tail : marge bas de groupe -->
          <div class="bubble" :class="{ 'bubble--me': m.id === socketId }">
            <!-- Affiche un extrait d’id socket pour les messages des autres -->
            <span v-if="m.id !== socketId" class="bubble__sender mono">
              {{ (m.id || '').slice(0, 8) || '?' }}…
            </span>
            <p class="bubble__text">{{ m.message }}</p>
            <time
              class="bubble__time mono"
              :class="{ 'bubble__time--me': m.id === socketId }"
              :datetime="new Date(m.ts).toISOString()"
            >
              {{ formatMsgTime(m.ts) }}
            </time>
          </div>
        </li>
      </ul>

      <!-- Envoi : désactivé si pas connecté ou champ vide -->
      <form class="composer" @submit.prevent="sendMessage">
        <div class="composer__field">
          <input
            v-model="draft"
            class="input input--grow input--pill"
            type="text"
            placeholder="Écrire un message…"
            maxlength="2000"
            autocomplete="off"
          />
        </div>
        <button
          type="submit"
          class="btn btn--send"
          :disabled="!connected || !draft.trim()"
          aria-label="Envoyer"
        >
          <svg class="btn__send-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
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
/*
 * Styles du chat : variables de couleur (clair + media query dark),
 * layout en-tête / panneau / liste / composer, bulles façon messagerie.
 */
/* Palette type Landing GSH : #F0F9FF, accent #0284C7, bordures #BAE6FD */
.mono {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.85em;
}

.siochat {
  --c-page: #f0f9ff;
  --c-surface: #fff;
  --c-border: #bae6fd;
  --c-accent: #0284c7;
  --c-accent-hover: #0369a1;
  --c-muted: #64748b;
  --c-heading: #0f172a;
  --c-ghost-hover: #eff6ff;
  --shadow-soft: rgba(15, 23, 42, 0.06);
  /* Fil de discussion : dégradé (plus de gris « lavé ») */
  --im-received: #e9e9eb;
  --im-received-text: #1c1c1e;
  --im-sent: #007aff;
  --im-sent-text: #fff;
  --im-time-received: rgba(60, 60, 67, 0.6);
  --im-time-sent: rgba(255, 255, 255, 0.75);
  --im-sender: #8e8e93;

  max-width: 720px;
  margin: 0 auto;
  padding: 0 1rem 2rem;
  min-height: 100svh;
  box-sizing: border-box;
  text-align: left;
  background: var(--c-page);
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}

.siochat__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0 -1rem 1.25rem;
  padding: 1rem 1.25rem;
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-border);
}

.siochat__headline {
  flex: 1;
  min-width: 200px;
}

.siochat__title {
  margin: 0 0 0.35rem;
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-heading);
}

.siochat__accent {
  color: var(--c-accent);
}

.siochat__subtitle {
  margin: 0;
  font-size: 0.95rem;
  color: var(--c-muted);
  line-height: 1.45;
}

/* Bloc état Socket : boutons reco/déco, message d’erreur, id, URL cible */
.panel {
  padding: 1rem 1.1rem;
  border: 1px solid var(--c-border);
  border-radius: 12px;
  background: var(--c-surface);
  box-shadow: 0 4px 12px var(--shadow-soft);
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
  color: var(--c-muted);
}

.panel__hint {
  margin: 0.75rem 0 0;
  font-size: 0.88rem;
  color: var(--c-muted);
}

.panel__target {
  margin: 0.6rem 0 0;
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--c-muted);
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
  background: var(--c-accent);
  color: #fff;
  border-color: var(--c-accent);
  font-weight: 600;
}

.btn--primary:not(:disabled):hover {
  background: var(--c-accent-hover);
  border-color: var(--c-accent-hover);
}

.btn--ghost {
  background: var(--c-surface);
  color: var(--c-accent);
  border: 1px solid var(--c-accent);
  font-weight: 600;
}

.btn--ghost:hover {
  background: var(--c-ghost-hover);
}

.input {
  border: 1px solid var(--c-border);
  border-radius: 8px;
  padding: 0.55rem 0.75rem;
  font: inherit;
  color: var(--c-heading);
  background: var(--c-surface);
  width: 100%;
  box-sizing: border-box;
}

.input:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
}

.input--grow {
  flex: 1;
  min-width: 0;
}

/* Colonne messages (flex) + hauteur min pour la zone de discussion */
.chat {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  min-height: 320px;
}

.chat__messages {
  list-style: none;
  margin: 0;
  padding: 0.65rem 0.5rem 0.75rem;
  border: 1px solid rgba(2, 132, 199, 0.18);
  border-radius: 16px;
  background:
    radial-gradient(ellipse 100% 120% at 0% 0%, rgba(56, 189, 248, 0.28), transparent 55%),
    radial-gradient(ellipse 90% 100% at 100% 100%, rgba(14, 165, 233, 0.22), transparent 50%),
    linear-gradient(168deg, #7dd3fc 0%, #a5d9f7 22%, #c8e9fc 48%, #dff3fd 72%, #eef8fe 100%);
  flex: 1;
  max-height: 50svh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0;
  -webkit-overflow-scrolling: touch;
}

/* Ligne de bulle : alignement gauche (autres) ou droite (moi) */
.bubble-row {
  display: flex;
  width: 100%;
  justify-content: flex-start;
  margin-bottom: 3px;
}

.bubble-row--me {
  justify-content: flex-end;
}

.bubble-row--tail {
  margin-bottom: 14px;
}

/* Bulle : style Messages (coins asymétriques, sans bordure) */
.bubble {
  max-width: min(75%, 26rem);
  padding: 0.45rem 0.75rem 0.35rem;
  border: none;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.15rem;
}

.bubble:not(.bubble--me) {
  background: var(--im-received);
  color: var(--im-received-text);
  border-radius: 18px 18px 18px 5px;
}

.bubble--me {
  align-items: flex-end;
  background: var(--im-sent);
  color: var(--im-sent-text);
  border-radius: 18px 18px 5px 18px;
}

.bubble__sender {
  display: block;
  font-size: 0.68rem;
  font-weight: 500;
  color: var(--im-sender);
  letter-spacing: 0.01em;
  margin-bottom: 1px;
}

.bubble__text {
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.35;
  letter-spacing: -0.01em;
  word-break: break-word;
  white-space: pre-wrap;
}

.bubble:not(.bubble--me) .bubble__text {
  color: var(--im-received-text);
}

.bubble--me .bubble__text {
  color: var(--im-sent-text);
}

.bubble__time {
  align-self: flex-end;
  font-size: 0.65rem;
  font-weight: 500;
  margin-top: 1px;
  letter-spacing: 0.02em;
  color: var(--im-time-received);
}

.bubble__time--me {
  color: var(--im-time-sent);
}

/* Formulaire : champ pill + bouton rond envoyer */
.composer {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.35rem 0.4rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: 22px;
  box-shadow: 0 2px 10px var(--shadow-soft);
}

.composer__field {
  flex: 1;
  min-width: 0;
}

.input--pill {
  border: none;
  background: transparent;
  border-radius: 999px;
  padding: 0.5rem 0.65rem;
}

.input--pill:focus-visible {
  outline: none;
  box-shadow: none;
}

.composer:focus-within {
  border-color: var(--c-accent);
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.2);
}

.btn--send {
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: var(--im-sent);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s ease, opacity 0.15s ease, background 0.15s ease;
}

.btn--send:not(:disabled):hover {
  background: #0066d6;
  transform: scale(1.05);
}

.btn--send:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  background: var(--im-received);
  color: var(--im-time-received);
}

.btn__send-icon {
  width: 1.1rem;
  height: 1.1rem;
  margin-left: 2px;
}

.composer__note {
  margin: 0;
  font-size: 0.82rem;
  color: var(--c-muted);
}

/* Surcharge des variables + fond de la liste en mode sombre système */
@media (prefers-color-scheme: dark) {
  .siochat {
    --c-page: #020617;
    --c-surface: #0f172a;
    --c-border: #1e3a5f;
    --c-accent: #38bdf8;
    --c-accent-hover: #7dd3fc;
    --c-muted: #94a3b8;
    --c-heading: #f1f5f9;
    --c-ghost-hover: rgba(56, 189, 248, 0.12);
    --shadow-soft: rgba(0, 0, 0, 0.35);
    --im-received: #3a3a3c;
    --im-received-text: #f2f2f7;
    --im-sent: #0a84ff;
    --im-sent-text: #fff;
    --im-time-received: rgba(235, 235, 245, 0.45);
    --im-time-sent: rgba(255, 255, 255, 0.72);
    --im-sender: #98989d;
  }

  .chat__messages {
    border-color: rgba(56, 189, 248, 0.22);
    background:
      radial-gradient(ellipse 100% 100% at 0% 0%, rgba(56, 189, 248, 0.14), transparent 55%),
      radial-gradient(ellipse 80% 90% at 100% 100%, rgba(14, 165, 233, 0.12), transparent 48%),
      linear-gradient(168deg, #0a1628 0%, #0f2847 38%, #143356 70%, #1a3d63 100%);
  }

  .btn--send:not(:disabled):hover {
    background: #409cff;
  }

  .btn--send:disabled {
    background: #3a3a3c;
    color: var(--im-time-received);
  }

  .composer:focus-within {
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.25);
  }
}
</style>
