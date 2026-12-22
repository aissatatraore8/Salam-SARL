import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/auth';
import {
  CLIENT_SESSION_COOKIE,
  clientCookieOptions,
  serializeClient,
  signClientToken,
} from '@/lib/clientAuth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Veuillez saisir votre adresse e-mail et votre mot de passe.' },
        { status: 400 }
      );
    }

    const client = await prisma.client.findUnique({ where: { email } });
    if (!client || !verifyPassword(password, client.passwordHash)) {
      return NextResponse.json(
        { error: 'Adresse e-mail ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    if (!client.isActive) {
      return NextResponse.json(
        { error: 'Ce compte client est désactivé. Contactez Salam SARL.' },
        { status: 403 }
      );
    }

    const updated = await prisma.client.update({
      where: { id: client.id },
      data: { lastLoginAt: new Date() },
    });

    const response = NextResponse.json({ client: serializeClient(updated) });
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      signClientToken({ id: updated.id, email: updated.email }),
      clientCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('POST /api/client/auth/login error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la connexion à votre espace client.' },
      { status: 500 }
    );
  }
}
