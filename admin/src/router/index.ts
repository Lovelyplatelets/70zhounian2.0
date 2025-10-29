import { createRouter, createWebHistory } from 'vue-router';
import LoginPage from '../pages/login/LoginPage.vue';
import AuditPage from '../pages/audit/AuditPage.vue';
import RedeemPage from '../pages/redeem/RedeemPage.vue';
import OpsPage from '../pages/ops/OpsPage.vue';
import { setupGuards } from './guards';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginPage },
    { path: '/', redirect: '/audit' },
    { path: '/audit', name: 'audit', component: AuditPage, meta: { roles: ['auditor'] } },
    { path: '/redeem', name: 'redeem', component: RedeemPage, meta: { roles: ['redeemer'] } },
    { path: '/ops', name: 'ops', component: OpsPage, meta: { roles: ['ops'] } },
  ],
});

setupGuards(router);

export default router;
