export function chooseSingleImage(): Promise<WechatMiniprogram.ChooseMediaSuccessCallbackResult> {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: resolve,
      fail: reject,
    });
  });
}

export function compressImage(tempFilePath: string, quality = 60) {
  return new Promise<WechatMiniprogram.CompressImageSuccessCallbackResult>((resolve, reject) => {
    wx.compressImage({
      src: tempFilePath,
      quality,
      success: resolve,
      fail: reject,
    });
  });
}

export function formatFileSize(sizeBytes: number) {
  if (!sizeBytes) {
    return '0KB';
  }
  const kb = sizeBytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)}KB`;
  }
  return `${(kb / 1024).toFixed(1)}MB`;
}
