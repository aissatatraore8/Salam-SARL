import crypto from 'crypto';
import { NextResponse } from 'next/server';

const FB_OAUTH_STATE_COOKIE = 'salam_facebook_oauth_state';

export async function GET(request: Request) {
  const appId = process.env.FACEBOOK_APP_ID?.trim();
  const appUrl = (process.env.APP_URL?.trim() || new URL(request.url).origin).replace(/\/$/, '');

  if (!appId) {
    return NextResponse.json(
      {
        error:
          "La connexion Facebook n'est pas encore configurée (ajoutez FACEBOOK_APP_ID et FACEBOOK_APP_SECRET dans .env).",
      },
      { status: 503 }
    );
  }

  const state = crypto.randomBytes(24).toString('hex');
  const redirectUri = `${appUrl}/api/client/auth/facebook/callback`;

  const fbUrl = new URL('https://www.facebook.com/v20.0/dialog/oauth');
  fbUrl.searchParams.set('client_id', appId);
  fbUrl.searchParams.set('redirect_uri', redirectUri);
  fbUrl.searchParams.set('state', state);
  fbUrl.searchParams.set('scope', 'email,public_profile');

  const response = NextResponse.redirect(fbUrl.toString());
  response.cookies.set(FB_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return response;
}
