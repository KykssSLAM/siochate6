<script setup>
// ref : état réactif ; onMounted : exécuté une fois le composant affiché dans le DOM
import { ref, onMounted } from 'vue'
// route : query params (redirect, from) ; router : navigation sans rechargement
import { useRoute, useRouter } from 'vue-router'
// Stockage du pseudo dans localStorage (clé siochat_pseudo)
import { hasPseudo, setPseudo, getPseudo } from '../session.js'

const route = useRoute()
const router = useRouter()

// Valeur du champ « Pseudo », préremplie si session existante
const pseudo = ref(getPseudo() || '')
// Erreurs de formulaire (vide, trop long, refus session)
const error = ref('')

onMounted(() => {
  // Re-synchronise au cas où la session aurait changé entre deux navigations
  pseudo.value = getPseudo() || ''
  // Déjà un pseudo : redirection vers le chat sauf retour explicite après déconnexion serveur
  if (hasPseudo() && route.query.from !== 'disconnect') {
    router.replace({ name: 'chat' })
  }
})

function submit() {
  error.value = ''
  const p = pseudo.value.trim()
  if (!p) {
    error.value = 'Entrez un pseudo pour continuer.'
    return
  }
  if (p.length > 32) {
    error.value = '32 caractères maximum.'
    return
  }
  if (!setPseudo(p)) {
    error.value = 'Pseudo invalide.'
    return
  }
  // Redirection optionnelle (?redirect=/chemin) : chemins relatifs sûrs uniquement
  const redirect = route.query.redirect
  const path =
    typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
      ? redirect
      : '/chat'
  router.replace(path)
}
</script>

<template>
  <!-- Page de saisie du pseudo : accès au chat protégé par session.js -->
  <div class="login">
    <!-- Barre du haut : marque uniquement -->
    <header class="login__header">
      <span class="login__brand">
        SIO<span class="login__accent">CHAT</span>
      </span>
    </header>
    <!-- Zone centrée : carte formulaire -->
    <div class="login__wrap">
      <div class="login__card">
        <h1 class="login__title">Bienvenue</h1>
        <!-- Message contextuel après déconnexion Socket (query from=disconnect) -->
        <p v-if="route.query.from === 'disconnect'" class="login__banner">
          Vous êtes déconnecté du serveur. Vous pouvez rejoindre le chat à nouveau :
          l’historique des messages est conservé sur cet appareil.
        </p>
        <p class="login__lead">Choisissez un pseudo pour accéder au salon.</p>

        <!-- @submit.prevent : pas de rechargement HTTP ; appelle submit() -->
        <form class="login__form" @submit.prevent="submit">
          <label class="label" for="pseudo">Pseudo</label>
          <input
            id="pseudo"
            v-model="pseudo"
            class="input"
            type="text"
            maxlength="32"
            placeholder="Ex. Alex"
            autocomplete="username"
            autofocus
          />
          <p v-if="error" class="login__error" role="alert">{{ error }}</p>
          <button type="submit" class="btn btn--primary">Entrer dans le chat</button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
/*
 * Page login : plein écran, carte centrée, formulaire pseudo.
 * Variables réutilisent la même logique que ChatView ; dark via media query.
 */
/* Même palette que ChatView (landing GSH : #F0F9FF, #0284C7, #BAE6FD) */
.login {
  --c-page: #f0f9ff;
  --c-surface: #fff;
  --c-border: #bae6fd;
  --c-accent: #0284c7;
  --c-accent-hover: #0369a1;
  --c-muted: #64748b;
  --c-heading: #0f172a;
  --c-sky-soft: #e0f2fe;
  --c-sky-border: #7dd3fc;
  --shadow-soft: rgba(15, 23, 42, 0.06);

  min-height: 100svh;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  background: var(--c-page);
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}

/* Bandeau marque en haut */
.login__header {
  padding: 1rem 1.25rem;
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-border);
}

.login__brand {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--c-heading);
}

.login__accent {
  color: var(--c-accent);
}

/* Flex pour centrer verticalement la carte sur le reste de la hauteur */
.login__wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem 1rem;
}

.login__card {
  width: 100%;
  max-width: 400px;
  padding: 1.5rem 1.35rem;
  border: 1px solid var(--c-border);
  border-radius: 16px;
  background: var(--c-surface);
  box-shadow: 0 8px 24px var(--shadow-soft);
  text-align: left;
}

.login__title {
  margin: 0 0 1rem;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-heading);
}

.login__banner {
  margin: 0 0 1rem;
  padding: 0.65rem 0.75rem;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--c-heading);
  background: var(--c-sky-soft);
  border: 1px solid var(--c-sky-border);
  border-radius: 10px;
}

.login__lead {
  margin: 0 0 1.25rem;
  font-size: 0.95rem;
  color: var(--c-muted);
  line-height: 1.45;
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.login__error {
  margin: 0;
  font-size: 0.88rem;
  color: #b91c1c;
}

.label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--c-heading);
}

.input {
  border: 1px solid var(--c-border);
  border-radius: 8px;
  padding: 0.6rem 0.75rem;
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

.btn {
  cursor: pointer;
  border-radius: 8px;
  padding: 0.65rem 1rem;
  font: inherit;
  font-weight: 600;
  border: 2px solid var(--c-accent);
  margin-top: 0.35rem;
  transition: background 0.2s, border-color 0.2s;
}

.btn--primary {
  background: var(--c-accent);
  color: #fff;
  border-color: var(--c-accent);
}

.btn--primary:hover {
  background: var(--c-accent-hover);
  border-color: var(--c-accent-hover);
}

/* Thème sombre : nouvelles valeurs de variables uniquement */
@media (prefers-color-scheme: dark) {
  .login {
    --c-page: #020617;
    --c-surface: #0f172a;
    --c-border: #1e3a5f;
    --c-accent: #38bdf8;
    --c-accent-hover: #7dd3fc;
    --c-muted: #94a3b8;
    --c-heading: #f1f5f9;
    --c-sky-soft: #172554;
    --c-sky-border: rgba(56, 189, 248, 0.45);
    --shadow-soft: rgba(0, 0, 0, 0.35);
  }
}
</style>
