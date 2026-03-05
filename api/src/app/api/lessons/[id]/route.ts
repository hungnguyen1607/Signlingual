import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, notFound, serverError, handleOptions } from '@/lib/middleware';
import { Lesson, Sign } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { id } = await params;

    // try to find by lesson_key first, then by id
    let lesson = await db.queryOne<Lesson>(
      'SELECT id, lesson_key, title, description, difficulty, order_index FROM lessons WHERE lesson_key = ?',
      [id]
    );

    if (!lesson) {
      // try finding by numeric id
      lesson = await db.queryOne<Lesson>(
        'SELECT id, lesson_key, title, description, difficulty, order_index FROM lessons WHERE id = ?',
        [id]
      );
    }

    if (!lesson) {
      return notFound('Lesson not found');
    }

    // get signs for this lesson
    const signs = await db.query<Sign>(
      'SELECT id, sign_key, keyword, hint, demo_url, order_index FROM signs WHERE lesson_id = ? ORDER BY order_index ASC',
      [lesson.id]
    );

    // transform to match frontend expectations
    const formattedSigns = signs.map(sign => ({
      id: sign.sign_key || sign.id.toString(),
      keyword: sign.keyword,
      hint: sign.hint,
      demoUrl: sign.demo_url,
    }));

    return NextResponse.json({
      id: lesson.lesson_key,
      dbId: lesson.id,
      title: lesson.title,
      description: lesson.description,
      difficulty: lesson.difficulty,
      orderIndex: lesson.order_index,
      signs: formattedSigns,
    });
  } catch (error) {
    console.error('Get lesson error:', error);
    return serverError('Failed to get lesson');
  }
}
