import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, requireAdmin, serializeUser } from '@/lib/auth';
import { ROLE_DEFAULT_PERMISSIONS, type AdminRole, type PermissionKey } from '@/lib/permissions';

export async function GET() {
  const auth = await requireAdmin('manage_users');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ users: users.map(serializeUser) });
}

export async function POST(request: Request) {
  const auth = await requireAdmin('manage_users');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      login?: string;
      password?: string;
      fullName?: string;
      email?: string;
      role?: AdminRole;
      permissions?: PermissionKey[];
      isActive?: boolean;
    };

    const login = body.login?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';
    const fullName = body.fullName?.trim() ?? '';
    const email = body.email?.trim() || null;
    const role: AdminRole = body.role ?? 'CONSEILLER';
    const permissions = Array.isArray(body.permissions)
      ? body.permissions
      : ROLE_DEFAULT_PERMISSIONS[role] ?? [];

    if (login.length < 3) {
      return NextResponse.json(
        { error: "L'identifiant doit contenir au moins 3 caractères." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Le mot de passe doit contenir au moins 6 caractères.' },
        { status: 400 }
      );
    }
    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Veuillez renseigner le nom complet.' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { login } });
    if (existing) {
      return NextResponse.json(
        { error: 'Cet identifiant est déjà utilisé.' },
        { status: 409 }
      );
    }

    const created = await prisma.user.create({
      data: {
        login,
        passwordHash: hashPassword(password),
        fullName,
        email,
        role,
        permissions,
        isActive: body.isActive ?? true,
      },
    });

    return NextResponse.json({ user: serializeUser(created) }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/users error:', error);
    return NextResponse.json(
      { error: "Impossible de créer l'utilisateur." },
      { status: 500 }
    );
  }
}
