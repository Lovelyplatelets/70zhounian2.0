import { UserProfile, getUserProfile } from '../services/auth';

interface UserState {
  profile: UserProfile | null;
}

const state: UserState = {
  profile: getUserProfile(),
};

export function setUser(profile: UserProfile) {
  state.profile = profile;
  wx.setStorageSync('ZHOUNIAN_USER', profile);
}

export function getUser() {
  if (!state.profile) {
    state.profile = getUserProfile();
  }
  return state.profile;
}
