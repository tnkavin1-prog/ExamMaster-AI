// ============================================================================
// QuestionCard Component — Displays a single question with options
// ============================================================================

'use client';

interface Option {
  id: string;
  text: string;
}

interface QuestionCardProps {
  questionId: string;
  questionNumber: number;
  questionText: string;
  options: Option[];
  selectedOptionId: string | null;
  onSelect: (optionId: string) => void;
  onMarkForReview: () => void;
  isMarked: boolean;
  sectionCode: string;
  topicName?: string;
}

export function QuestionCard({
  questionId,
  questionNumber,
  questionText,
  options,
  selectedOptionId,
  onSelect,
  onMarkForReview,
  isMarked,
  sectionCode,
  topicName,
}: QuestionCardProps) {
  const sectionColors: Record<string, string> = {
    REASONING: 'bg-blue-100 text-blue-800',
    GA: 'bg-green-100 text-green-800',
    QUANT: 'bg-orange-100 text-orange-800',
    ENGLISH: 'bg-purple-100 text-purple-800',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold">Q{questionNumber}</span>
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              sectionColors[sectionCode] ?? 'bg-gray-100'
            }`}
          >
            {sectionCode}
          </span>
          {topicName && (
            <span className="text-xs text-gray-500">{topicName}</span>
          )}
        </div>

        <button
          onClick={onMarkForReview}
          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
            isMarked
              ? 'bg-purple-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {isMarked ? '★ Marked' : '☆ Mark for Review'}
        </button>
      </div>

      {/* Question */}
      <div className="mb-6">
        <p className="text-gray-800 text-lg leading-relaxed">{questionText}</p>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {options.map((option, idx) => (
          <label
            key={option.id}
            className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
              selectedOptionId === option.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <input
              type="radio"
              name={`question-${questionId}`}
              checked={selectedOptionId === option.id}
              onChange={() => onSelect(option.id)}
              className="mt-1"
            />
            <span className="text-gray-800">
              <span className="font-medium mr-2">
                {String.fromCharCode(65 + idx)}.
              </span>
              {option.text}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
