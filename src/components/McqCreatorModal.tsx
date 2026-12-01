import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_SUBJECTS,
  EXAM_CATEGORIES,
  type ExamCategory,
  type McqQuestion,
  type McqResourceCategory,
  type McqSet,
  type SubjectName,
} from '../types.ts';
import { parseBulkMcqs } from '../utils/mcqParser.ts';

interface McqCreatorModalProps {
  existingSet?: McqSet | null;
  defaultExam?: ExamCategory;
  defaultSubject?: SubjectName;
  defaultCategory?: McqResourceCategory;
  initialMode?: 'single' | 'bulk';
  onClose: () => void;
  onSaved: (saved: McqSet) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const BULK_FORMAT_GUIDE = `Q1. Which river is known as the lifeline of Madhya Pradesh?
A) Chambal
B) Narmada
C) Betwa
D) Son
Ans: B
Exp: The Narmada River flows through central Madhya Pradesh and is called its lifeline.`;

export function McqCreatorModal({
  existingSet = null,
  defaultExam = 'SSC',
  defaultSubject = 'Maths',
  defaultCategory = 'Subject Quiz',
  initialMode = 'single',
  onClose,
  onSaved,
}: McqCreatorModalProps) {
  const [title, setTitle] = useState(existingSet?.title ?? '');
  const [exam, setExam] = useState<ExamCategory>(existingSet?.exam ?? defaultExam);
  const [subject, setSubject] = useState<SubjectName>(existingSet?.subject ?? defaultSubject);
  const [category, setCategory] = useState<McqResourceCategory>(existingSet?.category ?? defaultCategory);
  const [durationMinutes, setDurationMinutes] = useState(String(existingSet?.durationMinutes ?? 15));
  const [marksPerQuestion, setMarksPerQuestion] = useState(String(existingSet?.marksPerQuestion ?? 2));
  const [negativeMarks, setNegativeMarks] = useState(String(existingSet?.negativeMarks ?? 0.5));
  const [questions, setQuestions] = useState<McqQuestion[]>(existingSet?.questions ?? []);

  const [entryMode, setEntryMode] = useState<'single' | 'bulk'>(initialMode);
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [explanation, setExplanation] = useState('');
  const [topic, setTopic] = useState('');

  const [bulkText, setBulkText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const bulkParsed = useMemo(() => parseBulkMcqs(bulkText), [bulkText]);

  const handleAddSingleQuestion = () => {
    const trimmedQ = qText.trim();
    const opts: [string, string, string, string] = [
      optA.trim(),
      optB.trim(),
      optC.trim(),
      optD.trim(),
    ];

    if (!trimmedQ || opts.some((o) => !o)) {
      setError('Enter the question and all 4 options (A, B, C, D).');
      return;
    }

    setError(null);
    const newQ: McqQuestion = {
      id: crypto.randomUUID(),
      question: trimmedQ,
      options: opts,
      correctIndex,
      explanation: explanation.trim() || undefined,
      topic: topic.trim() || undefined,
    };

    setQuestions((prev) => [...prev, newQ]);
    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIndex(0);
    setExplanation('');
    setTopic('');
  };

  const handleImportBulk = () => {
    if (bulkParsed.questions.length === 0) {
      setError('No complete questions detected. Check the format guide.');
      return;
    }
    setError(null);
    setQuestions((prev) => [...prev, ...bulkParsed.questions]);
    setBulkText('');
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleSaveSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for this MCQ test set.');
      return;
    }
    if (questions.length === 0) {
      setError('Add at least 1 MCQ question before saving.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        exam,
        subject,
        category,
        durationMinutes: Math.max(1, Number(durationMinutes) || 15),
        marksPerQuestion: Math.max(0.25, Number(marksPerQuestion) || 1),
        negativeMarks: Math.max(0, Number(negativeMarks) || 0),
        questions,
      };

      const url = existingSet ? `/api/mcqs/${existingSet.id}` : '/api/mcqs';
      const method = existingSet ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not save MCQ set.');
      }

      onSaved(data as McqSet);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mcq-creator-title"
    >
      <div
        data-anim-slot="modalSheet"
        className="w-full sm:max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="mcq-creator-title" className="text-lg font-bold text-slate-900">
              {existingSet ? 'Edit MCQ Test Set' : 'Create MCQ Test Set'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {questions.length} {questions.length === 1 ? 'question' : 'questions'} in set
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveSet} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Set Details */}
          <div className="space-y-3">
            <div>
              <label htmlFor="mcq-set-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Test Set Title
              </label>
              <input
                id="mcq-set-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SSC Percentage & Profit Loss Practice Set"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Exam</label>
                <select
                  value={exam}
                  onChange={(e) => setExam(e.target.value as ExamCategory)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {EXAM_CATEGORIES.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectName)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {ALL_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Test Type</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as McqResourceCategory)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Subject Quiz">Subject Quiz</option>
                  <option value="PYQ">PYQ</option>
                  <option value="Mock Test">Mock Test</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Time (mins)</label>
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">+ Marks / Q</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="10"
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">- Negative</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="5"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                />
              </div>
            </div>
          </div>

          {/* Question Input Switch */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setEntryMode('single')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    entryMode === 'single'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Single Question
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('bulk')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    entryMode === 'bulk'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bulk Import (Text / JSON)
                </button>
              </div>
            </div>

            {entryMode === 'single' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Question Text (English / हिंदी)
                  </label>
                  <textarea
                    rows={2}
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Type the question..."
                    className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { idx: 0 as const, val: optA, set: setOptA, label: 'Option A' },
                    { idx: 1 as const, val: optB, set: setOptB, label: 'Option B' },
                    { idx: 2 as const, val: optC, set: setOptC, label: 'Option C' },
                    { idx: 3 as const, val: optD, set: setOptD, label: 'Option D' },
                  ].map((item) => {
                    const isCorrect = correctIndex === item.idx;
                    return (
                      <div key={item.idx} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCorrectIndex(item.idx)}
                          className={`w-10 h-10 rounded-xl border text-xs font-bold shrink-0 flex items-center justify-center transition-colors ${
                            isCorrect
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-slate-500'
                          }`}
                          title="Mark as correct option"
                        >
                          {isCorrect ? <Check className="w-4 h-4" /> : OPTION_LETTERS[item.idx]}
                        </button>
                        <input
                          type="text"
                          value={item.val}
                          onChange={(e) => item.set(e.target.value)}
                          placeholder={item.label}
                          className="flex-1 h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  Tap A, B, C, or D button on the left to mark the correct answer (currently Option {OPTION_LETTERS[correctIndex]}).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Topic (optional, e.g. Trigonometry)"
                    className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Solution / Explanation (optional)"
                    className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddSingleQuestion}
                    className="h-10 px-4 rounded-xl bg-[#0F2D6B] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#081B4B]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Question to Set</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs text-slate-600">
                    Paste questions in <span className="font-semibold">Q1. / A) B) C) D) / Ans:</span> format or JSON array.
                  </span>
                  <button
                    type="button"
                    onClick={() => setBulkText(BULK_FORMAT_GUIDE)}
                    className="text-xs font-semibold text-[#0F2D6B] hover:underline flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Insert Format Example</span>
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Q1. Question here...&#10;A) Option 1&#10;B) Option 2&#10;C) Option 3&#10;D) Option 4&#10;Ans: B&#10;Exp: Short explanation"
                  className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
                />

                {bulkParsed.warnings.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-0.5">
                    {bulkParsed.warnings.slice(0, 3).map((w, idx) => (
                      <div key={idx}>{w}</div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-num text-slate-600">
                    {bulkParsed.questions.length} valid questions detected
                  </span>
                  <button
                    type="button"
                    disabled={bulkParsed.questions.length === 0}
                    onClick={handleImportBulk}
                    className="h-10 px-4 rounded-xl bg-[#0F2D6B] text-white text-xs font-semibold disabled:opacity-40 hover:bg-[#081B4B]"
                  >
                    Import {bulkParsed.questions.length} Questions
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Added Questions List */}
          {questions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-700">
                Questions in This Set ({questions.length})
              </h3>
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-semibold text-slate-900">
                        <span className="font-mono-num text-slate-500 mr-1.5">Q{idx + 1}.</span>
                        {q.question}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-medium">
                        Answer: {OPTION_LETTERS[q.correctIndex]} — {q.options[q.correctIndex]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(q.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                      aria-label={`Delete question ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-xl text-sm font-semibold bg-[#081B4B] text-white hover:bg-[#103488] disabled:opacity-50"
            >
              {saving ? 'Saving...' : existingSet ? 'Update MCQ Set' : 'Save MCQ Test Set'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
