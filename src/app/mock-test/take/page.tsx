// ============================================================================
// Take Mock Test Page — Interface for taking a mock test
// ============================================================================

'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ExamRunner } from '@/components/cpri/ExamRunner';

interface Question {
  id: string;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  sectionCode: string;
  topicName?: string;
}

function TakeMockTestContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const attemptId = searchParams.get('attemptId');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [durationSec, setDurationSec] = useState(5400);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) {
      setError('No attempt ID provided');
      setLoading(false);
      return;
    }

    fetchQuestions();
  }, [attemptId]);

  const fetchQuestions = async () => {
    try {
      // In production, fetch questions from API based on attemptId
      // For now, use sample questions
      const sampleQuestions: Question[] = [
        {
          id: '1',
          questionText: 'In a certain code language, COMPUTER is written as RFUVQNPC. How is MEDICINE written?',
          options: [
            { id: '1', text: 'EOJDJEFM' },
            { id: '2', text: 'FOJDJEFN' },
            { id: '3', text: 'FOJDJEFM' },
            { id: '4', text: 'FOJDEJFM' },
          ],
          sectionCode: 'REASONING',
          topicName: 'Coding-Decoding',
        },
        {
          id: '2',
          questionText: 'Find the next number in the series: 2, 6, 12, 20, 30, ?',
          options: [
            { id: '1', text: '40' },
            { id: '2', text: '42' },
            { id: '3', text: '36' },
            { id: '4', text: '44' },
          ],
          sectionCode: 'REASONING',
          topicName: 'Number Series',
        },
        {
          id: '3',
          questionText: 'If a number is increased by 20% and then decreased by 20%, what is the net change?',
          options: [
            { id: '1', text: 'No change' },
            { id: '2', text: '4% increase' },
            { id: '3', text: '4% decrease' },
            { id: '4', text: '2% decrease' },
          ],
          sectionCode: 'QUANT',
          topicName: 'Percentage',
        },
        {
          id: '4',
          questionText: 'Choose the synonym of "ABANDON":',
          options: [
            { id: '1', text: 'Keep' },
            { id: '2', text: 'Desert' },
            { id: '3', text: 'Protect' },
            { id: '4', text: 'Maintain' },
          ],
          sectionCode: 'ENGLISH',
          topicName: 'Synonyms',
        },
        {
          id: '5',
          questionText: 'Which organization released the "Global Economic Prospects" report?',
          options: [
            { id: '1', text: 'IMF' },
            { id: '2', text: 'World Bank' },
            { id: '3', text: 'WTO' },
            { id: '4', text: 'UN' },
          ],
          sectionCode: 'GA',
          topicName: 'Current Affairs',
        },
      ];

      setQuestions(sampleQuestions);
    } catch (err) {
      setError('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = (attemptId: string) => {
    router.push(`/mock-test/result?attemptId=${attemptId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading test...</p>
        </div>
      </div>
    );
  }

  if (error || !attemptId) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Invalid attempt'}</p>
          <button
            onClick={() => router.push('/mock-test')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <ExamRunner
      attemptId={attemptId}
      questions={questions}
      durationSec={durationSec}
      onComplete={handleComplete}
    />
  );
}

export default function TakeMockTestPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading test...</p>
        </div>
      </div>
    }>
      <TakeMockTestContent />
    </Suspense>
  );
}
