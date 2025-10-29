import { defineStore } from 'pinia';
import { adminLoginApi, logoutApi } from '../services/api';
import { getToken } from '../services/http';

interface UserProfile {
  id: string;
  nickName: string;
  roles: string[];
}

interface UserState {
  token: string | null;
  profile: UserProfile | null;
}

export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    token: getToken(),
    profile: null,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },
  actions: {
    async login(account: string, password: string) {
      const data = await adminLoginApi(account, password);
      this.token = data.token;
      this.profile = data.user;
    },
    logout() {
      logoutApi();
      this.token = null;
      this.profile = null;
    },
    hasRole(required: string[]) {
      if (!this.profile) return false;
      return required.some((role) => this.profile?.roles?.includes(role));
    },
  },
});
