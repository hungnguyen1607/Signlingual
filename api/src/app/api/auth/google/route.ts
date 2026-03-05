import { NextResponse } from 'next/server';
import { getGoogleAuthUrl, isGoogleOAuthConfigured } from '@/lib/oauth';
import crypto from 'crypto';

export async function GET() {
  // check if oauth is configured
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.json(
      { error: 'google oauth is not configured' },
      { status: 500 }
    );
  }

  // generate state for csrf protection
  const state = crypto.randomBytes(16).toString('hex');

  // get the authorization URL
  const authUrl = getGoogleAuthUrl(state);

  // create response with state cookie
  const response = NextResponse.redirect(authUrl);

  response.cookies.set('oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10, // 10 minutes
    path: '/',
  });

  return response;
}
