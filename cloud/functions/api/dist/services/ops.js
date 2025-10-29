"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listLines = listLines;
exports.upsertLine = upsertLine;
exports.listInventory = listInventory;
const errors_1 = require("../utils/errors");
async function listLines(ctx) {
    await ensureOps(ctx);
    const { data } = await ctx.db.collection('lines').get();
    return data;
}
async function upsertLine(ctx) {
    await ensureOps(ctx);
    const { _id, name, checkpoints } = ctx.body;
    if (_id) {
        await ctx.db.collection('lines').doc(_id).update({ name, checkpoints });
        return { _id };
    }
    const result = await ctx.db.collection('lines').add({
        name,
        checkpoints,
        createdAt: Date.now(),
    });
    return result;
}
async function listInventory(ctx) {
    await ensureOps(ctx);
    const { data } = await ctx.db.collection('rewards_inventory').get();
    return data;
}
function ensureOps(ctx) {
    if (!ctx.user || !ctx.user.roles.includes('ops')) {
        throw (0, errors_1.forbidden)('仅运维可操作');
    }
}
