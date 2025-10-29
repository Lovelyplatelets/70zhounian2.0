import { ensureLogin } from './services/auth';
import { config } from './config';

interface GlobalData {
  token?: string;
}

App<IAppOption>({
  globalData: {} as GlobalData,

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或更高版本的基础库以使用云能力');
      return;
    }

    wx.cloud.init({
      env: config.envId,
      traceUser: true,
    });

    ensureLogin()
      .then((token) => {
        this.globalData.token = token;
        console.info(`[app] login success, mode=${config.mode}`);
      })
      .catch((err) => {
        console.error('[app] login failed', err);
      });
  },
});
