import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Grid,
  MinusCircle,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { McqSet, TestAttempt } from '../types.ts';
import { formatDurationSeconds } from '../utils/mcqParser.ts';

interface McqTestRunnerProps {
  mcqSet: McqSet;
  reviewAttempt?: TestAttempt | null;
  onExit: () => void;
  onAttemptSaved: (attempt: TestAttempt) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function McqTestRunner({
  mcqSet,
  reviewAttempt = null,
  onExit,
  onAttemptSaved,
}: McqTestRunnerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(() => reviewAttempt?.answers ?? {});
  const [markedIds, setMarkedIds] = useState<Set<string>>(() => new Set());
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() =>
    new Set(mcqSet.questions[0] ? [mcqSet.questions[0].id] : [])
  );
  const [secondsLeft, setSecondsLeft] = useState(mcqSet.durationMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(reviewAttempt?.timeTakenSeconds ?? 0);
  const [submitted, setSubmitted] = useState(Boolean(reviewAttempt));
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');

  const questions = mcqSet.questions;
  const activeQ = questions[currentIdx];

  const goToIndex = (next: number) => {
    const clamped = Math.max(0, Math.min(questions.length - 1, next));
    setCurrentIdx(clamped);
    const q = questions[clamped];
    if (q) {
      setVisitedIds((prev) => new Set(prev).add(q.id));
    }
  };

  const results = useMemo(() => {
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    for (const q of questions) {
      const picked = answers[q.id];
      if (picked === undefined) {
        skippedCount++;
      } else if (picked === q.correctIndex) {
        correctCount++;
      } else {
        wrongCount++;
      }
    }

    const score = Number(
      (correctCount * mcqSet.marksPerQuestion - wrongCount * mcqSet.negativeMarks).toFixed(2)
    );
    const maxScore = Number((questions.length * mcqSet.marksPerQuestion).toFixed(2));
    const attempted = correctCount + wrongCount;
    const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;

    return { correctCount, wrongCount, skippedCount, score, maxScore, accuracy };
  }, [answers, mcqSet.marksPerQuestion, mcqSet.negativeMarks, questions]);

  const handleSubmitTest = async () => {
    if (submitted) return;
    setSubmitted(true);
    setConfirmSubmit(false);
    setPaletteOpen(false);

    const res = await fetch('/api/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceType: 'mcq',
        sourceId: mcqSet.id,
        title: mcqSet.title,
        exam: mcqSet.exam,
        subject: mcqSet.subject,
        totalQuestions: questions.length,
        correctCount: results.correctCount,
        wrongCount: results.wrongCount,
        skippedCount: results.skippedCount,
        score: results.score,
        maxScore: results.maxScore,
        accuracy: results.accuracy,
        timeTakenSeconds: elapsedSeconds,
        answers,
      }),
    });

    if (res.ok) {
      const saved = (await res.json()) as TestAttempt;
      onAttemptSaved(saved);
    }
  };

  useEffect(() => {
    if (submitted) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [submitted]);

  useEffect(() => {
    if (!submitted && secondsLeft === 0) {
      handleSubmitTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, submitted]);

  const selectOption = (optionIndex: number) => {
    if (submitted || !activeQ) return;
    setAnswers((prev) => ({ ...prev, [activeQ.id]: optionIndex }));
  };

  const clearResponse = () => {
    if (submitted || !activeQ) return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[activeQ.id];
      return copy;
    });
  };

  const toggleMarkForReview = () => {
    if (!activeQ) return;
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(activeQ.id)) next.delete(activeQ.id);
      else next.add(activeQ.id);
      return next;
    });
  };

  const restartTest = () => {
    setAnswers({});
    setMarkedIds(new Set());
    setVisitedIds(new Set(questions[0] ? [questions[0].id] : []));
    setCurrentIdx(0);
    setSecondsLeft(mcqSet.durationMinutes * 60);
    setElapsedSeconds(0);
    setSubmitted(false);
    setReviewFilter('all');
  };

  if (submitted) {
    const filteredQuestions = questions
      .map((q, idx) => ({ q, idx, picked: answers[q.id] }))
      .filter(({ q, picked }) => {
        if (reviewFilter === 'correct') return picked === q.correctIndex;
        if (reviewFilter === 'wrong') return picked !== undefined && picked !== q.correctIndex;
        if (reviewFilter === 'skipped') return picked === undefined;
        return true;
      });

    return (
      <div className="fixed inset-0 z-50 bg-[#F4F6FB] flex flex-col overflow-hidden">
        <header className="h-14 px-4 bg-[#081B4B] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold truncate">{mcqSet.title}</h1>
              <p className="text-[11px] text-blue-200 truncate">Result & Solution Review</p>
            </div>
          </div>
          <button
            type="button"
            onClick={restartTest}
            className="h-9 px-3 rounded-lg bg-[#F5C518] text-[#081B4B] text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Re-attempt</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Scorecard */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <span className="text-xs font-semibold text-slate-500">
                    {mcqSet.exam} · {mcqSet.subject}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">Test Scorecard</h2>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold font-mono-num text-[#081B4B]">
                    {results.score} / {results.maxScore}
                  </div>
                  <div className="text-xs text-slate-500 font-mono-num">
                    Time: {formatDurationSeconds(elapsedSeconds)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <div className="text-lg font-bold font-mono-num text-emerald-700">{results.correctCount}</div>
                  <div className="text-xs text-emerald-800">Correct</div>
                </div>
                <div className="p-3 rounded-xl bg-red-50 border border-red-100">
                  <div className="text-lg font-bold font-mono-num text-red-700">{results.wrongCount}</div>
                  <div className="text-xs text-red-800">Wrong</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                  <div className="text-lg font-bold font-mono-num text-slate-700">{results.skippedCount}</div>
                  <div className="text-xs text-slate-600">Skipped</div>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-100">
                  <div className="text-lg font-bold font-mono-num text-sky-700">{results.accuracy}%</div>
                  <div className="text-xs text-sky-800">Accuracy</div>
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
              {(
                [
                  { id: 'all', label: `All (${questions.length})` },
                  { id: 'correct', label: `Correct (${results.correctCount})` },
                  { id: 'wrong', label: `Wrong (${results.wrongCount})` },
                  { id: 'skipped', label: `Skipped (${results.skippedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    reviewFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Question Solutions */}
            <div className="space-y-3 pb-10">
              {filteredQuestions.map(({ q, idx, picked }) => {
                const isCorrect = picked === q.correctIndex;
                const isSkipped = picked === undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                        <span className="font-mono-num text-slate-500 mr-2">Q{idx + 1}.</span>
                        {q.question}
                      </p>
                      <span className="shrink-0 flex items-center gap-1 text-xs font-semibold">
                        {isSkipped ? (
                          <span className="text-slate-500 flex items-center gap-1">
                            <MinusCircle className="w-4 h-4" /> Skipped
                          </span>
                        ) : isCorrect ? (
                          <span className="text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Correct
                          </span>
                        ) : (
                          <span className="text-red-600 flex items-center gap-1">
                            <XCircle className="w-4 h-4" /> Wrong
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isRealCorrect = optIdx === q.correctIndex;
                        const isUserWrong = picked === optIdx && !isRealCorrect;
                        let style = 'border-slate-200 bg-slate-50/50 text-slate-700';
                        if (isRealCorrect) {
                          style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                        } else if (isUserWrong) {
                          style = 'border-red-400 bg-red-50 text-red-900';
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`px-3 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${style}`}
                          >
                            <span className="font-mono-num font-bold">{LETTERS[optIdx]}.</span>
                            <span className="flex-1">{opt}</span>
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 text-xs text-slate-700 leading-relaxed">
                        <span className="font-semibold text-sky-900">Explanation: </span>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#F4F6FB] flex flex-col">
      {/* Exam Header */}
      <header className="h-14 px-3 sm:px-5 bg-[#081B4B] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 shrink-0"
            aria-label="Exit test"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">{mcqSet.title}</h1>
            <p className="text-[11px] text-blue-200 truncate">
              {mcqSet.exam} · {mcqSet.subject} · +{mcqSet.marksPerQuestion} / -{mcqSet.negativeMarks}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-mono-num font-semibold flex items-center gap-1.5 ${
              secondsLeft <= 60 ? 'bg-red-600 text-white' : 'bg-white/10 text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#F5C518]" />
            <span>{formatDurationSeconds(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen((v) => !v)}
            className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Question palette"
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="h-9 px-3.5 rounded-lg bg-[#F5C518] text-[#081B4B] text-xs font-bold hover:bg-[#eab308]"
          >
            Submit
          </button>
        </div>
      </header>

      {/* Body Split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Question Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeQ && (
            <div data-anim-slot="questionCard" className="max-w-2xl mx-auto space-y-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono-num font-bold text-[#081B4B]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                {activeQ.topic && <span>Topic: {activeQ.topic}</span>}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-5">
                <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                  {activeQ.question}
                </p>

                <div className="space-y-2.5">
                  {activeQ.options.map((opt, idx) => {
                    const isSelected = answers[activeQ.id] === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => selectOption(idx)}
                        className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center gap-3.5 transition-colors ${
                          isSelected
                            ? 'border-[#081B4B] bg-[#081B4B]/5 ring-2 ring-[#081B4B]/20'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#081B4B] border-[#081B4B] text-white'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {LETTERS[idx]}
                        </span>
                        <span className="text-sm text-slate-900 leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Desktop Question Palette */}
        <aside className="hidden lg:flex w-80 bg-white border-l border-slate-200 flex-col shrink-0">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">Question Palette</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {Object.keys(answers).length} answered · {markedIds.size} marked
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isMarked = markedIds.has(q.id);
                const isVisited = visitedIds.has(q.id);
                const isCurrent = idx === currentIdx;

                let tileStyle = 'bg-slate-100 text-slate-700 border-slate-200';
                if (isMarked && isAnswered) {
                  tileStyle = 'bg-purple-600 text-white border-purple-600';
                } else if (isMarked) {
                  tileStyle = 'bg-amber-500 text-white border-amber-500';
                } else if (isAnswered) {
                  tileStyle = 'bg-emerald-600 text-white border-emerald-600';
                } else if (isVisited) {
                  tileStyle = 'bg-red-50 text-red-700 border-red-200';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className={`h-10 rounded-lg border text-xs font-mono-num font-bold transition-transform ${tileStyle} ${
                      isCurrent ? 'ring-2 ring-[#081B4B] ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 space-y-2 text-[11px] text-slate-600">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Answered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500 inline-block" /> Marked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-200 inline-block" /> Unvisited
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Action Bar */}
      <footer className="px-3 sm:px-5 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0 pb-safe">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={clearResponse}
            className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
          <button
            type="button"
            onClick={toggleMarkForReview}
            className={`h-10 px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 ${
              activeQ && markedIds.has(activeQ.id)
                ? 'border-amber-500 bg-amber-50 text-amber-800'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mark</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => goToIndex(currentIdx - 1)}
            className="h-10 px-3.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => goToIndex(currentIdx + 1)}
              className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-semibold flex items-center gap-1 hover:bg-[#103488]"
            >
              <span>Save & Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              Finish & Submit
            </button>
          )}
        </div>
      </footer>

      {/* Mobile Palette Sheet */}
      {paletteOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 flex items-end">
          <div className="w-full max-h-[75dvh] bg-white rounded-t-3xl p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">
                Question Palette ({Object.keys(answers).length}/{questions.length})
              </h3>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-4 overflow-y-auto grid grid-cols-6 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isMarked = markedIds.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      goToIndex(idx);
                      setPaletteOpen(false);
                    }}
                    className={`h-11 rounded-xl border text-xs font-mono-num font-bold ${
                      isMarked
                        ? 'bg-amber-500 text-white border-amber-500'
                        : isAnswered
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                    } ${idx === currentIdx ? 'ring-2 ring-[#081B4B]' : ''}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmit && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Submit Test?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              You have answered <span className="font-mono-num font-bold">{Object.keys(answers).length}</span> out of{' '}
              <span className="font-mono-num font-bold">{questions.length}</span> questions.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="h-10 px-4 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Resume Test
              </button>
              <button
                type="button"
                onClick={handleSubmitTest}
                className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-semibold hover:bg-[#103488]"
              >
                Submit & See Score
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
