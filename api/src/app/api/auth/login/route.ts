import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { comparePassword, signAccessToken, signRefreshToken, hashToken, getRefreshTokenExpiry } from '@/lib/auth';
import { badRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // validate input
    if (!email || !password) {
      return badRequest('Email and password are required');
    }

    // find user
    const user = await db.queryOne<User>(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return unauthorized('Invalid credentials');
    }

    // verify password
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return unauthorized('Invalid credentials');
    }

    // generate tokens
    const accessToken = signAccessToken({ uid: user.uid, userId: user.id });
    const refreshToken = signRefreshToken({ uid: user.uid, userId: user.id });

    // store refresh token hash (delete old ones first)
    await db.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);

    const tokenHash = hashToken(refreshToken);
    await db.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, tokenHash, getRefreshTokenExpiry()]
    );

    // update last active date and streak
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

    // create response with refresh token cookie
    const response = NextResponse.json({
      accessToken,
      user: {
        uid: user.uid,
        email: user.email,
        username: user.username,
      },
    });

    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return serverError('Failed to login');
  }
}
