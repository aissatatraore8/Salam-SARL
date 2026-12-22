import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  SESSION_COOKIE_NAME,
  serializeUser,
  sessionCookieOptions,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { login?: string; password?: string };
    const login = body.login?.trim() ?? '';
    const password = body.password ?? '';

    if (!login || !password) {
      return NextResponse.json(
        { error: 'Veuillez saisir votre identifiant et votre mot de passe.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { login } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: 'Identifiant ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Ce compte est désactivé. Contactez un super administrateur.' },
        { status: 403 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signSessionToken({ userId: updated.id, login: updated.login });
    const response = NextResponse.json({ user: serializeUser(updated) });
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error('POST /api/admin/auth/login error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur lors de la connexion.' },
      { status: 500 }
    );
  }
}
