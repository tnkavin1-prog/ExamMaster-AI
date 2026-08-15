// ============================================================================
// ResultsDashboard Component — Displays detailed results and analysis
// ============================================================================

'use client';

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

interface ResultsDashboardProps {
  results: ResultsData;
  onViewSolutions?: () => void;
  onRetakeTest?: () => void;
}

export function ResultsDashboard({
  results,
  onViewSolutions,
  onRetakeTest,
}: ResultsDashboardProps) {
  const accuracy = Math.round(
    (results.totalCorrect / (results.totalCorrect + results.totalWrong + results.totalSkipped)) * 100
  );

  const hours = Math.floor(results.timeSpentSec / 3600);
  const minutes = Math.floor((results.timeSpentSec % 3600) / 60);
  const seconds = results.timeSpentSec % 60;

  const getScoreColor = (score: number, max: number) => {
    const pct = (score / max) * 100;
    if (pct >= 80) return 'text-green-600';
    if (pct >= 60) return 'text-blue-600';
    if (pct >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Test Results
          </h1>
          <p className="text-gray-500">
            CPRI Assistant Grade II Mock Test
          </p>
        </div>

        {/* Score Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-6 text-center">
            <div className={`text-4xl font-bold ${getScoreColor(results.totalScore, results.maxScore)}`}>
              {results.totalScore.toFixed(1)}
            </div>
            <div className="text-gray-500 mt-1">Total Score</div>
            <div className="text-sm text-gray-400">out of {results.maxScore}</div>
          </div>

          <div className="bg-white rounded-xl shadow p-6 text-center">
            <div className="text-4xl font-bold text-blue-600">{accuracy}%</div>
            <div className="text-gray-500 mt-1">Accuracy</div>
          </div>

          <div className="bg-white rounded-xl shadow p-6 text-center">
            <div className="text-4xl font font-bold text-green-600">
              {results.totalCorrect}
            </div>
            <div className="text-gray-500 mt-1">Correct</div>
          </div>

          <div className="bg-white rounded-xl shadow p-6 text-center">
            <div className="text-4xl font-bold text-red-500">
              {results.totalWrong}
            </div>
            <div className="text-gray-500 mt-1">Wrong</div>
          </div>
        </div>

        {/* Time and Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-semibold text-gray-700 mb-2">Time Taken</h3>
            <div className="text-2xl font-mono">
              {hours}h {minutes}m {seconds}s
            </div>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-semibold text-gray-700 mb-2">Questions Attempted</h3>
            <div className="text-2xl">
              {results.totalCorrect + results.totalWrong} / {results.totalCorrect + results.totalWrong + results.totalSkipped}
            </div>
          </div>

          {results.rank && (
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold text-gray-700 mb-2">Estimated Rank</h3>
              <div className="text-2xl">#{results.rank}</div>
              {results.percentile && (
                <div className="text-sm text-gray-500">
                  Top {results.percentile}%
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section-wise Analysis */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Section-wise Analysis
          </h2>

          <div className="space-y-4">
            {results.sections.map((section) => (
              <div
                key={section.code}
                className="border rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{section.name}</h3>
                  <span className={`text-lg font-bold ${getScoreColor(section.score, section.maxScore)}`}>
                    {section.score.toFixed(1)} / {section.maxScore}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Correct:</span>{' '}
                    <span className="font-medium text-green-600">{section.correct}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Wrong:</span>{' '}
                    <span className="font-medium text-red-500">{section.wrong}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Skipped:</span>{' '}
                    <span className="font-medium text-gray-600">{section.skipped}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Accuracy:</span>{' '}
                    <span className="font-medium">{section.accuracy}%</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${section.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-center">
          {onViewSolutions && (
            <button
              onClick={onViewSolutions}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              View Solutions
            </button>
          )}

          {onRetakeTest && (
            <button
              onClick={onRetakeTest}
              className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300"
            >
              Retake Test
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
