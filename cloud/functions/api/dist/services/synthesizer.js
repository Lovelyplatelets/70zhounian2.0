"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.synthesizeL1Vouchers = synthesizeL1Vouchers;
const uuid_1 = require("uuid");
async function synthesizeL1Vouchers(ctx, userId) {
    const ticketColl = ctx.db.collection('tickets');
    const { data: tickets } = await ticketColl.where({ userId, status: 'active' }).get();
    const created = [];
    while (true) {
        const distinct = pickDistinctTickets(tickets);
        if (distinct.length < 7) {
            break;
        }
        const ticketIds = distinct.map((item) => item._id);
        await ctx.db.collection('series').add({
            _id: (0, uuid_1.v4)(),
            userId,
            ticketIds,
            status: 'sealed',
            createdAt: Date.now(),
        });
        await Promise.all(ticketIds.map((id) => ticketColl.doc(id).update({ status: 'consumed', consumedAt: Date.now() })));
        const voucher = {
            _id: (0, uuid_1.v4)(),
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
function pickDistinctTickets(tickets) {
    const result = [];
    const usedLines = new Set();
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
