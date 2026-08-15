// ============================================================================
// QuestionPalette Component — Shows question navigation and status
// ============================================================================

'use client';

interface QuestionStatus {
  questionId: string;
  index: number;
  isAnswered: boolean;
  isMarked: boolean;
  isVisited: boolean;
}

interface QuestionPaletteProps {
  questions: QuestionStatus[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

export function QuestionPalette({
  questions,
  currentIndex,
  onSelect,
}: QuestionPaletteProps) {
  const answered = questions.filter((q) => q.isAnswered).length;
  const marked = questions.filter((q) => q.isMarked).length;
  const notAnswered = questions.filter(
    (q) => q.isVisited && !q.isAnswered && !q.isMarked
  ).length;
  const notVisited = questions.filter((q) => !q.isVisited).length;

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-semibold mb-3">Question Palette</h3>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 text-xs mb-4">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-green-500" />
          <span>Answered ({answered})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-purple-500" />
          <span>Marked ({marked})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-red-400" />
          <span>Not Answered ({notAnswered})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-gray-300" />
          <span>Not Visited ({notVisited})</span>
        </div>
      </div>

      {/* Question Grid */}
      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => (
          <button
            key={q.questionId}
            onClick={() => onSelect(idx)}
            className={`w-10 h-10 rounded font-medium text-sm transition-colors ${
              idx === currentIndex
                ? 'ring-2 ring-blue-500 ring-offset-2'
                : ''
            } ${
              q.isMarked
                ? 'bg-purple-500 text-white'
                : q.isAnswered
                ? 'bg-green-500 text-white'
                : q.isVisited
                ? 'bg-red-400 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
