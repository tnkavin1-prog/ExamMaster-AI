// ============================================================================
// ExamRunner Component — Main component for taking a mock test
// ============================================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Timer } from './Timer';
import { QuestionPalette } from './QuestionPalette';
import { QuestionCard } from './QuestionCard';

interface Question {
  id: string;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  sectionCode: string;
  topicName?: string;
}

interface ExamRunnerProps {
  attemptId: string;
  questions: Question[];
  durationSec: number;
  onComplete: (attemptId: string) => void;
}

export function ExamRunner({
  attemptId,
  questions,
  durationSec,
  onComplete,
}: ExamRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [visited, setVisited] = useState<Set<string>>(new Set([questions[0]?.id]));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentQuestion = questions[currentIndex];

  // Track time spent per question
  const [timeSpent, setTimeSpent] = useState<Record<string, number>>({});
  const [lastVisitTime, setLastVisitTime] = useState(Date.now());

  // Update time spent when moving to different question
  useEffect(() => {
    const now = Date.now();
    const elapsed = Math.floor((now - lastVisitTime) / 1000);

    if (currentQuestion) {
      setTimeSpent((prev) => ({
        ...prev,
        [currentQuestion.id]: (prev[currentQuestion.id] ?? 0) + elapsed,
      }));
    }

    setLastVisitTime(now);
  }, [currentIndex, currentQuestion?.id]);

  const handleSelectOption = useCallback(
    async (optionId: string) => {
      if (!currentQuestion) return;

      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: optionId,
      }));

      // Save to server
      try {
        await fetch('/api/mocks/answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            attemptId,
            questionId: currentQuestion.id,
            sectionCode: currentQuestion.sectionCode,
            selectedOptionId: optionId,
            timeSpentSec: timeSpent[currentQuestion.id] ?? 0,
          }),
        });
      } catch (error) {
        console.error('Failed to save answer:', error);
      }
    },
    [currentQuestion, attemptId, timeSpent]
  );

  const handleMarkForReview = useCallback(() => {
    if (!currentQuestion) return;

    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) {
        next.delete(currentQuestion.id);
      } else {
        next.add(currentQuestion.id);
      }
      return next;
    });
  }, [currentQuestion]);

  const handleNavigate = useCallback(
    (index: number) => {
      if (index >= 0 && index < questions.length) {
        setCurrentIndex(index);
        setVisited((prev) => new Set(prev).add(questions[index].id));
      }
    },
    [questions]
  );

  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/mocks/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId }),
      });

      if (response.ok) {
        onComplete(attemptId);
      }
    } catch (error) {
      console.error('Failed to submit:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [attemptId, onComplete]);

  const handleTimeUp = useCallback(() => {
    handleSubmit();
  }, [handleSubmit]);

  // Build palette data
  const paletteData = questions.map((q, idx) => ({
    questionId: q.id,
    index: idx,
    isAnswered: !!answers[q.id],
    isMarked: marked.has(q.id),
    isVisited: visited.has(q.id),
  }));

  const answeredCount = Object.keys(answers).length;
  const markedCount = marked.size;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold">CPRI Assistant Grade II</h1>
            <span className="text-sm text-gray-500">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <Timer durationSec={durationSec} onTimeUp={handleTimeUp} />

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Test'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
        {/* Question Area */}
        <div className="flex-1">
          {currentQuestion && (
            <QuestionCard
              questionId={currentQuestion.id}
              questionNumber={currentIndex + 1}
              questionText={currentQuestion.questionText}
              options={currentQuestion.options}
              selectedOptionId={answers[currentQuestion.id] ?? null}
              onSelect={handleSelectOption}
              onMarkForReview={handleMarkForReview}
              isMarked={marked.has(currentQuestion.id)}
              sectionCode={currentQuestion.sectionCode}
              topicName={currentQuestion.topicName}
            />
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-4">
            <button
              onClick={() => handleNavigate(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
            >
              ← Previous
            </button>

            <button
              onClick={() => handleNavigate(currentIndex + 1)}
              disabled={currentIndex === questions.length - 1}
              className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
            >
              Next →
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 space-y-4">
          <QuestionPalette
            questions={paletteData}
            currentIndex={currentIndex}
            onSelect={handleNavigate}
          />

          {/* Stats */}
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="font-semibold mb-2">Progress</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Answered:</span>
                <span className="font-medium text-green-600">{answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Marked:</span>
                <span className="font-medium text-purple-600">{markedCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Not Visited:</span>
                <span className="font-medium text-gray-600">
                  {questions.length - visited.size}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
