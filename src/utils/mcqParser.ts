import type { McqQuestion, OptionLetter } from '../types.ts';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/**
 * Parses answer keys from flexible user inputs:
 * - "1:A, 2:B, 3:C" or "1. A 2. B" or "1-A 2-D"
 * - Or a plain sequence like "ABCDABCD" (1->A, 2->B, ...)
 */
export function parseAnswerKeyText(input: string): Record<number, OptionLetter> {
  const trimmed = input.trim();
  if (!trimmed) return {};

  const result: Record<number, OptionLetter> = {};

  // Match explicit numbered pairs like "1:A", "1. B", "1) C", "Q1-D"
  const pairRegex = /(?:q\s*)?(\d+)\s*[:.\-)]\s*([a-dA-D])\b/g;
  let match: RegExpExecArray | null;
  let foundPairs = 0;

  while ((match = pairRegex.exec(trimmed)) !== null) {
    const qNum = Number(match[1]);
    const letter = match[2].toUpperCase() as OptionLetter;
    if (qNum > 0 && qNum <= 300) {
      result[qNum] = letter;
      foundPairs++;
    }
  }

  if (foundPairs > 0) {
    return result;
  }

  // Fallback: continuous string of A/B/C/D characters (e.g. "ABCD A B C D")
  const lettersOnly = trimmed.replace(/[^a-dA-D]/g, '').toUpperCase();
  for (let i = 0; i < Math.min(lettersOnly.length, 300); i++) {
    const ch = lettersOnly[i] as OptionLetter;
    if (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'D') {
      result[i + 1] = ch;
    }
  }

  return result;
}

export interface BulkParseResult {
  questions: McqQuestion[];
  warnings: string[];
}

/**
 * Parses MCQs from JSON array or standard exam text blocks:
 * Q1. Question text?
 * A) Option 1
 * B) Option 2
 * C) Option 3
 * D) Option 4
 * Ans: B
 * Exp: Optional explanation
 */
export function parseBulkMcqs(raw: string): BulkParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { questions: [], warnings: [] };
  }

  // 1. Try JSON array first
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed) as unknown[];
      if (Array.isArray(arr)) {
        const questions: McqQuestion[] = [];
        const warnings: string[] = [];
        arr.forEach((item, idx) => {
          if (!item || typeof item !== 'object') {
            warnings.push(`Item #${idx + 1} is not a valid object.`);
            return;
          }
          const rec = item as Record<string, unknown>;
          const qText = String(rec.question ?? rec.q ?? '').trim();
          const rawOpts = Array.isArray(rec.options)
            ? rec.options.map((o) => String(o ?? '').trim())
            : [rec.a, rec.b, rec.c, rec.d].map((o) => String(o ?? '').trim());

          let correctIdx = -1;
          if (typeof rec.correctIndex === 'number' && [0, 1, 2, 3].includes(rec.correctIndex)) {
            correctIdx = rec.correctIndex;
          } else if (typeof rec.answer === 'string' || typeof rec.ans === 'string') {
            const letter = String(rec.answer ?? rec.ans).trim().toUpperCase();
            correctIdx = ['A', 'B', 'C', 'D'].indexOf(letter);
          }

          if (!qText || rawOpts.length !== 4 || rawOpts.some((o) => !o) || correctIdx === -1) {
            warnings.push(`JSON item #${idx + 1} is missing question, 4 options, or valid answer.`);
            return;
          }

          questions.push({
            id: crypto.randomUUID(),
            question: qText,
            options: [rawOpts[0], rawOpts[1], rawOpts[2], rawOpts[3]],
            correctIndex: correctIdx as 0 | 1 | 2 | 3,
            explanation: typeof rec.explanation === 'string' ? rec.explanation.trim() : undefined,
            topic: typeof rec.topic === 'string' ? rec.topic.trim() : undefined,
          });
        });
        return { questions, warnings };
      }
    } catch {
      // Fall through to text parser
    }
  }

  // 2. Plain text multi-line block parser
  const lines = trimmed.split(/\r?\n/);
  const questions: McqQuestion[] = [];
  const warnings: string[] = [];

  let currentQuestionLines: string[] = [];
  let options: Record<'A' | 'B' | 'C' | 'D', string> = { A: '', B: '', C: '', D: '' };
  let activeOption: 'A' | 'B' | 'C' | 'D' | null = null;
  let answerLetter: OptionLetter | null = null;
  let explanationLines: string[] = [];
  let inExplanation = false;

  const flushCurrent = () => {
    const qText = currentQuestionLines
      .join(' ')
      .replace(/^(?:q\.?\s*)?\d+\s*[.):\-]\s*/i, '')
      .trim();

    const hasAnyContent = qText || options.A || options.B || options.C || options.D;
    if (!hasAnyContent) return;

    if (!qText || !options.A || !options.B || !options.C || !options.D) {
      warnings.push(`Skipped incomplete question: "${(qText || options.A).slice(0, 45)}..."`);
    } else {
      const idx = answerLetter ? ['A', 'B', 'C', 'D'].indexOf(answerLetter) : 0;
      if (!answerLetter) {
        warnings.push(`Question "${qText.slice(0, 35)}..." had no "Ans:" line; defaulted to A.`);
      }
      questions.push({
        id: crypto.randomUUID(),
        question: qText,
        options: [options.A.trim(), options.B.trim(), options.C.trim(), options.D.trim()],
        correctIndex: (idx >= 0 ? idx : 0) as 0 | 1 | 2 | 3,
        explanation: explanationLines.join(' ').trim() || undefined,
      });
    }

    currentQuestionLines = [];
    options = { A: '', B: '', C: '', D: '' };
    activeOption = null;
    answerLetter = null;
    explanationLines = [];
    inExplanation = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (options.D && answerLetter) {
        flushCurrent();
      }
      continue;
    }

    // Check if new question starts (e.g. "Q1.", "1.", "2)") while previous already has options
    const isNewQuestionStart = /^(?:q\.?\s*\d+|\d+\s*[.)])(?:\s+|$)/i.test(line);
    if (isNewQuestionStart && (options.A || options.B || answerLetter)) {
      flushCurrent();
    }

    const optMatch = line.match(/^\(?([a-dA-D])\s*[.):\-]\s*(.+)$/);
    if (optMatch) {
      const letter = optMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
      options[letter] = optMatch[2].trim();
      activeOption = letter;
      inExplanation = false;
      continue;
    }

    const ansMatch = line.match(/^(?:ans(?:wer)?|correct(?:\s*option)?)\s*[:.\-]\s*\(?([a-dA-D])\)?/i);
    if (ansMatch) {
      answerLetter = ansMatch[1].toUpperCase() as OptionLetter;
      activeOption = null;
      inExplanation = false;
      continue;
    }

    const expMatch = line.match(/^(?:exp(?:lanation)?|sol(?:ution)?|note)\s*[:.\-]\s*(.+)$/i);
    if (expMatch) {
      explanationLines.push(expMatch[1].trim());
      activeOption = null;
      inExplanation = true;
      continue;
    }

    if (inExplanation) {
      explanationLines.push(line);
    } else if (activeOption) {
      options[activeOption] = `${options[activeOption]} ${line}`.trim();
    } else {
      currentQuestionLines.push(line);
    }
  }

  flushCurrent();

  return { questions, warnings };
}
