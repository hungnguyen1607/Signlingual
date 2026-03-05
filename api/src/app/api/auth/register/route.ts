import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, signAccessToken, signRefreshToken, hashToken, getRefreshTokenExpiry } from '@/lib/auth';
import { badRequest, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const { email, password, username } = await request.json();

    // validate input
    if (!email || !password || !username) {
      return badRequest('Email, password, and username are required');
    }

    if (password.length < 8) {
      return badRequest('Password must be at least 8 characters');
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return badRequest('Username must be 3-20 characters and contain only letters, numbers, and underscores');
    }

    // check if user already exists
    const existingUser = await db.queryOne<User>(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [email, username]
    );

    if (existingUser) {
      return badRequest('User with this email or username already exists');
    }

    // hash password and create user
    const passwordHash = await hashPassword(password);

    const result = await db.execute(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );

    const userId = result.insertId;

    // get the created user (to get the generated uid)
    const user = await db.queryOne<User>(
      'SELECT id, uid, username, email FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return serverError('Failed to create user');
    }

    // create user stats
    await db.execute(
      'INSERT INTO user_stats (user_id, streak_count, last_active_date) VALUES (?, 1, CURDATE())',
      [userId]
    );

    // generate tokens
    const accessToken = signAccessToken({ uid: user.uid, userId: user.id });
    const refreshToken = signRefreshToken({ uid: user.uid, userId: user.id });

    // store refresh token hash
    const tokenHash = hashToken(refreshToken);
    await db.execute(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, tokenHash, getRefreshTokenExpiry()]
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
    console.error('Registration error:', error);
    return serverError('Failed to register user');
  }
}
