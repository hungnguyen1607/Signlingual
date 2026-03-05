import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, handleOptions } from '@/lib/middleware';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const user = authenticateRequest(request);

    if (user) {
      // delete all refresh tokens for this user
      await db.execute('DELETE FROM refresh_tokens WHERE user_id = ?', [user.userId]);
    }

    // clear the refresh token cookie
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
    console.error('Logout error:', error);
    // still return success even if there's an error
    const response = NextResponse.json({ success: true });
    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });
    return response;
  }
}
