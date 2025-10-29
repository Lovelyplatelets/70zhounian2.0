import { v4 as uuid } from 'uuid';
import type { RequestContext } from '../types';

export async function synthesizeL1Vouchers(ctx: RequestContext, userId: string) {
  const ticketColl = ctx.db.collection('tickets');
  const { data: tickets } = await ticketColl.where({ userId, status: 'active' }).get();
  const created: any[] = [];

  while (true) {
    const distinct = pickDistinctTickets(tickets);
    if (distinct.length < 7) {
      break;
    }
    const ticketIds = distinct.map((item) => item._id);
    await ctx.db.collection('series').add({
      _id: uuid(),
      userId,
      ticketIds,
      status: 'sealed',
      createdAt: Date.now(),
    });
    await Promise.all(ticketIds.map((id) => ticketColl.doc(id).update({ status: 'consumed', consumedAt: Date.now() })));

    const voucher = {
      _id: uuid(),
      userId,
      level: 'L1',
      code: generateVoucherCode(),
      status: 'issued',
      issuedAt: Date.now(),
    };
    await ctx.db.collection('vouchers').add(voucher);
    created.push(voucher);
  }

  return created;
}

function pickDistinctTickets(tickets: any[]) {
  const result: any[] = [];
  const usedLines = new Set<string>();
  tickets.forEach((ticket) => {
    if (ticket.status !== 'active') {
      return;
    }
    if (usedLines.has(ticket.lineId)) {
      return;
    }
    usedLines.add(ticket.lineId);
    result.push(ticket);
  });
  result.forEach((ticket) => {
    const idx = tickets.findIndex((item) => item._id === ticket._id);
    if (idx > -1) {
      tickets.splice(idx, 1);
    }
  });
  return result;
}

function generateVoucherCode() {
  return `ZH${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 999)
    .toString()
    .padStart(3, '0')}`;
}
