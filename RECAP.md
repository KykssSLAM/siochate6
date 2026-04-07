# SIOCHAT — Récapitulatif du projet

Documentation du dépôt **`siochate6`** : structure, fichiers, définitions et flux de données.

---

## 1. Vue d’ensemble

Le dossier **`siochate6`** contient **deux applications npm distinctes** :

| Dossier       | Rôle | Technologies |
|---------------|------|----------------|
| **`serveur/`** | Serveur **Node.js** : WebSockets via **Socket.IO** | Express, `http`, `socket.io`, `cors` |
| **`app/`**     | Interface **Vue 3** (SPA), bundler **Vite** | Vue 3, Vue Router, `socket.io-client` |

À la racine, **`package.json`** fournit des **raccourcis** (`npm run dev`, `npm run server`, etc.) vers ces deux dossiers.

**À lancer en parallèle :**

- **`npm run server`** → port **3001** (Socket.IO + HTTP Express).
- **`npm run dev`** ou **`npm run client`** → Vite, port **5173** (interface web).

---

## 2. Définitions

- **SPA (Single Page Application)** : une seule page HTML ; la navigation se fait côté client (Vue Router) sans recharger toute la page à chaque action.
- **WebSocket / Socket.IO** : communication **temps réel** client ↔ serveur. Événement métier : **`chat message`** (comme dans le TP SIOCHAT).
- **`socket.id`** : identifiant unique Socket.IO pour **chaque connexion** (peut changer après reconnexion).
- **`localStorage`** : stockage navigateur, **par site** ; persistant. Utilisé pour le **pseudo** et l’**historique** des messages.
- **`import.meta.env` (Vite)** : variables d’environnement au build, ex. **`VITE_SOCKET_URL`** pour forcer l’URL du serveur Socket.IO.
- **`autoConnect: false`** : la connexion Socket.IO n’est pas lancée à l’import du module ; elle est déclenchée dans **`ChatView`** avec **`socket.connect()`**.

---

## 3. Arborescence utile (sources)

```text
siochate6/
├── package.json              # Scripts racine (dev, server, install:all, …)
├── RECAP.md                  # Ce fichier
├── serveur/
│   ├── package.json
│   └── serveur.js            # Serveur HTTP + Socket.IO
└── app/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.js           # Entrée Vue + router
        ├── App.vue           # Shell : <RouterView />
        ├── style.css         # Styles globaux
        ├── session.js        # Pseudo (localStorage)
        ├── chatHistory.js    # Historique messages (localStorage)
        ├── router/
        │   └── index.js      # Routes /login, /chat
        ├── socket/
        │   └── socketconnect.js  # Client Socket.IO
        └── views/
            ├── LoginView.vue
            └── ChatView.vue
```

---

## 4. Serveur — `serveur/serveur.js`

| Élément | Description |
|---------|-------------|
| **Express + `http.createServer`** | Serveur HTTP sous-jacent. |
| **CORS** | Autorise les origines du front (autre port / autre hôte). |
| **`Server` (socket.io)** | Même processus HTTP ; options CORS alignées. |
| **`GET /health`** | Réponse JSON `{ ok: true }` pour test rapide. |
| **`io.on("connection", …)`** | Nouveau client : log **`socket.id`**, écoute **`disconnect`** et **`chat message`**. |
| **`chat message`** | Le serveur reçoit `msg`, construit `{ id: socket.id, message, ts }`, diffuse avec **`io.emit("chat message", payload)`** à **tous** les clients. |
| **`listen(PORT, "0.0.0.0")`** | Écoute sur toutes les interfaces (localhost + LAN). **`PORT`** défaut : **3001** (ou `process.env.PORT`). |

**Scripts** (`serveur/package.json`) : **`npm start`** / **`npm run dev`** → `node serveur.js`.

---

## 5. Client Vue

### `app/index.html`

Point d’entrée HTML : `#app` + chargement du module **`/src/main.js`**.

### `app/src/main.js`

- `createApp(App)`
- `.use(router)`
- `.mount('#app')`
- import des styles globaux

### `app/src/App.vue`

Contient uniquement **`<RouterView />`** : aucune page métier ici.

### `app/src/style.css`

Variables CSS, thème clair/sombre, base typographique.

### `app/vite.config.js`

