import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import {
  CLIENT_SESSION_COOKIE,
  clientCookieOptions,
  signClientToken,
} from '@/lib/clientAuth';

const OAUTH_STATE_COOKIE = 'salam_google_oauth_state';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const appUrl = (process.env.APP_URL?.trim() || url.origin).replace(/\/$/, '');

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState || !clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?auth_error=google_failed`);
  }

  try {
    const redirectUri = `${appUrl}/api/client/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/?auth_error=google_token`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${appUrl}/?auth_error=google_token`);
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoRes.ok) {
      return NextResponse.redirect(`${appUrl}/?auth_error=google_profile`);
    }

    const profile = (await userInfoRes.json()) as {
      email?: string;
      name?: string;
    };

    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.redirect(`${appUrl}/?auth_error=google_email`);
    }

    const fullName = profile.name?.trim() || email.split('@')[0];

    let client = await prisma.client.findUnique({ where: { email } });
    if (!client) {
      client = await prisma.client.create({
        data: {
          fullName,
          email,
          phone: 'À renseigner',
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          lastLoginAt: new Date(),
        },
      });
      await prisma.dossier.updateMany({
        where: { email, clientId: null },
        data: { clientId: client.id },
      });
    } else {
      client = await prisma.client.update({
        where: { id: client.id },
        data: { lastLoginAt: new Date() },
      });
    }

    const needsProfile = !client.phone || client.phone === 'À renseigner' || !client.fullName;
    const response = NextResponse.redirect(
      needsProfile ? `${appUrl}/completer-profil` : `${appUrl}/mon-espace`
    );
    response.cookies.set(OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 });
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      signClientToken({ id: client.id, email: client.email }),
      clientCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return NextResponse.redirect(`${appUrl}/?auth_error=google_exception`);
  }
}
