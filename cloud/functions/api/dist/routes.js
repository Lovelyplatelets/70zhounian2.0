"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const auth_1 = require("./services/auth");
const progress_1 = require("./services/progress");
const checkin_1 = require("./services/checkin");
const qrcode_1 = require("./services/qrcode");
const synthesizer_1 = require("./services/synthesizer");
const redeem_1 = require("./services/redeem");
const ops_1 = require("./services/ops");
const errors_1 = require("./utils/errors");
exports.routes = [
    { method: 'POST', pattern: /^\/auth\/login$/, handler: auth_1.login, auth: false },
    { method: 'POST', pattern: /^\/auth\/adminLogin$/, handler: auth_1.adminLogin, auth: false },
    { method: 'GET', pattern: /^\/progress$/, handler: progress_1.getProgress, auth: true },
    { method: 'GET', pattern: /^\/vouchers$/, handler: async (ctx) => ({ vouchers: await (0, progress_1.listVouchers)(ctx) }), auth: true },
    {
        method: 'GET',
        pattern: /^\/checkins\/recent$/,
        handler: async (ctx) => ({ items: await (0, checkin_1.listRecentCheckins)(ctx) }),
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/qrcode\/resolve$/,
        handler: async (ctx) => (0, qrcode_1.parsePayload)(ctx.body.payload),
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/checkin\/submit$/,
        handler: async (ctx) => {
            const { lineId, checkpointId } = ctx.body;
            if (!lineId || !checkpointId) {
                throw (0, errors_1.badRequest)('ȱ����·��򿨵�');
            }
            const payload = {
                activityId: process.env.ACTIVITY_ID || 'ZHOUNIAN70',
                lineId,
                checkpointId,
            };
            const record = await (0, checkin_1.submitCheckinRecord)(ctx, payload);
            return { checkinId: record._id, status: record.status };
        },
        auth: true,
    },
    {
        method: 'GET',
        pattern: /^\/audit\/checkins$/,
        handler: async (ctx) => {
            var _a;
            ensureRole((_a = ctx.user) === null || _a === void 0 ? void 0 : _a.roles, 'auditor');
            return { items: await (0, checkin_1.listPendingCheckins)(ctx) };
        },
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/audit\/([^/]+)\/(pass|reject)$/,
        handler: async (ctx) => {
            var _a;
            ensureRole((_a = ctx.user) === null || _a === void 0 ? void 0 : _a.roles, 'auditor');
            const match = ctx.params.match;
            if (!match) {
                throw (0, errors_1.badRequest)('·������ʧ��');
            }
            const [, checkinId, action] = match;
            const result = await (0, checkin_1.updateCheckinStatus)(ctx, checkinId, action === 'pass' ? 'approved' : 'rejected', ctx.user.id);
            if (action === 'pass') {
                await ctx.db.collection('tickets').add({
                    _id: result._id,
                    userId: result.userId,
                    lineId: result.lineId,
                    checkpointId: result.checkpointId,
                    status: 'active',
                    issuedAt: Date.now(),
                });
                await (0, synthesizer_1.synthesizeL1Vouchers)(ctx, result.userId);
            }
            return { ok: true };
        },
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/voucher\/synthesize$/,
        handler: async (ctx) => {
            var _a;
            ensureRole((_a = ctx.user) === null || _a === void 0 ? void 0 : _a.roles, 'ops');
            const { userId } = ctx.body;
            if (!userId) {
                throw (0, errors_1.badRequest)('ȱ���û�');
            }
            const vouchers = await (0, synthesizer_1.synthesizeL1Vouchers)(ctx, userId);
            return { vouchers };
        },
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/redeem\/verify$/,
        handler: async (ctx) => (0, redeem_1.verifyVoucher)(ctx),
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/redeem\/confirm$/,
        handler: async (ctx) => (0, redeem_1.confirmVoucher)(ctx),
        auth: true,
    },
    {
        method: 'GET',
        pattern: /^\/ops\/lines$/,
        handler: async (ctx) => ({ items: await (0, ops_1.listLines)(ctx) }),
        auth: true,
    },
    {
        method: 'POST',
        pattern: /^\/ops\/lines$/,
        handler: async (ctx) => (0, ops_1.upsertLine)(ctx),
        auth: true,
    },
    {
        method: 'GET',
        pattern: /^\/ops\/inventory$/,
        handler: async (ctx) => ({ items: await (0, ops_1.listInventory)(ctx) }),
        auth: true,
    },
];
function ensureRole(roles, required) {
    if (!roles || !roles.includes(required)) {
        throw (0, errors_1.forbidden)(`��Ҫ ${required} Ȩ��`);
    }
}
