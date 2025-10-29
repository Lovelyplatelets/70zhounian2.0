export type RunMode = 'mock' | 'live';

const envId = 'zhounian-8gwpmgtkb16bba0a';

export const config = {
  envId,
  activityId: 'ZHOUNIAN70',
  uploadPrefix: 'checkins/',
  apiBaseUrl: 'https://service-zhounian-8gwpmgtkb16bba0a.tcloudbaseapp.com/api',
  mode: 'mock' as RunMode,
  mockLatency: 320,
};

export const isMockMode = config.mode === 'mock';
