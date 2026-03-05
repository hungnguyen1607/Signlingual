import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, badRequest, serverError, handleOptions } from '@/lib/middleware';

export async function OPTIONS() {
  return handleOptions();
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

    // only allow users to update their own settings
    if (auth.uid !== uid) {
      return unauthorized('Cannot update other users settings');
    }

    const { dailyGoal } = await request.json();

    if (dailyGoal !== undefined) {
      const goal = parseInt(dailyGoal);
      if (isNaN(goal) || goal < 1 || goal > 10) {
        return badRequest('Daily goal must be between 1 and 10');
      }

      await db.execute(
        'UPDATE users SET daily_goal = ? WHERE uid = ?',
        [goal, uid]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update settings error:', error);
    return serverError('Failed to update settings');
  }
}
