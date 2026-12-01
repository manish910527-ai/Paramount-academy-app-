import React, { useMemo, useRef, useState } from 'react';
import { FileUp, X, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import {
  ALL_SUBJECTS,
  EXAM_CATEGORIES,
  type ExamCategory,
  type PdfPaper,
  type PdfResourceCategory,
  type SubjectName,
} from '../types.ts';
import { formatFileSize, parseAnswerKeyText } from '../utils/mcqParser.ts';

interface PdfUploadModalProps {
  defaultExam?: ExamCategory;
  defaultSubject?: SubjectName;
  defaultCategory?: PdfResourceCategory;
  onClose: () => void;
  onUploaded: (paper: PdfPaper) => void;
}

export function PdfUploadModal({
  defaultExam = 'SSC',
  defaultSubject = 'Maths',
  defaultCategory = 'Mock Test',
  onClose,
  onUploaded,
}: PdfUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [exam, setExam] = useState<ExamCategory>(defaultExam);
  const [subject, setSubject] = useState<SubjectName>(defaultSubject);
  const [category, setCategory] = useState<PdfResourceCategory>(defaultCategory);
  const [durationMinutes, setDurationMinutes] = useState<string>(defaultCategory === 'Study Notes' ? '0' : '60');
  const [totalQuestions, setTotalQuestions] = useState<string>(defaultCategory === 'Study Notes' ? '0' : '25');
  const [marksPerQuestion, setMarksPerQuestion] = useState<string>('2');
  const [negativeMarks, setNegativeMarks] = useState<string>('0.5');
  const [answerKeyRaw, setAnswerKeyRaw] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAnswerKey = useMemo(() => parseAnswerKeyText(answerKeyRaw), [answerKeyRaw]);
  const parsedKeyCount = Object.keys(parsedAnswerKey).length;

  const handleFilePick = (picked: File | null) => {
    if (!picked) return;
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a valid .pdf file.');
      return;
    }
    setError(null);
    setFile(picked);
    if (!title.trim()) {
      setTitle(picked.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Select a PDF file first.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim() || file.name.replace(/\.pdf$/i, ''));
      formData.append('exam', exam);
      formData.append('subject', subject);
      formData.append('category', category);
      formData.append('durationMinutes', category === 'Study Notes' ? '0' : String(Number(durationMinutes) || 0));
      formData.append(
        'totalQuestions',
        category === 'Study Notes'
          ? '0'
          : String(Math.max(Number(totalQuestions) || 0, parsedKeyCount))
      );
      formData.append('marksPerQuestion', String(Number(marksPerQuestion) || 1));
      formData.append('negativeMarks', String(Number(negativeMarks) || 0));
      formData.append('answerKeyJson', JSON.stringify(parsedAnswerKey));

      const res = await fetch('/api/pdfs', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to upload PDF.');
      }

      onUploaded(data as PdfPaper);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-upload-title"
    >
      <div
        data-anim-slot="modalSheet"
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="pdf-upload-title" className="text-lg font-bold text-slate-900">
              Upload PDF Test Paper or Notes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved permanently for mobile and desktop practice
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* File Dropzone */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full border-2 border-dashed rounded-2xl p-5 text-center transition-colors ${
                file
                  ? 'border-emerald-400 bg-emerald-50/50'
                  : 'border-slate-300 hover:border-[#0F2D6B] hover:bg-slate-50'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                {file ? (
                  <>
                    <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                    <div className="text-sm font-semibold text-slate-900 break-all">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatFileSize(file.size)} · Tap to change PDF
                    </div>
                  </>
                ) : (
                  <>
                    <FileUp className="w-8 h-8 text-[#0F2D6B]" />
                    <div className="text-sm font-semibold text-slate-900">
                      Tap to select PDF file (max 50 MB)
                    </div>
                    <div className="text-xs text-slate-500">
                      Question papers, PYQs, or study notes in .pdf format
                    </div>
                  </>
                )}
              </div>
            </button>
          </div>

          {/* Paper Title */}
          <div>
            <label htmlFor="pdf-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Paper Title
            </label>
            <input
              id="pdf-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SSC CGL Tier-1 Maths Set 01"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30 focus:border-[#0F2D6B]"
              required
            />
          </div>

          {/* Taxonomy Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pdf-exam" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Exam
              </label>
              <select
                id="pdf-exam"
                value={exam}
                onChange={(e) => setExam(e.target.value as ExamCategory)}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
              >
                {EXAM_CATEGORIES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pdf-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject
              </label>
              <select
                id="pdf-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectName)}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
              >
                {ALL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pdf-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Resource Type
              </label>
              <select
                id="pdf-category"
                value={category}
                onChange={(e) => {
                  const next = e.target.value as PdfResourceCategory;
                  setCategory(next);
                  if (next === 'Study Notes') {
                    setDurationMinutes('0');
                    setTotalQuestions('0');
                  } else if (durationMinutes === '0') {
                    setDurationMinutes('60');
                    setTotalQuestions('25');
                  }
                }}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
              >
                <option value="Mock Test">Mock Test</option>
                <option value="PYQ">PYQ</option>
                <option value="Study Notes">Study Notes</option>
              </select>
            </div>
          </div>

          {/* Test Timer & OMR Settings */}
          {category !== 'Study Notes' && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  OMR Practice Sheet & Timer (Optional)
                </span>
                <span className="text-xs text-slate-500">Enables live scoring</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Time (mins)</label>
                  <input
                    type="number"
                    min="0"
                    max="360"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">OMR Questions</label>
                  <input
                    type="number"
                    min="0"
                    max="300"
                    value={totalQuestions}
                    onChange={(e) => setTotalQuestions(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">+ Marks</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="10"
                    value={marksPerQuestion}
                    onChange={(e) => setMarksPerQuestion(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-num"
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
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <KeyRound className="w-3.5 h-3.5 text-[#0F2D6B]" />
                    Answer Key (Optional)
                  </label>
                  <span className="text-xs font-mono-num text-slate-600">
                    {parsedKeyCount > 0 ? `${parsedKeyCount} keys detected` : 'None yet'}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={answerKeyRaw}
                  onChange={(e) => setAnswerKeyRaw(e.target.value)}
                  placeholder="Paste like: 1:A 2:C 3:B 4:D  OR  ACBDABCD..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F2D6B]/30"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-5 rounded-xl text-sm font-semibold bg-[#081B4B] text-white hover:bg-[#103488] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Uploading...' : 'Save PDF Paper'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
