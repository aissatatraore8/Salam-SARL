import crypto from 'crypto';
import { NextResponse } from 'next/server';

const OAUTH_STATE_COOKIE = 'salam_google_oauth_state';

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const appUrl =
    process.env.APP_URL?.trim() || new URL(request.url).origin;

  if (!clientId) {
    return NextResponse.json(
      {
        error:
          "La connexion Google n'est pas encore configurée (ajoutez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans .env).",
      },
      { status: 503 }
    );
  }

  const state = crypto.randomBytes(24).toString('hex');
  const redirectUri = `${appUrl.replace(/\/$/, '')}/api/client/auth/google/callback`;

  const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleUrl.searchParams.set('client_id', clientId);
  googleUrl.searchParams.set('redirect_uri', redirectUri);
  googleUrl.searchParams.set('response_type', 'code');
  googleUrl.searchParams.set('scope', 'openid email profile');
  googleUrl.searchParams.set('state', state);
  googleUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(googleUrl.toString());
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return response;
}
