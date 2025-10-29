import type { CheckinRecord } from '../services/api';

interface CheckinState {
  recent: CheckinRecord[];
}

const state: CheckinState = {
  recent: [],
};

export function setRecentCheckins(items: CheckinRecord[]) {
  state.recent = items;
}

export function getRecentCheckinsState() {
  return state.recent;
}

export function appendRecentCheckin(record: CheckinRecord) {
  state.recent = [record, ...state.recent].slice(0, 5);
}
