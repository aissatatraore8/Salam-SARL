import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Veuillez saisir une adresse e-mail valide.' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Le mot de passe doit contenir au moins 6 caractères.' },
        { status: 400 }
      );
    }

    const existing = await prisma.client.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'Un compte client existe déjà avec cette adresse e-mail. Connectez-vous.' },
        { status: 409 }
      );
    }

    const created = await prisma.client.create({
      data: {
        fullName: '',
        email,
        phone: '',
        passwordHash: hashPassword(password),
        lastLoginAt: new Date(),
      },
    });

    await prisma.dossier.updateMany({
      where: { email, clientId: null },
      data: { clientId: created.id },
    });

    const response = NextResponse.json(
      { client: serializeClient(created), needsProfileCompletion: true },
      { status: 201 }
    );
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      signClientToken({ id: created.id, email: created.email }),
      clientCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('POST /api/client/auth/register error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création de votre compte client.' },
      { status: 500 }
    );
  }
}
