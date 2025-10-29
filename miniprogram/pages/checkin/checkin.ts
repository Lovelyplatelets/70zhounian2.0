import { resolveQrcode, getRecentCheckins, submitCheckin, getUploadCredential } from '../../services/api';
import { parsePayload, type ParsedPayload } from '../../utils/qrcode';
import { chooseSingleImage, compressImage, formatFileSize } from '../../utils/image';
import { appendRecentCheckin, setRecentCheckins, getRecentCheckinsState } from '../../store/checkin';
import { isMockMode } from '../../config';

interface SelectedImage {
  path: string;
  sizeText: string;
}

interface PageState {
  parsedPayload: ParsedPayload | null;
  selectedImage: SelectedImage | null;
  submitting: boolean;
  recent: ReturnType<typeof getRecentCheckinsState>;
  parsingMessage: string | null;
  steps: string[];
}

Page<PageState>({
  data: {
    parsedPayload: null,
    selectedImage: null,
    submitting: false,
    recent: [],
    parsingMessage: null,
    steps: ['找到主题公交线路', '拍照或选择相册', '提交等待审核'],
  },

  onShow() {
    const cached = getRecentCheckinsState();
    if (cached.length) {
      this.setData({ recent: cached });
    }
    this.loadRecent();
  },

  async loadRecent() {
    try {
      const res = await getRecentCheckins();
      setRecentCheckins(res.items);
      this.setData({ recent: res.items });
    } catch (error) {
      console.error('[checkin] load recent failed', error);
    }
  },

  async handleScanTap() {
    try {
      const result = await wx.scanCode({ onlyFromCamera: true });
      const payload = parsePayload(result.result);
      await resolveQrcode(result.result);
      this.setData({
        parsedPayload: payload,
        parsingMessage: `线路 ${payload.lineId}  · 打卡点 ${payload.checkpointId}`,
      });
    } catch (error) {
      wx.showToast({
        title: (error as Error).message || '二维码无效',
        icon: 'none',
      });
    }
  },

  async handleChooseImage() {
    try {
      const media = await chooseSingleImage();
      const file = media.tempFiles[0];
      const compressed = await compressImage(file.tempFilePath, 70);
      this.setData({
        selectedImage: {
          path: compressed.tempFilePath,
          sizeText: formatFileSize(compressed.size),
        },
      });
    } catch (error) {
      if (error && (error as { errMsg?: string }).errMsg?.includes('cancel')) {
        return;
      }
      wx.showToast({
        title: '选择图片失败',
        icon: 'none',
      });
    }
  },

  handleRemoveImage() {
    this.setData({ selectedImage: null });
  },

  async handleSubmit() {
    if (!this.data.parsedPayload) {
      wx.showToast({ title: '请先扫码', icon: 'none' });
      return;
    }
    if (!this.data.selectedImage) {
      wx.showToast({ title: '请上传照�?, icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    try {
      const mediaKey = await uploadPhoto(this.data.selectedImage.path);
      const res = await submitCheckin(this.data.parsedPayload.lineId, this.data.parsedPayload.checkpointId, mediaKey);
      appendRecentCheckin({
        id: res.checkinId,
        lineName: this.data.parsedPayload.lineId,
        checkpointName: this.data.parsedPayload.checkpointId,
        status: 'submitted',
        submittedAt: Date.now(),
      });
      this.setData({
        selectedImage: null,
        parsedPayload: null,
        recent: getRecentCheckinsState(),
      });
      wx.showToast({
        title: '提交成功，等待审�?,
        icon: 'success',
      });
    } catch (error) {
      wx.showToast({
        title: '提交失败，请稍后再试',
        icon: 'none',
      });
      console.error('[checkin] submit error', error);
    } finally {
      this.setData({ submitting: false });
    }
  },
});

async function uploadPhoto(filePath: string) {
  if (isMockMode) {
    return `mock/${Date.now()}.jpg`;
  }

  const credential = await getUploadCredential(filePath.split('/').pop() || 'checkin.jpg', 'image/jpeg');
  await new Promise<void>((resolve, reject) => {
    wx.uploadFile({
      url: credential.uploadUrl,
      filePath,
      name: 'file',
      formData: credential.fields,
      success: () => resolve(),
      fail: reject,
    });
  });
  return credential.cosKey;
}
