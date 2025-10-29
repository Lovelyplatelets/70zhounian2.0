import type { ProgressResponse, Voucher } from '../services/api';

interface TicketsState {
  progress: ProgressResponse | null;
  vouchers: Voucher[];
}

const state: TicketsState = {
  progress: null,
  vouchers: [],
};

export function setProgress(progress: ProgressResponse) {
  state.progress = progress;
}

export function getProgressState() {
  return state.progress;
}

export function setVouchers(items: Voucher[]) {
  state.vouchers = items;
}

export function getVouchersState() {
  return state.vouchers;
}