- Serveur dev : **`host: '0.0.0.0'`**, port **5173**, **`allowedHosts: true`**
- **`preview`** : hôte **`0.0.0.0`**, port **4173** (test du build)

---

## 6. Routage — `app/src/router/index.js`

- **`createWebHistory`** : URLs sans hash (`/login`, `/chat`).
- **`/`** → redirection vers **`/chat`** si pseudo présent, sinon **`/login`**.
- **`/login`** → `LoginView` ; **`beforeEnter`** : si pseudo déjà défini **sauf** `?from=disconnect` ou `?change=pseudo` → redirection **`/chat`**.
- **`/chat`** → `ChatView` ; sans pseudo → **`/login`** avec `redirect=/chat`.
- Route **catch-all** → **`/`**.

---

## 7. Session — `app/src/session.js`

| Fonction | Rôle |
|----------|------|
| `PSEUDO_KEY` | Clé `localStorage` du pseudo |
| `getPseudo()` | Lecture + trim |
| `setPseudo(value)` | Enregistrement si chaîne non vide après trim |
| `clearPseudo()` | Suppression (ex. changement de pseudo) |
| `hasPseudo()` | Indique si un pseudo est stocké |

---

## 8. Historique — `app/src/chatHistory.js`

- Clé **`siochat_messages`** dans **`localStorage`**.
- Tableau d’objets **`{ id, message, ts }`**, normalisé et plafonné (**500** derniers).
- **`loadChatHistory()`** / **`saveChatHistory(messages)`**.

---

## 9. Socket client — `app/src/socket/socketconnect.js`

- **`getSocketUrl()`** :
  - priorité à **`VITE_SOCKET_URL`** si défini ;
  - sinon : **`hostname`** de la page + port **3001** (même machine / même LAN) ;
  - sinon fallback **`http://localhost:3001`**.
- **`socket = io(url, { transports: ['websocket','polling'], autoConnect: false })`** — instance unique exportée.

---

## 10. Vues

### `LoginView.vue`

- Saisie du pseudo, validation, **`setPseudo`**, navigation vers **`/chat`** (ou **`redirect`** en query).
- Cas **`from=disconnect`** : bandeau + pas de redirection automatique vers le chat si logique router/redirect.

### `ChatView.vue`

- **`messages`** : init depuis **`loadChatHistory()`** ; **`watch`** → **`saveChatHistory`**.
- Socket : écouteurs au **`onMounted`**, puis **`socket.connect()`** si besoin.
- **`sendMessage`** : **`socket.emit('chat message', …)`** avec préfixe pseudo si pertinent.
- **`disconnectFromServer`** : déconnexion + route **`/login?from=disconnect`** (pseudo conservé).
- **`leaveChat`** : **`clearPseudo`** + **`/login?change=pseudo`**.
- **`onUnmounted`** : **`off`** des écouteurs + **`socket.disconnect()`**.

---

## 11. Flux de données (résumé)

1. Pseudo saisi → **`localStorage`** → accès **`/chat`**.
2. **`ChatView`** charge l’historique, ouvre Socket.IO vers **`getSocketUrl()`** (souvent `http://<hostname>:3001`).
3. Émission **`chat message`** → serveur enrichit **`id` / `ts`** → **`io.emit`** → tous les clients mettent à jour la liste → persistance via **`watch`**.

---

## 12. Commandes npm (racine `siochate6`)

| Commande | Effet |
|----------|--------|
| `npm run server` | `node serveur/serveur.js` (port 3001) |
| `npm run dev` | `npm run dev` dans **`app/`** (Vite, port 5173) |
| `npm run client` | idem client |
| `npm run install:all` | Installation des deps **`serveur`** + **`app`** |
| `npm run build:client` | `vite build` dans **`app/`** → **`app/dist/`** |

---

## 13. Fichiers dérivés (ne pas éditer à la main)

- **`node_modules/`** : dépendances installées par npm.
- **`app/dist/`** : build de production généré par **`vite build`**.

---

## 14. Variables d’environnement optionnelles (client)

Dans **`app/`**, fichier **`.env`** (préfixe **`VITE_`** obligatoire pour Vite) :

```env
VITE_SOCKET_URL=http://localhost:3001
```

Utile pour forcer une URL de serveur précise si la détection automatique ne convient pas.
