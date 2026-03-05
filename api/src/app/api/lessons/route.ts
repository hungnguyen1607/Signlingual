import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { Lesson } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const lessons = await db.query<Lesson>(
      'SELECT id, lesson_key, title, description, difficulty, order_index FROM lessons ORDER BY order_index ASC'
    );

    // transform to match frontend expectations
    const formattedLessons = lessons.map(lesson => ({
      id: lesson.lesson_key, // use lesson_key as the ID for frontend
      dbId: lesson.id,
      title: lesson.title,
      description: lesson.description,
      difficulty: lesson.difficulty,
      orderIndex: lesson.order_index,
    }));

    return NextResponse.json(formattedLessons);
  } catch (error) {
    console.error('Get lessons error:', error);
    return serverError('Failed to get lessons');
  }
}
