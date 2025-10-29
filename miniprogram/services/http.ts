import { config, isMockMode } from '../config'
import progressMock from '../mocks/progress.json'
import vouchersMock from '../mocks/vouchers.json'
import checkinsMock from '../mocks/checkins.json'
import { getToken } from './auth'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export interface RequestOptions<T = any> {
  url: string
  method?: HttpMethod
  data?: Record<string, any>
  headers?: Record<string, string>
  skipAuth?: boolean
}

interface MockHandler {
  (options: RequestOptions): Promise<any> | any
}

const mockHandlers: Record<string, MockHandler> = {
  'GET /progress': () => progressMock,
  'GET /vouchers': () => vouchersMock,
  'GET /checkins/recent': () => checkinsMock,
  'POST /auth/login': () => ({
    token: 'mock-token',
    user: {
      id: 'mock-user',
      nickName: '主题公交乘客',
      roles: ['user'],
    },
  }),
  'POST /qrcode/resolve': (options) => {
    const payload = options.data?.payload || ''
    const [activityId, lineId, checkpointId] = payload.split('|')
    return {
      activityId,
      lineId: lineId || 'line-1',
      checkpointId: checkpointId || 'cp-1',
      validUntil: Date.now() + 5 * 60 * 1000,
      nonce: 'mock-nonce',
    }
  },
  'POST /checkin/submit': () => ({
    checkinId: `mock-${Date.now()}`,
    status: 'submitted',
    submittedAt: Date.now(),
  }),
  'POST /upload/presign': () => ({
    uploadUrl: 'https://mock-upload',
    fields: {},
    cosKey: `mock/${Date.now()}.jpg`,
  }),
}

export function request<T>(options: RequestOptions): Promise<T> {
  if (isMockMode) {
    return mockRequest<T>(options)
  }

  return realRequest<T>(options)
}

async function mockRequest<T>(options: RequestOptions): Promise<T> {
  const key = `${options.method || 'GET'} ${options.url}`
  const handler = mockHandlers[key]

  await sleep(config.mockLatency)

  if (handler) {
    return handler(options) as T
  }

  console.warn('[mock] 未命中 mock handler', key)
  return {} as T
}

function sleep(duration: number) {
  return new Promise((resolve) => setTimeout(resolve, duration))
}

function realRequest<T>(options: RequestOptions) {
  const token = options.skipAuth ? undefined : getToken()
  return new Promise<T>((resolve, reject) => {
    wx.request({
      url: `${config.apiBaseUrl}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
        } else {
          handleError(res)
          reject(res)
        }
      },
      fail(err) {
        wx.showToast({
          title: '网络异常',
          icon: 'none',
        })
        reject(err)
      },
    })
  })
}

function handleError(res: WechatMiniprogram.RequestSuccessCallbackResult) {
  const message =
    (res.data as { message?: string })?.message || `请求失败（${res.statusCode}）`
  wx.showToast({
    title: message,
    icon: 'none',
    duration: 2000,
  })
}
