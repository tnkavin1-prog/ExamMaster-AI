import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  estimateAbility,
  calibrateItems,
  calculateClassicalItemStats,
  analyzeTestInformation,
} from '@/lib/psychometrics';
import type { ItemParameters, ItemResponse, IRTModel } from '@/lib/psychometrics';

function mapCalibrationStatus(status: string): 'PROVISIONAL' | 'CALIBRATING' | 'CALIBRATED' | 'CALIBRATION_FAILED' | 'RETIRED' {
  const valid = ['PROVISIONAL', 'CALIBRATING', 'CALIBRATED', 'CALIBRATION_FAILED', 'RETIRED'];
  return valid.includes(status) ? (status as any) : 'PROVISIONAL';
}

function mapIRTModel(model: string): 'ONE_PL' | 'TWO_PL' | 'THREE_PL' {
  if (model === '1PL') return 'ONE_PL';
  if (model === '3PL') return 'THREE_PL';
  return 'TWO_PL';
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, examId, userId } = body;

    if (!action || typeof action !== 'string') {
      return NextResponse.json({ error: 'action is required' }, { status: 400 });
    }

    if (action === 'estimate-ability') {
      if (!userId || typeof userId !== 'string') {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 });
      }
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const attempts = await prisma.examAttempt.findMany({
        where: { userId, examId, status: 'SUBMITTED' },
        include: { answers: true },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      });

      if (attempts.length === 0) {
        return NextResponse.json({ error: 'No completed attempts found' }, { status: 404 });
      }

      const questions = await prisma.examQuestion.findMany({
        where: { examId },
        include: { irtparams: true },
      });

      const itemParamsMap = new Map<string, ItemParameters>();
      for (const q of questions) {
        itemParamsMap.set(q.id, {
          questionId: q.id,
          model: q.irtparams?.irtModel === 'ONE_PL' ? '1PL' : q.irtparams?.irtModel === 'THREE_PL' ? '3PL' : '2PL',
          discrimination: q.irtparams?.discrimination ?? 1.0,
          difficulty: q.irtparams?.irtDifficulty ?? 0,
          guessing: q.irtparams?.guessing ?? 0,
          sampleSize: q.irtparams?.sampleSize ?? 0,
          calibrationStatus: mapCalibrationStatus(q.irtparams?.calibrationStatus ?? 'PROVISIONAL'),
        });
      }

      const responses: ItemResponse[] = [];
      for (const attempt of attempts) {
        for (const answer of attempt.answers) {
          if (answer.selectedIndex !== null) {
            responses.push({
              questionId: answer.questionId,
              correct: answer.markedCorrect === true,
              responseTimeMs: (answer.timeSpentSeconds ?? 0) * 1000,
              selectedIndex: answer.selectedIndex,
            });
          }
        }
      }

      const ability = estimateAbility(responses, itemParamsMap);

      await prisma.studentAbility.upsert({
        where: { userId },
        update: {
          theta: ability.theta,
          standardError: ability.standardError,
          method: ability.method,
          responseCount: ability.responseCount,
          lastUpdated: new Date(),
        },
        create: {
          userId,
          theta: ability.theta,
          standardError: ability.standardError,
          method: ability.method,
          responseCount: ability.responseCount,
        },
      });

      return NextResponse.json({ ability });
    }

    if (action === 'calibrate') {
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const answers = await prisma.examAnswer.findMany({
        where: {
          attempt: { examId, status: 'SUBMITTED' },
          selectedIndex: { not: null },
        },
        include: { attempt: true },
      });

      if (answers.length < 20) {
        return NextResponse.json(
          { error: 'Need at least 20 responses for calibration', responseCount: answers.length },
          { status: 400 },
        );
      }

      const responses: ItemResponse[] = answers.map((a) => ({
        questionId: a.questionId,
        correct: a.markedCorrect === true,
        responseTimeMs: (a.timeSpentSeconds ?? 0) * 1000,
        selectedIndex: a.selectedIndex ?? undefined,
      }));

      // Build student ID array: each response gets the attempt's userId or attemptId
      const studentIds = answers.map((a) => a.attempt.userId || a.attemptId);

      const result = calibrateItems(responses, '2PL' as IRTModel, studentIds);

      for (const item of result.items) {
        await prisma.itemIRTParams.upsert({
          where: { questionId: item.questionId },
          update: {
            irtModel: mapIRTModel(item.model),
            discrimination: item.discrimination,
            irtDifficulty: item.difficulty,
            guessing: item.guessing,
            discriminationSE: item.discriminationSE,
            difficultySE: item.difficultySE,
            guessingSE: item.guessingSE,
            sampleSize: item.sampleSize,
            calibrationStatus: mapCalibrationStatus(item.calibrationStatus),
            lastCalibratedAt: new Date(),
          },
          create: {
            questionId: item.questionId,
            irtModel: mapIRTModel(item.model),
            discrimination: item.discrimination,
            irtDifficulty: item.difficulty,
            guessing: item.guessing,
            discriminationSE: item.discriminationSE,
            difficultySE: item.difficultySE,
            guessingSE: item.guessingSE,
            sampleSize: item.sampleSize,
            calibrationStatus: mapCalibrationStatus(item.calibrationStatus),
            lastCalibratedAt: new Date(),
          },
        });
      }

      await prisma.calibrationLog.create({
        data: {
          runId: result.runId,
          irtModel: mapIRTModel(result.model),
          responseCount: result.responseCount,
          studentCount: result.studentCount,
          itemCount: result.itemCount,
          iterations: result.iterations,
          convergenceError: result.convergenceError,
          status: result.status,
        },
      });

      return NextResponse.json({ calibration: result });
    }

    if (action === 'item-analysis') {
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const answers = await prisma.examAnswer.findMany({
        where: {
          attempt: { examId, status: 'SUBMITTED' },
          selectedIndex: { not: null },
        },
        include: { attempt: true },
      });

      const questionIds = [...new Set(answers.map((a) => a.questionId))];
      const totalStudents = new Set(answers.map((a) => a.attemptId)).size;

      const stats = questionIds.map((qid) => {
        const itemResponses = answers.filter((a) => a.questionId === qid);
        // Build correct response matrix keyed by attemptId
        const responseMatrix: Record<string, Record<string, { correct: boolean }>> = {};
        for (const a of itemResponses) {
          if (!responseMatrix[a.attemptId]) responseMatrix[a.attemptId] = {};
          responseMatrix[a.attemptId][qid] = { correct: a.markedCorrect === true };
        }
        return calculateClassicalItemStats(responseMatrix, qid, totalStudents);
      });

      return NextResponse.json({ stats });
    }

    if (action === 'test-info') {
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const questions = await prisma.examQuestion.findMany({
        where: { examId },
        include: { irtparams: true },
      });

      const items: ItemParameters[] = questions.map((q) => ({
        questionId: q.id,
        model: q.irtparams?.irtModel === 'ONE_PL' ? '1PL' : q.irtparams?.irtModel === 'THREE_PL' ? '3PL' : '2PL',
        discrimination: q.irtparams?.discrimination ?? 1.0,
        difficulty: q.irtparams?.irtDifficulty ?? 0,
        guessing: q.irtparams?.guessing ?? 0,
        sampleSize: q.irtparams?.sampleSize ?? 0,
        calibrationStatus: mapCalibrationStatus(q.irtparams?.calibrationStatus ?? 'PROVISIONAL'),
      }));

      const analysis = analyzeTestInformation(items);
      return NextResponse.json({ analysis });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Psychometrics API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
