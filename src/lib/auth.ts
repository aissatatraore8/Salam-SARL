import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { hasPermission, type PermissionKey } from './permissions';

export const SESSION_COOKIE_NAME = 'salam_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'salam-sarl-dev-session-secret-change-me-2026';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

interface SessionPayload {
  userId: number;
  login: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface SafeAdminUser {
  id: number;
  login: string;
  fullName: string;
  email: string | null;
  role: string;
  permissions: PermissionKey[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export function serializeUser(user: {
  id: number;
  login: string;
  fullName: string;
  email: string | null;
  role: string;
  permissions: unknown;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}): SafeAdminUser {
  return {
    id: user.id,
    login: user.login,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    permissions: Array.isArray(user.permissions)
      ? (user.permissions as PermissionKey[])
      : [],
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function getCurrentAdmin(): Promise<SafeAdminUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });

  if (!user || !user.isActive) return null;
  return serializeUser(user);
}

export async function requireAdmin(permission?: PermissionKey): Promise<{
  user: SafeAdminUser | null;
  errorStatus?: number;
  errorMessage?: string;
}> {
  const user = await getCurrentAdmin();
  if (!user) {
    return {
      user: null,
      errorStatus: 401,
      errorMessage: 'Authentification requise.',
    };
  }
  if (permission && !hasPermission(user, permission)) {
    return {
      user: null,
      errorStatus: 403,
      errorMessage: "Vous n'avez pas les droits nécessaires pour cette action.",
    };
  }
  return { user };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
