import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signAccessToken, signRefreshToken, hashToken, getRefreshTokenExpiry } from '@/lib/auth';
import { getGoogleTokens, getGoogleUserInfo, generateUsername } from '@/lib/oauth';
import { User } from '@/types';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // handle oauth errors
    if (error) {
      console.error('oauth error:', error);
      return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=oauth_denied`);
    }

    // validate code
    if (!code) {
      return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=no_code`);
    }

    // validate state (csrf protection)
    const storedState = request.cookies.get('oauth_state')?.value;
    if (!state || state !== storedState) {
      return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=invalid_state`);
    }

    // exchange code for tokens
    const tokens = await getGoogleTokens(code);

    // get user info from google
    const googleUser = await getGoogleUserInfo(tokens.access_token);

    if (!googleUser.email) {
      return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=no_email`);
    }

    // check if user exists with this google ID
    let user = await db.queryOne<User>(
      'SELECT * FROM users WHERE google_id = ?',
      [googleUser.id]
    );

    // if not found by google ID, check by email
    if (!user) {
      user = await db.queryOne<User>(
        'SELECT * FROM users WHERE email = ?',
        [googleUser.email]
      );

      // link google account to existing user
      if (user) {
        await db.execute(
          'UPDATE users SET google_id = ?, avatar_url = COALESCE(avatar_url, ?) WHERE id = ?',
          [googleUser.id, googleUser.picture, user.id]
        );
      }
    }

    // create new user if doesn't exist
    if (!user) {
      const username = generateUsername(googleUser.name || googleUser.email.split('@')[0]);

      const result = await db.execute(
        `INSERT INTO users (username, email, password_hash, google_id, avatar_url)
         VALUES (?, ?, '', ?, ?)`,
        [username, googleUser.email, googleUser.id, googleUser.picture]
      );

      const userId = result.insertId;

      // create user stats
      await db.execute(
        'INSERT INTO user_stats (user_id, streak_count, last_active_date) VALUES (?, 1, CURDATE())',
        [userId]
      );

      // fetch the created user
      user = await db.queryOne<User>(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );
    }

    if (!user) {
      return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=user_creation_failed`);
    }

    // generate tokens
    const accessToken = signAccessToken({ uid: user.uid, userId: user.id });
    const refreshToken = signRefreshToken({ uid: user.uid, userId: user.id });

    // store refresh token hash
    await db.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);

    const tokenHash = hashToken(refreshToken);
    await db.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, tokenHash, getRefreshTokenExpiry()]
    );

    // update last active date
    const today = new Date().toISOString().split('T')[0];
    await db.execute(
      `UPDATE user_stats
       SET last_active_date = ?,
           streak_count = CASE
             WHEN last_active_date = DATE_SUB(?, INTERVAL 1 DAY) THEN streak_count + 1
             WHEN last_active_date = ? THEN streak_count
             ELSE 1
           END
       WHERE user_id = ?`,
      [today, today, today, user.id]
    );

    // redirect to frontend with token
    const response = NextResponse.redirect(
      `${FRONTEND_URL}/pages/dashboard.html?token=${accessToken}`
    );

    // set refresh token cookie
    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    // clear oauth state cookie
    response.cookies.delete('oauth_state');

    return response;
  } catch (error) {
    console.error('google oauth callback error:', error);
    return NextResponse.redirect(`${FRONTEND_URL}/login.html?error=oauth_failed`);
  }
}
