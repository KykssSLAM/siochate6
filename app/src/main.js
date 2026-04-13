// Point d’entrée de l’application Vue : crée l’app, branche le routeur, monte sur #app
import { createApp } from 'vue'
// Styles globaux (hors composants)
import './style.css'
// Composant racine (layout + router-view)
import App from './App.vue'
// Configuration des routes (login, chat, etc.)
import router from './router'

// Chaîne : instancie Vue → active vue-router → attache au div #app dans index.html
createApp(App).use(router).mount('#app')
