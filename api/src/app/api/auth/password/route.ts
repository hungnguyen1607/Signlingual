import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { comparePassword, hashPassword } from '@/lib/auth';
import { authenticateRequest, unauthorized, badRequest, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function PUT(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { currentPassword, newPassword } = await request.json();

    if (!currentPassword || !newPassword) {
      return badRequest('Current password and new password are required');
    }

    if (newPassword.length < 8) {
      return badRequest('New password must be at least 8 characters');
    }

    // get user with password hash
    const user = await db.queryOne<User>(
      'SELECT id, password_hash FROM users WHERE uid = ?',
      [auth.uid]
    );

    if (!user) {
      return unauthorized('User not found');
    }

    // verify current password
    const valid = await comparePassword(currentPassword, user.password_hash);
    if (!valid) {
      return unauthorized('Current password is incorrect');
    }

    // hash new password and update
    const newPasswordHash = await hashPassword(newPassword);
    await db.execute(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [newPasswordHash, user.id]
    );

    // invalidate all refresh tokens (force re-login on other devices)
    await db.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Password change error:', error);
    return serverError('Failed to change password');
  }
}
