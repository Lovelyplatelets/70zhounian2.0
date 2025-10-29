import type { Router, RouteLocationNormalized } from 'vue-router';
import { useUserStore } from '../store/user';

export function setupGuards(router: Router) {
  router.beforeEach((to, from, next) => {
    const store = useUserStore();
    if (to.name === 'login') {
      next();
      return;
    }
    if (!store.isAuthenticated) {
      next({ name: 'login' });
      return;
    }
    const roles = to.meta.roles as string[] | undefined;
    if (roles && !store.hasRole(roles)) {
      next(resolveFallback(from));
      return;
    }
    next();
  });
}

function resolveFallback(from: RouteLocationNormalized) {
  if (from.name && from.name !== 'login') {
    return from.fullPath;
  }
  return '/audit';
}
