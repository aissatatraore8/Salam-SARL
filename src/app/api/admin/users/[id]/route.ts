import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, requireAdmin, serializeUser } from '@/lib/auth';
import type { AdminRole, PermissionKey } from '@/lib/permissions';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_users');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: 'ID utilisateur invalide.' }, { status: 400 });
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string | null;
      role?: AdminRole;
      permissions?: PermissionKey[];
      isActive?: boolean;
      password?: string;
    };

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 });
    }

    if (target.login === 'admin' && body.isActive === false) {
      return NextResponse.json(
        { error: 'Impossible de désactiver le compte super administrateur principal.' },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};
    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      data.fullName = body.fullName.trim();
    }
    if (body.email !== undefined) {
      data.email = body.email ? body.email.trim() : null;
    }
    if (body.role) {
      data.role = body.role;
    }
    if (Array.isArray(body.permissions)) {
      data.permissions = body.permissions;
    }
    if (typeof body.isActive === 'boolean') {
      data.isActive = body.isActive;
    }
    if (body.password && body.password.length >= 6) {
      data.passwordHash = hashPassword(body.password);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
    });

    return NextResponse.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error('PATCH /api/admin/users/[id] error:', error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour l'utilisateur." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_users');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: 'ID utilisateur invalide.' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 });
  }

  if (target.login === 'admin' || target.id === auth.user.id) {
    return NextResponse.json(
      { error: 'Impossible de supprimer le compte admin principal ou votre propre compte.' },
      { status: 400 }
    );
  }

  await prisma.user.delete({ where: { id: userId } });
  return NextResponse.json({ ok: true });
}
