import { createRouter, createWebHistory } from 'vue-router'
import { hasPseudo } from '../session.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: () => (hasPseudo() ? '/chat' : '/login'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      beforeEnter(to, _from, next) {
        const stayOnLogin =
          to.query.from === 'disconnect' || to.query.change === 'pseudo'
        if (hasPseudo() && !stayOnLogin) next({ name: 'chat' })
        else next()
      },
    },
    {
      path: '/chat',
      name: 'chat',
      component: () => import('../views/ChatView.vue'),
      beforeEnter(_to, _from, next) {
        if (!hasPseudo()) next({ name: 'login', query: { redirect: '/chat' } })
        else next()
      },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router
