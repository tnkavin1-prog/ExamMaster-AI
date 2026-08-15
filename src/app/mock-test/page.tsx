// ============================================================================
// Mock Test Dashboard — Main page for CPRI mock tests
// ============================================================================

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Exam {
  id: string;
  code: string;
  name: string;
  durationSec: number;
  totalQuestions: number;
  negativeMarking: number;
}

export default function MockTestDashboard() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      // For now, use hardcoded exam data
      setExams([
        {
          id: '1',
          code: 'CPRI_ASSISTANT_GRADE_II',
          name: 'CPRI Assistant Grade II',
          durationSec: 5400,
          totalQuestions: 100,
          negativeMarking: 0.25,
        },
      ]);
    } catch (err) {
      setError('Failed to load exams');
    } finally {
      setLoading(false);
    }
  };

  const handleStartMock = async (examCode: string) => {
    try {
      // Start attempt
      const response = await fetch('/api/mocks/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user', // In production, get from auth
          examCode,
        }),
      });

      const data = await response.json();

      if (data.success) {
        router.push(`/mock-test/take?attemptId=${data.data.attemptId}`);
      }
    } catch (err) {
      setError('Failed to start mock test');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading exams...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            CPRI Assistant Grade II Mock Tests
          </h1>
          <p className="text-gray-500">
            Practice with exam-pattern questions and detailed analysis
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Exam Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="bg-white rounded-xl shadow-lg overflow-hidden"
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white">
                <h2 className="text-xl font-bold mb-2">{exam.name}</h2>
                <p className="text-blue-100 text-sm">
                  Official Exam Pattern
                </p>
              </div>

              <div className="p-6">
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Duration</span>
                    <span className="font-medium">
                      {exam.durationSec / 60} minutes
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Questions</span>
                    <span className="font-medium">{exam.totalQuestions}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Negative Marking</span>
                    <span className="font-medium">{exam.negativeMarking}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Sections</span>
                    <span className="font-medium">4</span>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-gray-600 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Reasoning (25 questions)
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    General Awareness (25 questions)
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500" />
                    Quantitative Aptitude (25 questions)
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                    English Language (25 questions)
                  </div>
                </div>

                <button
                  onClick={() => handleStartMock(exam.code)}
                  className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Start Mock Test
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Features */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow p-6">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">🎯</span>
            </div>
            <h3 className="font-semibold mb-2">Blueprint-Based</h3>
            <p className="text-sm text-gray-600">
              Questions selected based on official exam blueprint and topic distribution
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">📊</span>
            </div>
            <h3 className="font-semibold mb-2">Detailed Analysis</h3>
            <p className="text-sm text-gray-600">
              Section-wise and topic-wise performance analysis with recommendations
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">⚡</span>
            </div>
            <h3 className="font-semibold mb-2">Adaptive Difficulty</h3>
            <p className="text-sm text-gray-600">
              Difficulty adjusts based on your performance to optimize learning
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
