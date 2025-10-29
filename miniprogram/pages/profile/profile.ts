import { getUser } from '../../store/user';
import { getProgress, type ProgressResponse } from '../../services/api';
import { getProgressState, setProgress } from '../../store/tickets';

interface ProfileState {
  userName: string;
  userId: string;
  stats: {
    totalTickets: number;
    lines: number;
    streakDays: number;
  };
  rules: string[];
}

Page<ProfileState>({
  data: {
    userName: '主题公交乘客',
    userId: '未知',
    stats: {
      totalTickets: 0,
      lines: 0,
      streakDays: 0,
    },
    rules: [
      '不同线路需在对应站点打卡',
      '审核时间 1-3 个工作日',
      '兑换礼遇后 10 日内完成核销',
      '活动最终解释权归主办方所有',
    ],
  },

  onShow() {
    const profile = getUser();
    if (profile) {
      this.setData({
        userName: profile.nickName || '主题公交乘客',
        userId: profile.id,
      });
    }

    const cached = getProgressState();
    if (cached) {
      this.setData(renderStats(cached));
    }
    this.fetchProgress();
  },

  async fetchProgress() {
    try {
      const result = await getProgress();
      setProgress(result);
      this.setData(renderStats(result));
    } catch (error) {
      console.error('[profile] fetch progress failed', error);
    }
  },

  handleMenuTap(event: WechatMiniprogram.TouchEvent) {
    const { action } = event.currentTarget.dataset as { action: string };
    wx.showToast({
      title: `${action} 敬请期待`,
      icon: 'none',
    });
  },
});

function renderStats(progress: ProgressResponse) {
  return {
    stats: {
      totalTickets: progress.summary.totalTickets,
      lines: progress.summary.distinctLines,
      streakDays: progress.summary.streakDays,
    },
  };
}
