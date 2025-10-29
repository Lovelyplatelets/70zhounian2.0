import cloudbase from '@cloudbase/node-sdk';

type CloudBaseApp = ReturnType<typeof cloudbase.init>;

let app: CloudBaseApp | null = null;

export function initCloud(): CloudBaseApp {
  if (!app) {
    app = cloudbase.init({
      env: process.env.TCB_ENV || process.env.SCF_NAMESPACE,
    });
  }
  return app;
}

export function getDb() {
  return initCloud().database();
}
