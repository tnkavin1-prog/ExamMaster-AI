// ============================================================================
// Result Page — Shows test results and analysis
// ============================================================================

'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ResultsDashboard } from '@/components/cpri/ResultsDashboard';

interface SectionScore {
  name: string;
  code: string;
  correct: number;
  wrong: number;
  skipped: number;
  score: number;
  maxScore: number;
  accuracy: number;
}

interface ResultsData {
  attemptId: string;
  totalScore: number;
  maxScore: number;
  totalCorrect: number;
  totalWrong: number;
  totalSkipped: number;
  timeSpentSec: number;
  sections: SectionScore[];
  rank?: number;
  percentile?: number;
}

function ResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const attemptId = searchParams.get('attemptId');

  const [results, setResults] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) {
      setError('No attempt ID provided');
      setLoading(false);
      return;
    }

    fetchResults();
  }, [attemptId]);

  const fetchResults = async () => {
    try {
      // In production, fetch results from API
      // For now, use sample results
      const sampleResults: ResultsData = {
        attemptId: attemptId!,
        totalScore: 68.5,
        maxScore: 100,
        totalCorrect: 72,
        totalWrong: 18,
        totalSkipped: 10,
        timeSpentSec: 4860,
        sections: [
          {
            name: 'Reasoning',
            code: 'REASONING',
            correct: 20,
            wrong: 3,
            skipped: 2,
            score: 19.25,
            maxScore: 25,
            accuracy: 87,
          },
          {
            name: 'General Awareness',
            code: 'GA',
            correct: 18,
            wrong: 5,
            skipped: 2,
            score: 16.75,
            maxScore: 25,
            accuracy: 78,
          },
          {
            name: 'Quantitative Aptitude',
            code: 'QUANT',
            correct: 17,
            wrong: 6,
            skipped: 2,
            score: 15.5,
            maxScore: 25,
            accuracy: 74,
          },
          {
            name: 'English Language',
            code: 'ENGLISH',
            correct: 17,
            wrong: 4,
            skipped: 4,
            score: 17.0,
            maxScore: 25,
            accuracy: 81,
          },
        ],
        rank: 1250,
        percentile: 87,
      };

      setResults(sampleResults);
    } catch (err) {
      setError('Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const handleViewSolutions = () => {
    router.push(`/mock-test/solutions?attemptId=${attemptId}`);
  };

  const handleRetakeTest = () => {
    router.push('/mock-test');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'No results found'}</p>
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
    <ResultsDashboard
      results={results}
      onViewSolutions={handleViewSolutions}
      onRetakeTest={handleRetakeTest}
    />
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
