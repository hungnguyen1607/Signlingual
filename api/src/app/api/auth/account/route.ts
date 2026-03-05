import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { comparePassword } from '@/lib/auth';
import { authenticateRequest, unauthorized, badRequest, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { password } = await request.json();

    if (!password) {
      return badRequest('Password is required to delete account');
    }

    // get user with password hash
    const user = await db.queryOne<User>(
      'SELECT id, password_hash FROM users WHERE uid = ?',
      [auth.uid]
    );

    if (!user) {
      return unauthorized('User not found');
    }

    // verify password
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return unauthorized('Password is incorrect');
    }

    // delete user (cascades to user_stats, user_progress, user_attempts, refresh_tokens)
    await db.execute('DELETE FROM users WHERE id = ?', [user.id]);

    // clear refresh token cookie
    const response = NextResponse.json({ success: true });
    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Account deletion error:', error);
    return serverError('Failed to delete account');
  }
}
