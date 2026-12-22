import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

export const CLIENT_SESSION_COOKIE = 'salam_client_session';
const CLIENT_SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function getClientSecret(): string {
  return (
    process.env.CLIENT_SESSION_SECRET ||
    process.env.SESSION_SECRET ||
    'salam-sarl-client-session-secret-2026'
  );
}

interface ClientSessionPayload {
  clientId: number;
  email: string;
  exp: number;
}

export interface SafeClient {
  id: number;
  fullName: string;
  email: string;
  phone: string;
}

export function serializeClient(client: {
  id: number;
  fullName: string;
  email: string;
  phone: string;
}): SafeClient {
  return {
    id: client.id,
    fullName: client.fullName,
    email: client.email,
    phone: client.phone,
  };
}

export function signClientToken(client: { id: number; email: string }): string {
  const payload: ClientSessionPayload = {
    clientId: client.id,
    email: client.email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + CLIENT_SESSION_MAX_AGE,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getClientSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyClientToken(token: string): ClientSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getClientSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ClientSessionPayload;
    if (!parsed.clientId || !parsed.email || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getCurrentClient(): Promise<SafeClient | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CLIENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyClientToken(token);
  if (!payload) return null;

  const client = await prisma.client.findUnique({
    where: { id: payload.clientId },
  });
  if (!client || !client.isActive) return null;
  return serializeClient(client);
}

export async function getCurrentClientEmail(): Promise<string | null> {
  const client = await getCurrentClient();
  return client?.email ?? null;
}

export function clientCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: CLIENT_SESSION_MAX_AGE,
  };
}
