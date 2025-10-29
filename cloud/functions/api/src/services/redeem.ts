import type { RequestContext } from '../types';
import { badRequest, forbidden, notFound } from '../utils/errors';

export async function verifyVoucher(ctx: RequestContext) {
  const { code } = ctx.body;
  if (!code) {
    throw badRequest('缺少券码');
  }
  const { data } = await ctx.db.collection('vouchers').where({ code }).get();
  if (!data.length) {
    throw notFound('券码不存在');
  }
  return data[0];
}

export async function confirmVoucher(ctx: RequestContext) {
  if (!ctx.user || !ctx.user.roles.includes('redeemer')) {
    throw forbidden('仅核销员可操作');
  }
  const { code } = ctx.body;
  if (!code) {
    throw badRequest('缺少券码');
  }
  const voucherColl = ctx.db.collection('vouchers');
  const { data } = await voucherColl.where({ code }).get();
  if (!data.length) {
    throw notFound('券码不存在');
  }
  const voucher = data[0];
  if (voucher.status === 'redeemed') {
    throw badRequest('券已核销');
  }
  await voucherColl.doc(voucher._id).update({
    status: 'redeemed',
    redeemedAt: Date.now(),
    redeemedBy: ctx.user.id,
  });
  await ctx.db.collection('rewards_inventory').where({ level: voucher.level }).update({
    reserved: ctx.db.command.inc(-1),
    redeemed: ctx.db.command.inc(1),
  });
  return {
    code,
    status: 'redeemed',
    redeemedAt: Date.now(),
  };
}
