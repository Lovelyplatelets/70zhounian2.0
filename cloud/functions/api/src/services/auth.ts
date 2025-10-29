import jwt, { JwtPayload } from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import type { AuthUser, RequestContext } from '../types';
import { badRequest, unauthorized } from '../utils/errors';

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-secret';
const TOKEN_TTL = Number(process.env.TOKEN_TTL || 86400);

export async function login(ctx: RequestContext) {
  const { code, mockOpenId } = ctx.body;
  if (!code && !mockOpenId) {
    throw badRequest('missing login credential');
  }

  const openId = await resolveOpenId(code, mockOpenId);
  const users = ctx.db.collection('users');
  const { data } = await users.doc(openId).get();
  let profile = data?.[0];

  if (!profile) {
    const nickName = `Passenger${openId.slice(-4)}`;
    await users.add({
      _id: openId,
      nickName,
      roles: ['user'],
      createdAt: Date.now(),
    });
    profile = { _id: openId, nickName, roles: ['user'] };
  }

  const roles: string[] = profile.roles || ['user'];
  const token = signToken({ id: openId, roles });

  return {
    token,
    user: {
      id: openId,
      nickName: profile.nickName || `Passenger${openId.slice(-4)}`,
      roles,
    },
  };
}

export async function adminLogin(ctx: RequestContext) {
  const { account, password } = ctx.body;
  if (!account || !password) {
    throw badRequest('missing account or password');
  }
  const users = ctx.db.collection('users');
  const { data } = await users.doc(account).get();
  const record = data?.[0];
  const hasRole = record?.roles?.some((role: string) => ['auditor', 'redeemer', 'ops'].includes(role));
  if (!record || !hasRole) {
    throw unauthorized('account not found or role restricted');
  }
  const storedPassword = record.password || process.env.ADMIN_PASSWORD;
  if (storedPassword && storedPassword !== password) {
    throw unauthorized('incorrect password');
  }
  const token = signToken({ id: account, roles: record.roles });
  return {
    token,
    user: {
      id: account,
      nickName: record.nickName || account,
      roles: record.roles,
    },
  };
}

export function signToken(user: AuthUser) {
  return jwt.sign(
    {
      sub: user.id,
      roles: user.roles,
    },
    TOKEN_SECRET,
    { expiresIn: TOKEN_TTL },
  );
}

export function verifyToken(token?: string): AuthUser | null {
  if (!token) {
    return null;
  }
  try {
    const decoded = jwt.verify(token.replace('Bearer ', ''), TOKEN_SECRET) as JwtPayload;
    return {
      id: decoded.sub as string,
      roles: (decoded.roles as string[]) || ['user'],
    };
  } catch (error) {
    return null;
  }
}

async function resolveOpenId(code?: string, mockOpenId?: string) {
  if (process.env.DEV_BYPASS_LOGIN === 'true') {
    return mockOpenId || `mock-${uuid()}`;
  }
  if (!code) {
    throw badRequest('code is required');
  }
  // TODO: call WeChat API to exchange real openId. For MVP we echo the code.
  return code;
}
