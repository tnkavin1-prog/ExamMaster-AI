// ============================================================================
// Solutions Page — Shows detailed solutions for a completed test
// ============================================================================

'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { SolutionReview } from '@/components/cpri/SolutionReview';

interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: string;
  questionNumber: number;
  questionText: string;
  options: Option[];
  sectionCode: string;
  topicName?: string;
  explanation?: string;
}

interface Answer {
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  timeSpentSec: number;
}

function SolutionsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const attemptId = searchParams.get('attemptId');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) {
      setError('No attempt ID provided');
      setLoading(false);
      return;
    }

    fetchSolutions();
  }, [attemptId]);

  const fetchSolutions = async () => {
    try {
      // In production, fetch from API
      // For now, use sample data
      const sampleQuestions: Question[] = [
        {
          id: '1',
          questionNumber: 1,
          questionText: 'In a certain code language, COMPUTER is written as RFUVQNPC. How is MEDICINE written?',
          options: [
            { id: '1', text: 'EOJDJEFM', isCorrect: false },
            { id: '2', text: 'FOJDJEFN', isCorrect: false },
            { id: '3', text: 'FOJDJEFM', isCorrect: true },
            { id: '4', text: 'FOJDEJFM', isCorrect: false },
          ],
          sectionCode: 'REASONING',
          topicName: 'Coding-Decoding',
          explanation: 'The code follows a pattern where letters are arranged in reverse order with some transformation. MEDICINE becomes FOJDJEFM.',
        },
        {
          id: '2',
          questionNumber: 2,
          questionText: 'Find the next number in the series: 2, 6, 12, 20, 30, ?',
          options: [
            { id: '1', text: '40', isCorrect: false },
            { id: '2', text: '42', isCorrect: true },
            { id: '3', text: '36', isCorrect: false },
            { id: '4', text: '44', isCorrect: false },
          ],
          sectionCode: 'REASONING',
          topicName: 'Number Series',
          explanation: 'The pattern is n(n+1) where n starts from 1: 1×2=2, 2×3=6, 3×4=12, 4×5=20, 5×6=30, 6×7=42.',
        },
        {
          id: '3',
          questionNumber: 3,
          questionText: 'If a number is increased by 20% and then decreased by 20%, what is the net change?',
          options: [
            { id: '1', text: 'No change', isCorrect: false },
            { id: '2', text: '4% increase', isCorrect: false },
            { id: '3', text: '4% decrease', isCorrect: true },
            { id: '4', text: '2% decrease', isCorrect: false },
          ],
          sectionCode: 'QUANT',
          topicName: 'Percentage',
          explanation: 'Net change = -(20/100)² × 100 = -4%. So 4% decrease.',
        },
        {
          id: '4',
          questionNumber: 4,
          questionText: 'Choose the synonym of "ABANDON":',
          options: [
            { id: '1', text: 'Keep', isCorrect: false },
            { id: '2', text: 'Desert', isCorrect: true },
            { id: '3', text: 'Protect', isCorrect: false },
            { id: '4', text: 'Maintain', isCorrect: false },
          ],
          sectionCode: 'ENGLISH',
          topicName: 'Synonyms',
          explanation: 'Abandon means to leave or desert permanently.',
        },
        {
          id: '5',
          questionNumber: 5,
          questionText: 'Which organization released the "Global Economic Prospects" report?',
          options: [
            { id: '1', text: 'IMF', isCorrect: false },
            { id: '2', text: 'World Bank', isCorrect: true },
            { id: '3', text: 'WTO', isCorrect: false },
            { id: '4', text: 'UN', isCorrect: false },
          ],
          sectionCode: 'GA',
          topicName: 'Current Affairs',
          explanation: 'The World Bank releases the Global Economic Prospects report.',
        },
      ];

      const sampleAnswers: Answer[] = [
        {
          questionId: '1',
          selectedOptionId: '3',
          isCorrect: true,
          timeSpentSec: 45,
        },
        {
          questionId: '2',
          selectedOptionId: '2',
          isCorrect: true,
          timeSpentSec: 30,
        },
        {
          questionId: '3',
          selectedOptionId: '3',
          isCorrect: true,
          timeSpentSec: 60,
        },
        {
          questionId: '4',
          selectedOptionId: '1',
          isCorrect: false,
          timeSpentSec: 15,
        },
        {
          questionId: '5',
          selectedOptionId: '2',
          isCorrect: true,
          timeSpentSec: 20,
        },
      ];

      setQuestions(sampleQuestions);
      setAnswers(sampleAnswers);
    } catch (err) {
      setError('Failed to load solutions');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    router.push(`/mock-test/result?attemptId=${attemptId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading solutions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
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
    <SolutionReview
      questions={questions}
      answers={answers}
      onClose={handleClose}
    />
  );
}

export default function SolutionsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading solutions...</p>
        </div>
      </div>
    }>
      <SolutionsContent />
    </Suspense>
  );
}
