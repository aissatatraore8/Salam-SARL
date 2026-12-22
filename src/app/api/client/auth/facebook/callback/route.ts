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

const FB_OAUTH_STATE_COOKIE = 'salam_facebook_oauth_state';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const appUrl = (process.env.APP_URL?.trim() || url.origin).replace(/\/$/, '');

  const appId = process.env.FACEBOOK_APP_ID?.trim();
  const appSecret = process.env.FACEBOOK_APP_SECRET?.trim();

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(FB_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState || !appId || !appSecret) {
    return NextResponse.redirect(`${appUrl}/?auth_error=facebook_failed`);
  }

  try {
    const redirectUri = `${appUrl}/api/client/auth/facebook/callback`;
    const tokenUrl = new URL('https://graph.facebook.com/v20.0/oauth/access_token');
    tokenUrl.searchParams.set('client_id', appId);
    tokenUrl.searchParams.set('client_secret', appSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const tokenRes = await fetch(tokenUrl.toString());
    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/?auth_error=facebook_token`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${appUrl}/?auth_error=facebook_token`);
    }

    const profileUrl = new URL('https://graph.facebook.com/me');
    profileUrl.searchParams.set('fields', 'id,name,email');
    profileUrl.searchParams.set('access_token', tokenData.access_token);

    const profileRes = await fetch(profileUrl.toString());
    if (!profileRes.ok) {
      return NextResponse.redirect(`${appUrl}/?auth_error=facebook_profile`);
    }

    const profile = (await profileRes.json()) as {
      id?: string;
      name?: string;
      email?: string;
    };

    const email =
      profile.email?.trim().toLowerCase() ||
      (profile.id ? `fb_${profile.id}@facebook.local` : '');

    if (!email) {
      return NextResponse.redirect(`${appUrl}/?auth_error=facebook_email`);
    }

    const fullName = profile.name?.trim() || 'Client Facebook';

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
    response.cookies.set(FB_OAUTH_STATE_COOKIE, '', { path: '/', maxAge: 0 });
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      signClientToken({ id: client.id, email: client.email }),
      clientCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('Facebook OAuth callback error:', error);
    return NextResponse.redirect(`${appUrl}/?auth_error=facebook_exception`);
  }
}
