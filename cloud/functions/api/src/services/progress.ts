import type { RequestContext } from '../types';
import { forbidden } from '../utils/errors';

export async function getProgress(ctx: RequestContext) {
  if (!ctx.user) {
    throw forbidden();
  }
  const [ticketsRes, checkinsRes] = await Promise.all([
    ctx.db.collection('tickets').where({ userId: ctx.user.id }).get(),
    ctx.db
      .collection('checkins')
      .where({ userId: ctx.user.id })
      .orderBy('createdAt', 'desc')
      .limit(30)
      .get(),
  ]);

  const lines = ticketsRes.data.map((ticket: any) => ({
    lineId: ticket.lineId,
    lineName: ticket.lineName || ticket.lineId,
    color: ticket.color || '#2563eb',
    collectedAt: ticket.issuedAt || ticket.createdAt || Date.now(),
  }));

  const distinctLines = new Set(lines.map((line: { lineId: string }) => line.lineId)).size;
  const summary = {
    distinctLines,
    totalTickets: ticketsRes.data.length,
    streakDays: Math.min(checkinsRes.data.length, 42),
  };

  return {
    lines,
    summary,
    progress: {
      basic: {
        current: Math.min(lines.length, 7),
        total: 7,
      },
      middle: {
        current: Math.min(lines.length, 17),
        total: 17,
      },
      advanced: {
        current: Math.min(lines.length, 70),
        total: 70,
      },
    },
  };
}

export async function listVouchers(ctx: RequestContext) {
  if (!ctx.user) {
    throw forbidden();
  }
  const { data } = await ctx.db
    .collection('vouchers')
    .where({ userId: ctx.user.id })
    .orderBy('issuedAt', 'desc')
    .limit(20)
    .get();
  return data;
}
