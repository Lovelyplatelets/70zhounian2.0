import { v4 as uuid } from 'uuid';
import type { RequestContext } from '../types';
import { badRequest, forbidden, notFound } from '../utils/errors';

const CHECKIN_COLLECTION = 'checkins';

export async function submitCheckinRecord(
  ctx: RequestContext,
  payload: { activityId: string; lineId: string; checkpointId: string },
) {
  const { mediaKey } = ctx.body;
  if (!mediaKey) {
    throw badRequest('缺少媒体文件');
  }
  if (!ctx.user) {
    throw forbidden('未登录');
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
    throw badRequest('今日同线路已打卡');
  }

  const doc = {
    _id: uuid(),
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

export async function listRecentCheckins(ctx: RequestContext, limit = 5) {
  if (!ctx.user) {
    throw forbidden();
  }
  const { data } = await ctx.db
    .collection(CHECKIN_COLLECTION)
    .where({ userId: ctx.user.id })
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get();
  return data;
}

export async function listPendingCheckins(ctx: RequestContext, limit = 20) {
  const { data } = await ctx.db
    .collection(CHECKIN_COLLECTION)
    .where({ status: 'submitted' })
    .orderBy('createdAt', 'asc')
    .limit(limit)
    .get();
  return data;
}

export async function updateCheckinStatus(
  ctx: RequestContext,
  checkinId: string,
  status: 'approved' | 'rejected',
  auditor: string,
) {
  const collection = ctx.db.collection(CHECKIN_COLLECTION);
  const record = await collection.doc(checkinId).get();
  if (!record.data.length) {
    throw notFound('打卡记录不存在');
  }
  await collection.doc(checkinId).update({
    status,
    auditedAt: Date.now(),
    auditor,
  });
  return record.data[0];
}

function getDayKey(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}
