import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  buildLearningProfile,
  calculatePerformanceMetrics,
  detectWeaknesses,
} from '@/lib/student-intelligence';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, userId, examId } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'profile') {
      const profile = await buildLearningProfile(userId);
      return NextResponse.json({ profile });
    }

    if (action === 'performance') {
      const metrics = await calculatePerformanceMetrics(userId, examId);
      return NextResponse.json({ metrics });
    }

    if (action === 'weaknesses') {
      const report = await detectWeaknesses(userId, examId);
      return NextResponse.json({ report });
    }

    if (action === 'dashboard') {
      const [profile, metrics, weaknesses] = await Promise.all([
        buildLearningProfile(userId),
        calculatePerformanceMetrics(userId, examId),
        detectWeaknesses(userId, examId),
      ]);

      return NextResponse.json({ profile, metrics, weaknesses });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Student intelligence API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
