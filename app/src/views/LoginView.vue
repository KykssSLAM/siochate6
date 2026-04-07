<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { hasPseudo, setPseudo, getPseudo } from '../session.js'

const route = useRoute()
const router = useRouter()

const pseudo = ref(getPseudo() || '')
const error = ref('')

onMounted(() => {
  pseudo.value = getPseudo() || ''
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
  const redirect = route.query.redirect
  const path =
    typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
      ? redirect
      : '/chat'
  router.replace(path)
}
</script>

<template>
  <div class="login">
    <div class="login__card">
      <h1 class="login__title">SIOCHAT</h1>
      <p v-if="route.query.from === 'disconnect'" class="login__banner">
        Vous êtes déconnecté du serveur. Vous pouvez rejoindre le chat à nouveau :
        l’historique des messages est conservé sur cet appareil.
      </p>
      <p class="login__lead">Choisissez un pseudo pour accéder au salon.</p>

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
</template>

<style scoped>
.login {
  min-height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  box-sizing: border-box;
}

.login__card {
  width: 100%;
  max-width: 400px;
  padding: 1.5rem 1.35rem;
  border: 1px solid var(--border, #e5e4e7);
  border-radius: 16px;
  background: var(--bg, #fff);
  box-shadow: var(--shadow, 0 8px 24px rgba(0, 0, 0, 0.08));
  text-align: left;
}

.login__title {
  margin: 0 0 0.35rem;
  font-size: 1.75rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-h, #08060d);
}

.login__banner {
  margin: 0 0 1rem;
  padding: 0.65rem 0.75rem;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--text-h, #08060d);
  background: var(--accent-bg, rgba(170, 59, 255, 0.1));
  border: 1px solid var(--accent-border, rgba(170, 59, 255, 0.35));
  border-radius: 10px;
}

.login__lead {
  margin: 0 0 1.25rem;
  font-size: 0.95rem;
  color: var(--text, #6b6375);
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
  font-weight: 500;
  color: var(--text-h, #08060d);
}

.input {
  border: 1px solid var(--border, #e5e4e7);
  border-radius: 8px;
  padding: 0.6rem 0.75rem;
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

.btn {
  cursor: pointer;
  border-radius: 8px;
  padding: 0.65rem 1rem;
  font: inherit;
  font-weight: 500;
  border: 2px solid transparent;
  margin-top: 0.35rem;
  transition: border-color 0.2s;
}

.btn--primary {
  background: var(--accent-bg, rgba(170, 59, 255, 0.1));
  color: var(--accent, #aa3bff);
  border-color: var(--accent-border, rgba(170, 59, 255, 0.5));
}

.btn--primary:hover {
  border-color: var(--accent, #aa3bff);
}

@media (prefers-color-scheme: dark) {
  .login__title {
    color: var(--text-h, #f3f4f6);
  }
}
</style>
