import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  KeyRound,
  ListChecks,
  RotateCcw,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type { OptionLetter, PdfPaper, TestAttempt } from '../types.ts';
import { formatDurationSeconds, parseAnswerKeyText } from '../utils/mcqParser.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfTestViewerProps {
  paper: PdfPaper;
  onBack: () => void;
  onPaperUpdated: (updated: PdfPaper) => void;
  onAttemptSaved: (attempt: TestAttempt) => void;
}

const LETTERS: readonly OptionLetter[] = ['A', 'B', 'C', 'D'];

export function PdfTestViewer({
  paper,
  onBack,
  onPaperUpdated,
  onAttemptSaved,
}: PdfTestViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.15);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // OMR & Timer State
  const hasOmr = paper.category !== 'Study Notes' || paper.totalQuestions > 0;
  const omrCount = Math.max(paper.totalQuestions, Object.keys(paper.answerKey).length, hasOmr ? 25 : 0);
  const [mobileOmrOpen, setMobileOmrOpen] = useState(false);
  const [omrAnswers, setOmrAnswers] = useState<Record<number, OptionLetter>>({});
  const [secondsLeft, setSecondsLeft] = useState(paper.durationMinutes > 0 ? paper.durationMinutes * 60 : 0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showKeyEditor, setShowKeyEditor] = useState(false);
  const [keyInput, setKeyInput] = useState(() =>
    Object.entries(paper.answerKey)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(' ')
  );
  const [savingKey, setSavingKey] = useState(false);

  const fileUrl = `/api/pdfs/${paper.id}/file`;

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError(null);

    const loadingTask = pdfjsLib.getDocument({ url: fileUrl });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPageNumber(1);
        setLoadingPdf(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfError(err instanceof Error ? err.message : 'Unable to render PDF inline.');
        setLoadingPdf(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy().catch(() => {});
    };
  }, [fileUrl]);

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    pdfDoc.getPage(pageNumber).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const containerWidth = containerRef.current ? Math.max(300, containerRef.current.clientWidth - 24) : 640;
      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = containerWidth / baseViewport.width;
      const effectiveScale = fitScale * scale;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const viewport = page.getViewport({ scale: effectiveScale });
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderTask = page.render({ canvas, canvasContext: ctx, viewport });
      renderTask.promise.catch(() => {});
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, scale]);

  // Timer tick
  useEffect(() => {
    if (!hasOmr || isSubmitted) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (paper.durationMinutes > 0) {
        setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasOmr, isSubmitted, paper.durationMinutes]);

  const answeredCount = Object.keys(omrAnswers).length;
  const answerKeyCount = Object.keys(paper.answerKey).length;

  const gradingSummary = useMemo(() => {
    const keys = paper.answerKey;
    const total = answerKeyCount > 0 ? Math.max(omrCount, answerKeyCount) : omrCount;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    for (let q = 1; q <= total; q++) {
      const userAns = omrAnswers[q];
      const realAns = keys[q];
      if (!realAns) {
        if (!userAns) skipped++;
        continue;
      }
      if (!userAns) {
        skipped++;
      } else if (userAns === realAns) {
        correct++;
      } else {
        wrong++;
      }
    }

    const score = Number((correct * paper.marksPerQuestion - wrong * paper.negativeMarks).toFixed(2));
    const maxScore = Number((answerKeyCount * paper.marksPerQuestion).toFixed(2));
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    return { total, correct, wrong, skipped, score, maxScore, accuracy };
  }, [answerKeyCount, omrAnswers, omrCount, paper.answerKey, paper.marksPerQuestion, paper.negativeMarks]);

  const toggleBubble = (qNum: number, letter: OptionLetter) => {
    if (isSubmitted) return;
    setOmrAnswers((prev) => {
      if (prev[qNum] === letter) {
        const copy = { ...prev };
        delete copy[qNum];
        return copy;
      }
      return { ...prev, [qNum]: letter };
    });
  };

  const handleSaveAnswerKey = async () => {
    const parsed = parseAnswerKeyText(keyInput);
    setSavingKey(true);
    try {
      const res = await fetch(`/api/pdfs/${paper.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answerKey: parsed,
          totalQuestions: Math.max(paper.totalQuestions, Object.keys(parsed).length),
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as PdfPaper;
        onPaperUpdated(updated);
        setShowKeyEditor(false);
      }
    } finally {
      setSavingKey(false);
    }
  };

  const handleSubmitOmr = async () => {
    setIsSubmitted(true);
    if (answerKeyCount === 0) return;

    const numericAnswers: Record<string, number> = {};
    for (const [q, letter] of Object.entries(omrAnswers)) {
      numericAnswers[q] = LETTERS.indexOf(letter);
    }

    const res = await fetch('/api/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceType: 'pdf-omr',
        sourceId: paper.id,
        title: `${paper.title} (PDF OMR)`,
        exam: paper.exam,
        subject: paper.subject,
        totalQuestions: answerKeyCount,
        correctCount: gradingSummary.correct,
        wrongCount: gradingSummary.wrong,
        skippedCount: gradingSummary.skipped,
        score: gradingSummary.score,
        maxScore: gradingSummary.maxScore,
        accuracy: gradingSummary.accuracy,
        timeTakenSeconds: elapsedSeconds,
        answers: numericAnswers,
      }),
    });
    if (res.ok) {
      const saved = (await res.json()) as TestAttempt;
      onAttemptSaved(saved);
    }
  };

  const handleResetOmr = () => {
    setOmrAnswers({});
    setIsSubmitted(false);
    setElapsedSeconds(0);
    setSecondsLeft(paper.durationMinutes > 0 ? paper.durationMinutes * 60 : 0);
  };

  const renderOmrPanel = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Digital OMR Sheet</h3>
          <p className="text-xs text-slate-500 tabular-nums">
            {answeredCount}/{omrCount} marked · {answerKeyCount > 0 ? `${answerKeyCount} keys loaded` : 'No answer key'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowKeyEditor((v) => !v)}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{answerKeyCount > 0 ? 'Edit Key' : 'Add Key'}</span>
          </button>
          {mobileOmrOpen && (
            <button
              type="button"
              onClick={() => setMobileOmrOpen(false)}
              className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close OMR sheet"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showKeyEditor && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2">
          <p className="text-xs text-slate-600">
            Enter answer key (e.g. <span className="font-mono">1:A 2:B 3:C</span> or <span className="font-mono">ABCD...</span>) to auto-score this PDF:
          </p>
          <textarea
            rows={2}
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            className="w-full p-2 text-xs font-mono rounded-lg border border-slate-300 bg-white"
            placeholder="1:A 2:C 3:B 4:D..."
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowKeyEditor(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingKey}
              onClick={handleSaveAnswerKey}
              className="px-3 py-1.5 text-xs font-semibold bg-[#081B4B] text-white rounded-lg hover:bg-[#103488]"
            >
              {savingKey ? 'Saving...' : 'Save Key'}
            </button>
          </div>
        </div>
      )}

      {isSubmitted && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-2.5">
          {answerKeyCount > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Scorecard</span>
                <span className="text-base font-bold font-mono-num text-[#081B4B]">
                  {gradingSummary.score} / {gradingSummary.maxScore}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                  <div className="font-bold font-mono-num">{gradingSummary.correct}</div>
                  <div>Correct</div>
                </div>
                <div className="p-2 rounded-lg bg-red-50 text-red-700">
                  <div className="font-bold font-mono-num">{gradingSummary.wrong}</div>
                  <div>Wrong</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                  <div className="font-bold font-mono-num">{gradingSummary.accuracy}%</div>
                  <div>Accuracy</div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-600">
              Practice finished in <span className="font-mono-num font-semibold">{formatDurationSeconds(elapsedSeconds)}</span>. Add an Answer Key above anytime to auto-grade your OMR bubbles.
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {Array.from({ length: omrCount }, (_, i) => i + 1).map((qNum) => {
          const picked = omrAnswers[qNum];
          const real = paper.answerKey[qNum];
          const showCheck = isSubmitted && real;
          return (
            <div
              key={qNum}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-100 hover:bg-slate-50"
            >
              <span className="w-8 text-xs font-bold font-mono-num text-slate-600">
                {String(qNum).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-1.5">
                {LETTERS.map((letter) => {
                  const isPicked = picked === letter;
                  const isCorrectLetter = showCheck && real === letter;
                  const isWrongPick = showCheck && isPicked && real !== letter;

                  let btnStyle = 'border-slate-300 text-slate-700 bg-white hover:border-[#0F2D6B]';
                  if (isCorrectLetter) {
                    btnStyle = 'border-emerald-600 bg-emerald-600 text-white';
                  } else if (isWrongPick) {
                    btnStyle = 'border-red-600 bg-red-600 text-white';
                  } else if (isPicked) {
                    btnStyle = 'border-[#081B4B] bg-[#081B4B] text-white';
                  }

                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => toggleBubble(qNum, letter)}
                      className={`w-9 h-9 rounded-full border text-xs font-bold transition-colors ${btnStyle}`}
                      aria-label={`Question ${qNum} option ${letter}`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
              <div className="w-5 flex justify-end">
                {showCheck && picked === real && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {showCheck && picked && picked !== real && <XCircle className="w-4 h-4 text-red-600" />}
                {showCheck && !picked && <MinusCircle className="w-4 h-4 text-slate-400" />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-200 flex items-center gap-2 bg-white">
        {isSubmitted ? (
          <button
            type="button"
            onClick={handleResetOmr}
            className="w-full h-11 rounded-xl bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-800"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Practice Again</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmitOmr}
            className="w-full h-11 rounded-xl bg-[#081B4B] text-white text-sm font-semibold hover:bg-[#103488] transition-colors"
          >
            Submit OMR Sheet
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#EEF2F7] flex flex-col">
      {/* Top Bar */}
      <header className="h-14 px-3 sm:px-5 bg-[#081B4B] text-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">{paper.title}</h1>
            <p className="text-[11px] text-blue-200 truncate">
              {paper.exam} · {paper.subject} · {paper.category}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasOmr && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs font-mono-num">
              <Clock className="w-3.5 h-3.5 text-[#F5C518]" />
              <span>
                {paper.durationMinutes > 0
                  ? formatDurationSeconds(secondsLeft)
                  : formatDurationSeconds(elapsedSeconds)}
              </span>
            </div>
          )}
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open Raw</span>
          </a>
          <a
            href={fileUrl}
            download={paper.originalName}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Download PDF"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: PDF Canvas Stage */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* PDF Toolbar */}
          <div className="h-11 px-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-num text-slate-700 px-2">
                Page {numPages > 0 ? pageNumber : 0} / {numPages}
              </span>
              <button
                type="button"
                disabled={pageNumber >= numPages}
                onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-num text-slate-600 w-11 text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Canvas */}
          <div
            ref={containerRef}
            className="flex-1 overflow-auto p-3 flex flex-col items-center bg-slate-200/70"
          >
            {loadingPdf && (
              <div className="my-12 px-5 py-3 rounded-xl bg-white shadow-sm text-sm text-slate-600">
                Loading PDF pages...
              </div>
            )}
            {pdfError && (
              <div className="my-8 max-w-md p-5 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  Could not preview PDF inline ({pdfError})
                </p>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#081B4B] text-white text-sm font-semibold"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open PDF in Device Viewer</span>
                </a>
              </div>
            )}
            {!loadingPdf && !pdfError && (
              <canvas
                ref={canvasRef}
                className="bg-white shadow-md rounded-lg max-w-full"
              />
            )}
          </div>

          {/* Mobile Sticky OMR Trigger Bar */}
          {hasOmr && (
            <div className="lg:hidden px-3 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 pb-safe">
              <div className="flex items-center gap-2 text-xs font-mono-num text-slate-700">
                <Clock className="w-4 h-4 text-[#081B4B]" />
                <span>
                  {paper.durationMinutes > 0
                    ? formatDurationSeconds(secondsLeft)
                    : formatDurationSeconds(elapsedSeconds)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOmrOpen(true)}
                className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-semibold flex items-center gap-2"
              >
                <ListChecks className="w-4 h-4 text-[#F5C518]" />
                <span>OMR Sheet ({answeredCount}/{omrCount})</span>
              </button>
            </div>
          )}
        </div>

        {/* Desktop OMR Side Panel */}
        {hasOmr && (
          <aside className="hidden lg:flex w-[360px] xl:w-[400px] border-l border-slate-200 shrink-0 flex-col">
            {renderOmrPanel()}
          </aside>
        )}
      </div>

      {/* Mobile OMR Drawer */}
      {hasOmr && mobileOmrOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 flex items-end">
          <div className="w-full h-[80dvh] rounded-t-3xl overflow-hidden shadow-2xl bg-white flex flex-col">
            <div className="pt-2.5 pb-1 flex justify-center bg-white">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="flex-1 overflow-hidden">{renderOmrPanel()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
