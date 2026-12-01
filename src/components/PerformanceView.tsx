import React, { useMemo } from 'react';
import { BarChart3, CheckCircle2, FileText, Trash2, Trophy } from 'lucide-react';
import { ALL_SUBJECTS, type McqSet, type SubjectName, type TestAttempt } from '../types.ts';
import { formatDateShort, formatDurationSeconds } from '../utils/mcqParser.ts';

interface PerformanceViewProps {
  attempts: TestAttempt[];
  mcqSets: McqSet[];
  onGoToMcqs: () => void;
  onGoToPdfs: () => void;
  onReviewAttempt: (attempt: TestAttempt) => void;
  onDeleteAttempt: (id: string) => void;
  onClearAllAttempts: () => void;
}

export function PerformanceView({
  attempts,
  mcqSets,
  onGoToMcqs,
  onGoToPdfs,
  onReviewAttempt,
  onDeleteAttempt,
  onClearAllAttempts,
}: PerformanceViewProps) {
  const stats = useMemo(() => {
    if (attempts.length === 0) {
      return {
        totalTests: 0,
        avgAccuracy: 0,
        bestScorePct: 0,
        totalQuestions: 0,
        bySubject: [] as { subject: SubjectName; tests: number; avgAccuracy: number }[],
      };
    }

    const totalTests = attempts.length;
    const avgAccuracy = Math.round(
      attempts.reduce((acc, a) => acc + a.accuracy, 0) / totalTests
    );
    const bestScorePct = Math.round(
      Math.max(
        ...attempts.map((a) => (a.maxScore > 0 ? Math.max(0, (a.score / a.maxScore) * 100) : 0))
      )
    );
    const totalQuestions = attempts.reduce((acc, a) => acc + a.totalQuestions, 0);

    const map = new Map<SubjectName, { sumAcc: number; count: number }>();
    for (const sub of ALL_SUBJECTS) {
      map.set(sub, { sumAcc: 0, count: 0 });
    }
    for (const a of attempts) {
      const cur = map.get(a.subject) ?? { sumAcc: 0, count: 0 };
      cur.sumAcc += a.accuracy;
      cur.count += 1;
      map.set(a.subject, cur);
    }

    const bySubject = Array.from(map.entries())
      .filter(([, val]) => val.count > 0)
      .map(([subject, val]) => ({
        subject,
        tests: val.count,
        avgAccuracy: Math.round(val.sumAcc / val.count),
      }));

    return { totalTests, avgAccuracy, bestScorePct, totalQuestions, bySubject };
  }, [attempts]);

  if (attempts.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center max-w-xl mx-auto my-6 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-[#081B4B] flex items-center justify-center mx-auto">
          <BarChart3 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">No Test Attempts Yet</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your real accuracy, subject-wise scores, and test history will appear here automatically once you complete an MCQ test or PDF OMR sheet.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
          <button
            type="button"
            onClick={onGoToMcqs}
            className="h-11 px-4 rounded-xl bg-[#081B4B] text-white text-sm font-semibold hover:bg-[#103488]"
          >
            Go to MCQ Tests
          </button>
          <button
            type="button"
            onClick={onGoToPdfs}
            className="h-11 px-4 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
          >
            Go to PDF Papers
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Performance Report</h2>
          <p className="text-xs text-slate-500">
            Calculated directly from your completed MCQ and PDF OMR attempts
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAllAttempts}
          className="h-10 px-3.5 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset History</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Tests Completed</div>
          <div className="text-2xl font-extrabold font-mono-num text-[#081B4B] mt-1">
            {stats.totalTests}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Average Accuracy</div>
          <div className="text-2xl font-extrabold font-mono-num text-emerald-700 mt-1">
            {stats.avgAccuracy}%
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Best Score</div>
          <div className="text-2xl font-extrabold font-mono-num text-[#0F2D6B] mt-1">
            {stats.bestScorePct}%
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Questions Practiced</div>
          <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
            {stats.totalQuestions}
          </div>
        </div>
      </div>

      {/* Subject Breakdown */}
      {stats.bySubject.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#D9A404]" />
            <h3 className="text-sm font-bold text-slate-900">Subject-wise Accuracy</h3>
          </div>
          <div className="space-y-3">
            {stats.bySubject.map((row) => (
              <div key={row.subject} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{row.subject}</span>
                  <span className="font-mono-num text-slate-600">
                    {row.avgAccuracy}% · {row.tests} {row.tests === 1 ? 'test' : 'tests'}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F2D6B]"
                    style={{ width: `${Math.max(4, row.avgAccuracy)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attempt History */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Attempt History</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {attempts.map((a) => {
            const canReviewMcq =
              a.sourceType === 'mcq' && mcqSets.some((s) => s.id === a.sourceId);
            return (
              <div
                key={a.id}
                className="p-4 sm:px-5 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    {a.sourceType === 'pdf-omr' ? (
                      <FileText className="w-4 h-4 text-sky-700 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    )}
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {a.title}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {a.exam} · {a.subject} · {formatDateShort(a.completedAt)} ·{' '}
                    {formatDurationSeconds(a.timeTakenSeconds)}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono-num text-[#081B4B]">
                      {a.score} / {a.maxScore}
                    </div>
                    <div className="text-[11px] font-mono-num text-emerald-700">
                      {a.accuracy}% accuracy ({a.correctCount}C / {a.wrongCount}W)
                    </div>
                  </div>
                  {canReviewMcq && (
                    <button
                      type="button"
                      onClick={() => onReviewAttempt(a)}
                      className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Review
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteAttempt(a.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    aria-label="Delete attempt"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
