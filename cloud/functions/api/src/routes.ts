import { login, adminLogin } from './services/auth'
import { getProgress, listVouchers } from './services/progress'
import { listRecentCheckins, submitCheckinRecord, listPendingCheckins, updateCheckinStatus } from './services/checkin'
import { parsePayload } from './services/qrcode'
import { synthesizeL1Vouchers } from './services/synthesizer'
import { confirmVoucher, verifyVoucher } from './services/redeem'
import { listLines, listInventory, upsertLine } from './services/ops'
import { badRequest, forbidden } from './utils/errors'
import type { Route } from './types'

export const routes: Route[] = [
  { method: 'POST', pattern: /^\/auth\/login$/, handler: login, auth: false },
  { method: 'POST', pattern: /^\/auth\/adminLogin$/, handler: adminLogin, auth: false },
  { method: 'GET', pattern: /^\/progress$/, handler: getProgress, auth: true },
  { method: 'GET', pattern: /^\/vouchers$/, handler: async (ctx) => ({ vouchers: await listVouchers(ctx) }), auth: true },
  {
    method: 'GET',
    pattern: /^\/checkins\/recent$/,
    handler: async (ctx) => ({ items: await listRecentCheckins(ctx) }),
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/qrcode\/resolve$/,
    handler: async (ctx) => parsePayload(ctx.body.payload),
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/checkin\/submit$/,
    handler: async (ctx) => {
      const { lineId, checkpointId } = ctx.body
      if (!lineId || !checkpointId) {
        throw badRequest('缺少线路或打卡点')
      }
      const payload = {
        activityId: process.env.ACTIVITY_ID || 'ZHOUNIAN70',
        lineId,
        checkpointId,
      }
      const record = await submitCheckinRecord(ctx, payload)
      return { checkinId: record._id, status: record.status }
    },
    auth: true,
  },
  {
    method: 'GET',
    pattern: /^\/audit\/checkins$/,
    handler: async (ctx) => {
      ensureRole(ctx.user?.roles, 'auditor')
      return { items: await listPendingCheckins(ctx) }
    },
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/audit\/([^/]+)\/(pass|reject)$/,
    handler: async (ctx) => {
      ensureRole(ctx.user?.roles, 'auditor')
      const match = ctx.params.match as RegExpExecArray | null
      if (!match) {
        throw badRequest('路径解析失败')
      }
      const [, checkinId, action] = match
      const result = await updateCheckinStatus(ctx, checkinId, action === 'pass' ? 'approved' : 'rejected', ctx.user!.id)
      if (action === 'pass') {
        await ctx.db.collection('tickets').add({
          _id: result._id,
          userId: result.userId,
          lineId: result.lineId,
          checkpointId: result.checkpointId,
          status: 'active',
          issuedAt: Date.now(),
        })
        await synthesizeL1Vouchers(ctx, result.userId)
      }
      return { ok: true }
    },
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/voucher\/synthesize$/,
    handler: async (ctx) => {
      ensureRole(ctx.user?.roles, 'ops')
      const { userId } = ctx.body
      if (!userId) {
        throw badRequest('缺少用户')
      }
      const vouchers = await synthesizeL1Vouchers(ctx, userId)
      return { vouchers }
    },
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/redeem\/verify$/,
    handler: async (ctx) => verifyVoucher(ctx),
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/redeem\/confirm$/,
    handler: async (ctx) => confirmVoucher(ctx),
    auth: true,
  },
  {
    method: 'GET',
    pattern: /^\/ops\/lines$/,
    handler: async (ctx) => ({ items: await listLines(ctx) }),
    auth: true,
  },
  {
    method: 'POST',
    pattern: /^\/ops\/lines$/,
    handler: async (ctx) => upsertLine(ctx),
    auth: true,
  },
  {
    method: 'GET',
    pattern: /^\/ops\/inventory$/,
    handler: async (ctx) => ({ items: await listInventory(ctx) }),
    auth: true,
  },
]

function ensureRole(roles: string[] | undefined, required: string) {
  if (!roles || !roles.includes(required)) {
    throw forbidden(`需要 ${required} 权限`)
  }
}
