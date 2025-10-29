import type { RequestContext } from '../types';
import { forbidden } from '../utils/errors';

export async function listLines(ctx: RequestContext) {
  await ensureOps(ctx);
  const { data } = await ctx.db.collection('lines').get();
  return data;
}

export async function upsertLine(ctx: RequestContext) {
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

export async function listInventory(ctx: RequestContext) {
  await ensureOps(ctx);
  const { data } = await ctx.db.collection('rewards_inventory').get();
  return data;
}

function ensureOps(ctx: RequestContext) {
  if (!ctx.user || !ctx.user.roles.includes('ops')) {
    throw forbidden('仅运维可操作');
  }
}
