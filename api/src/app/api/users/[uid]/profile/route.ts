import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, notFound, badRequest, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { uid } = await params;

    // only allow users to access their own profile
    if (auth.uid !== uid) {
      return unauthorized('Cannot access other users profiles');
    }

    const user = await db.queryOne<User>(
      'SELECT uid, username, email, daily_goal, achievements, created_at FROM users WHERE uid = ?',
      [uid]
    );

    if (!user) {
      return notFound('User not found');
    }

    // parse achievements from JSON string if needed
    let achievements: string[] = [];
    if (typeof user.achievements === 'string') {
      try {
        achievements = JSON.parse(user.achievements);
      } catch {
        achievements = [];
      }
    } else if (Array.isArray(user.achievements)) {
      achievements = user.achievements;
    }

    return NextResponse.json({
      uid: user.uid,
      username: user.username,
      email: user.email,
      dailyGoal: user.daily_goal,
      achievements,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return serverError('Failed to get profile');
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { uid } = await params;

    // only allow users to update their own profile
    if (auth.uid !== uid) {
      return unauthorized('Cannot update other users profiles');
    }

    const updates = await request.json();
    const allowedFields = ['username'];
    const updateFields: string[] = [];
    const updateValues: unknown[] = [];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        if (field === 'username') {
          if (!/^[a-zA-Z0-9_]{3,20}$/.test(updates[field])) {
            return badRequest('Username must be 3-20 characters and contain only letters, numbers, and underscores');
          }
          updateFields.push('username = ?');
          updateValues.push(updates[field]);
        }
      }
    }

    if (updateFields.length === 0) {
      return badRequest('No valid fields to update');
    }

    updateValues.push(uid);
    await db.execute(
      `UPDATE users SET ${updateFields.join(', ')} WHERE uid = ?`,
      updateValues
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update profile error:', error);
    return serverError('Failed to update profile');
  }
}
