import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentAdmin, hashPassword, serializeUser, verifyPassword } from '@/lib/auth';

export async function PATCH(request: Request) {
  try {
    const current = await getCurrentAdmin();
    if (!current) {
      return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const fullName = body.fullName?.trim();
    const email = body.email?.trim() || null;

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: 'Veuillez renseigner un nom complet valide (2 caractères min.).' },
        { status: 400 }
      );
    }

    const updateData: {
      fullName: string;
      email: string | null;
      passwordHash?: string;
    } = { fullName, email };

    if (body.newPassword && body.newPassword.trim().length > 0) {
      if (body.newPassword.length < 6) {
        return NextResponse.json(
          { error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' },
          { status: 400 }
        );
      }
      const dbUser = await prisma.user.findUnique({ where: { id: current.id } });
      if (!dbUser || !body.currentPassword || !verifyPassword(body.currentPassword, dbUser.passwordHash)) {
        return NextResponse.json(
          { error: 'Le mot de passe actuel est incorrect.' },
          { status: 400 }
        );
      }
      updateData.passwordHash = hashPassword(body.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: updateData,
    });

    return NextResponse.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error('PATCH /api/admin/profile error:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour votre profil.' },
      { status: 500 }
    );
  }
}
