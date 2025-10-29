import { getProgress, getVouchers, type Voucher, type ProgressResponse } from "../../services/api";
import { getProgressState, setProgress, getVouchersState, setVouchers } from "../../store/tickets";
import { formatDate } from "../../utils/time";

interface RewardCard {
  level: Voucher["level"];
  title: string;
  requirement: string;
  current: number;
  total: number;
  disabled: boolean;
}

interface VoucherView extends Voucher {
  issuedDate: string;
  statusText: string;
}

Page({
  data: {
    rewards: [] as RewardCard[],
    vouchers: [] as VoucherView[],
  },

  onShow() {
    const progress = getProgressState();
    if (progress) {
      this.setData({ rewards: buildRewards(progress) });
    }

    const vouchers = getVouchersState();
    if (vouchers.length) {
      this.setData({ vouchers: vouchers.map(mapVoucher) });
    }

    this.loadData();
  },

  async loadData() {
    try {
      const [progressRes, vouchersRes] = await Promise.all([getProgress(), getVouchers()]);
      setProgress(progressRes);
      setVouchers(vouchersRes.vouchers);
      this.setData({
        rewards: buildRewards(progressRes),
        vouchers: vouchersRes.vouchers.map(mapVoucher),
      });
    } catch (error) {
      console.error("[redeem] load data failed", error);
    }
  },

  handleRedeemTap(event: WechatMiniprogram.TouchEvent) {
    const { level, disabled } = event.currentTarget.dataset as { level: Voucher["level"]; disabled: boolean };
    if (disabled) {
      wx.showToast({ title: "收集未完成", icon: "none" });
      return;
    }
    wx.showToast({ title: `${level} 礼遇已开放`, icon: "none" });
  },
});

function buildRewards(progress: ProgressResponse): RewardCard[] {
  return [
    { level: "L1", title: "初级礼遇", requirement: "集齐 7 张", current: progress.progress.basic.current, total: progress.progress.basic.total },
    { level: "L2", title: "中级礼遇", requirement: "集齐 17 张", current: progress.progress.middle.current, total: progress.progress.middle.total },
    { level: "L3", title: "高级礼遇", requirement: "集齐 70 张", current: progress.progress.advanced.current, total: progress.progress.advanced.total },
  ].map((item) => ({ ...item, disabled: item.current < item.total }));
}

function mapVoucher(voucher: Voucher): VoucherView {
  return {
    ...voucher,
    issuedDate: formatDate(voucher.issuedAt),
    statusText: voucher.status === "redeemed" ? "已核销" : voucher.status === "expired" ? "已过期" : "可用",
  };
}
