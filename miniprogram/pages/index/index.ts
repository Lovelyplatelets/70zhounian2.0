import { getProgress, type ProgressResponse } from '../../services/api';
import { setProgress, getProgressState } from '../../store/tickets';
import { formatDate } from '../../utils/time';

interface TicketCard {
  lineId: string;
  lineName: string;
  color: string;
  collectedDate: string;
}

interface PageState {
  loading: boolean;
  lines: TicketCard[];
  summary: {
    distinctLines: number;
    totalTickets: number;
    streakDays: number;
  };
  progress: {
    basic: { current: number; total: number };
    middle: { current: number; total: number };
    advanced: { current: number; total: number };
  };
}

Page<PageState>({
  data: {
    loading: false,
    lines: [],
    summary: {
      distinctLines: 0,
      totalTickets: 0,
      streakDays: 0,
    },
    progress: {
      basic: { current: 0, total: 7 },
      middle: { current: 0, total: 17 },
      advanced: { current: 0, total: 70 },
    },
  },

  onShow() {
    const cached = getProgressState();
    if (cached) {
      this.setData(renderState(cached));
    }
    this.loadProgress();
  },

  async loadProgress() {
    this.setData({ loading: true });
    try {
      const res = await getProgress();
      setProgress(res);
      this.setData(renderState(res));
    } catch (error) {
      console.error('[index] load progress failed', error);
    } finally {
      this.setData({ loading: false });
    }
  },
});

function renderState(res: ProgressResponse): PageState {
  const lines: TicketCard[] = res.lines.map((line) => ({
    lineId: line.lineId,
    lineName: line.lineName,
    color: line.color,
    collectedDate: formatDate(line.collectedAt),
  }));

  return {
    loading: false,
    lines,
    summary: res.summary,
    progress: res.progress,
  };
}
