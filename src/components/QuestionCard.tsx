import type { ClientQuestion } from '@/lib/types';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const DIFF_CLASS: Record<string, string> = {
  EASY: 'bg-green-50 text-green-700',
  MEDIUM: 'bg-amber-50 text-amber-700',
  HARD: 'bg-red-50 text-red-700',
};

interface Props {
  question: ClientQuestion;
  questionNumber: number;
  selectedIndex: number | null; // original-space index
  onSelect: (displayIndex: number) => void;
  marksPerCorrect: number;
  negativePerWrong: number;
  revealed?: boolean; // practice mode feedback
}

export default function QuestionCard({
  question,
  questionNumber,
  selectedIndex,
  onSelect,
  marksPerCorrect,
  negativePerWrong,
  revealed = false,
}: Props) {
  const correctIndex = question.correctOptionIndex;

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {question.subject}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {question.topic}
        </span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${DIFF_CLASS[question.difficulty]}`}
        >
          {question.difficulty}
        </span>
        <span className="ml-auto text-xs text-slate-400">
          +{marksPerCorrect} / −{negativePerWrong}
        </span>
      </div>

      <h2 className="mt-4 text-base font-semibold leading-relaxed sm:text-lg">
        Q{questionNumber}. {question.text}
      </h2>

      <div className="mt-5 space-y-2.5">
        {question.options.map((opt, displayIdx) => {
          const selected = selectedIndex === opt.order;
          const isCorrect = revealed && correctIndex === opt.order;
          const isWrongPick = revealed && selected && correctIndex !== opt.order;

          const cls = isCorrect
            ? 'border-green-500 bg-green-50 ring-1 ring-green-500'
            : isWrongPick
              ? 'border-red-400 bg-red-50 ring-1 ring-red-400'
              : selected
                ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50';

          return (
            <button
              key={opt.id}
              type="button"
              disabled={revealed}
              onClick={() => onSelect(displayIdx)}
              className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition sm:text-base ${cls} ${revealed ? 'cursor-default' : ''}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCorrect
                    ? 'bg-green-600 text-white'
                    : isWrongPick
                      ? 'bg-red-500 text-white'
                      : selected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                }`}
              >
                {OPTION_LETTERS[displayIdx]}
              </span>
              <span className="pt-0.5">{opt.text}</span>
              {isCorrect && <span className="ml-auto text-xs font-bold text-green-600">✓</span>}
              {isWrongPick && <span className="ml-auto text-xs font-bold text-red-600">✗</span>}
            </button>
          );
        })}
      </div>

      {revealed && question.explanation && (
        <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <span className="font-semibold text-slate-700">Explanation: </span>
          {question.explanation}
        </div>
      )}
    </div>
  );
}