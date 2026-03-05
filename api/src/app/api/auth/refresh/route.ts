import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyRefreshToken, signAccessToken, signRefreshToken, hashToken, compareToken, getRefreshTokenExpiry } from '@/lib/auth';
import { unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { User, RefreshToken } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('refreshToken')?.value;

    if (!refreshToken) {
      return unauthorized('No refresh token provided');
    }

    // verify the refresh token
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return unauthorized('Invalid refresh token');
    }

    // get user
    const user = await db.queryOne<User>(
      'SELECT id, uid, email, username FROM users WHERE uid = ?',
      [payload.uid]
    );

    if (!user) {
      return unauthorized('User not found');
    }

    // check if refresh token exists in database
    const storedTokens = await db.query<RefreshToken>(
      'SELECT * FROM refresh_tokens WHERE user_id = ? AND expires_at > NOW()',
      [user.id]
    );

    let validToken = false;
    for (const stored of storedTokens) {
      if (compareToken(refreshToken, stored.token_hash)) {
        validToken = true;
        break;
      }
    }

    if (!validToken) {
      return unauthorized('Refresh token not found or expired');
    }

    // generate new tokens
    const newAccessToken = signAccessToken({ uid: user.uid, userId: user.id });
    const newRefreshToken = signRefreshToken({ uid: user.uid, userId: user.id });

    // update refresh token in database
    await db.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);
    const tokenHash = hashToken(newRefreshToken);
    await db.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, tokenHash, getRefreshTokenExpiry()]
    );

    // create response with new refresh token cookie
    const response = NextResponse.json({
      accessToken: newAccessToken,
      user: {
        uid: user.uid,
        email: user.email,
        username: user.username,
      },
    });

    response.cookies.set('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Token refresh error:', error);
    return serverError('Failed to refresh token');
  }
}
