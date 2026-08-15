// ============================================================================
// SolutionReview Component — Shows detailed solutions after test
// ============================================================================

'use client';

import { useState } from 'react';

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

interface SolutionReviewProps {
  questions: Question[];
  answers: Answer[];
  onClose?: () => void;
}

export function SolutionReview({
  questions,
  answers,
  onClose,
}: SolutionReviewProps) {
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const filteredQuestions = questions.filter((q) => {
    const answer = answerMap.get(q.id);
    switch (filter) {
      case 'correct':
        return answer?.isCorrect;
      case 'wrong':
        return answer && !answer.isCorrect && answer.selectedOptionId;
      case 'skipped':
        return !answer?.selectedOptionId;
      default:
        return true;
    }
  });

  const stats = {
    total: questions.length,
    correct: answers.filter((a) => a.isCorrect).length,
    wrong: answers.filter((a) => !a.isCorrect && a.selectedOptionId).length,
    skipped: questions.length - answers.length,
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Solution Review</h1>
            <p className="text-gray-500">
              Review your answers and learn from solutions
            </p>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              ✕ Close
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex gap-4">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'all'
                  ? 'bg-gray-800 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setFilter('correct')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'correct'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Correct ({stats.correct})
            </button>
            <button
              onClick={() => setFilter('wrong')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'wrong'
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Wrong ({stats.wrong})
            </button>
            <button
              onClick={() => setFilter('skipped')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'skipped'
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Skipped ({stats.skipped})
            </button>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-4">
          {filteredQuestions.map((question) => {
            const answer = answerMap.get(question.id);
            const isExpanded = expandedId === question.id;

            return (
              <div
                key={question.id}
                className={`bg-white rounded-xl shadow p-6 border-l-4 ${
                  answer?.isCorrect
                    ? 'border-green-500'
                    : answer?.selectedOptionId
                    ? 'border-red-500'
                    : 'border-orange-400'
                }`}
              >
                {/* Question Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-600">
                      Q{question.questionNumber}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        answer?.isCorrect
                          ? 'bg-green-100 text-green-800'
                          : answer?.selectedOptionId
                          ? 'bg-red-100 text-red-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {answer?.isCorrect
                        ? '✓ Correct'
                        : answer?.selectedOptionId
                        ? '✗ Wrong'
                        : '○ Skipped'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {question.sectionCode}
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      setExpandedId(isExpanded ? null : question.id)
                    }
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    {isExpanded ? 'Show Less' : 'Show Solution'}
                  </button>
                </div>

                {/* Question Text */}
                <p className="text-gray-800 mb-4">{question.questionText}</p>

                {/* Options */}
                <div className="space-y-2 mb-4">
                  {question.options.map((option, idx) => {
                    const isSelected = answer?.selectedOptionId === option.id;
                    const isCorrect = option.isCorrect;

                    return (
                      <div
                        key={option.id}
                        className={`flex items-center gap-3 p-3 rounded-lg ${
                          isCorrect
                            ? 'bg-green-50 border border-green-200'
                            : isSelected
                            ? 'bg-red-50 border border-red-200'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <span className="font-medium text-gray-600">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="flex-1">{option.text}</span>
                        {isCorrect && (
                          <span className="text-green-600 font-medium">✓</span>
                        )}
                        {isSelected && !isCorrect && (
                          <span className="text-red-500 font-medium">✗</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation (expanded) */}
                {isExpanded && question.explanation && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-800 mb-2">
                      Explanation
                    </h4>
                    <p className="text-blue-700">{question.explanation}</p>
                  </div>
                )}

                {/* Time spent */}
                {answer && (
                  <div className="text-xs text-gray-500 mt-2">
                    Time spent: {answer.timeSpentSec}s
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
