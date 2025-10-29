"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitCheckinRecord = submitCheckinRecord;
exports.listRecentCheckins = listRecentCheckins;
exports.listPendingCheckins = listPendingCheckins;
exports.updateCheckinStatus = updateCheckinStatus;
const uuid_1 = require("uuid");
const errors_1 = require("../utils/errors");
const CHECKIN_COLLECTION = 'checkins';
async function submitCheckinRecord(ctx, payload) {
    const { mediaKey } = ctx.body;
    if (!mediaKey) {
        throw (0, errors_1.badRequest)('缺少媒体文件');
    }
    if (!ctx.user) {
        throw (0, errors_1.forbidden)('未登录');
    }
    const dayKey = getDayKey(new Date());
    const collection = ctx.db.collection(CHECKIN_COLLECTION);
    const duplicate = await collection
        .where({
        userId: ctx.user.id,
        lineId: payload.lineId,
        dayKey,
    })
        .get();
    if (duplicate.data.length) {
        throw (0, errors_1.badRequest)('今日同线路已打卡');
    }
    const doc = {
        _id: (0, uuid_1.v4)(),
        userId: ctx.user.id,
        lineId: payload.lineId,
        checkpointId: payload.checkpointId,
        mediaKey,
        activityId: payload.activityId,
        status: 'submitted',
        createdAt: Date.now(),
        dayKey,
    };
    await collection.add(doc);
    return doc;
}
async function listRecentCheckins(ctx, limit = 5) {
    if (!ctx.user) {
        throw (0, errors_1.forbidden)();
    }
    const { data } = await ctx.db
        .collection(CHECKIN_COLLECTION)
        .where({ userId: ctx.user.id })
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
    return data;
}
async function listPendingCheckins(ctx, limit = 20) {
    const { data } = await ctx.db
        .collection(CHECKIN_COLLECTION)
        .where({ status: 'submitted' })
        .orderBy('createdAt', 'asc')
        .limit(limit)
        .get();
    return data;
}
async function updateCheckinStatus(ctx, checkinId, status, auditor) {
    const collection = ctx.db.collection(CHECKIN_COLLECTION);
    const record = await collection.doc(checkinId).get();
    if (!record.data.length) {
        throw (0, errors_1.notFound)('打卡记录不存在');
    }
    await collection.doc(checkinId).update({
        status,
        auditedAt: Date.now(),
        auditor,
    });
    return record.data[0];
}
function getDayKey(date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
}
