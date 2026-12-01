import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import type {
  AppBootstrapData,
  AppSettings,
  ExamCategory,
  McqQuestion,
  McqResourceCategory,
  McqSet,
  OptionLetter,
  PdfPaper,
  PdfResourceCategory,
  SubjectName,
  TestAttempt,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DEFAULT_SETTINGS: AppSettings = {
  studentName: '',
  targetExam: 'SSC',
  instituteName: 'Paramount Academy',
  instituteCity: 'Khandwa',
  animationsEnabled: false,
};

function createEmptyStore(): AppBootstrapData {
  return {
    pdfs: [],
    mcqSets: [],
    attempts: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function readStore(): AppBootstrapData {
  if (!fs.existsSync(STORE_PATH)) {
    const empty = createEmptyStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf-8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppBootstrapData>;
    return {
      pdfs: Array.isArray(parsed.pdfs) ? parsed.pdfs : [],
      mcqSets: Array.isArray(parsed.mcqSets) ? parsed.mcqSets : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createEmptyStore();
  }
}

function writeStore(data: AppBootstrapData): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

const VALID_EXAMS = new Set<ExamCategory>([
  'SSC',
  'Railway',
  'Bank',
  'MP Police',
  'MPPSC',
  'Others',
]);

const VALID_SUBJECTS = new Set<SubjectName>([
  'Maths',
  'Reasoning',
  'English',
  'General Awareness',
  'Science',
  'Hindi',
  'Full Mock',
]);

const VALID_PDF_CATS = new Set<PdfResourceCategory>([
  'Mock Test',
  'PYQ',
  'Study Notes',
]);

const VALID_MCQ_CATS = new Set<McqResourceCategory>([
  'Subject Quiz',
  'PYQ',
  'Mock Test',
]);

function sanitizeExam(value: unknown): ExamCategory {
  return typeof value === 'string' && VALID_EXAMS.has(value as ExamCategory)
    ? (value as ExamCategory)
    : 'SSC';
}

function sanitizeSubject(value: unknown): SubjectName {
  return typeof value === 'string' && VALID_SUBJECTS.has(value as SubjectName)
    ? (value as SubjectName)
    : 'Maths';
}

function sanitizePdfCategory(value: unknown): PdfResourceCategory {
  return typeof value === 'string' && VALID_PDF_CATS.has(value as PdfResourceCategory)
    ? (value as PdfResourceCategory)
    : 'Mock Test';
}

function sanitizeMcqCategory(value: unknown): McqResourceCategory {
  return typeof value === 'string' && VALID_MCQ_CATS.has(value as McqResourceCategory)
    ? (value as McqResourceCategory)
    : 'Subject Quiz';
}

function parseAnswerKey(raw: unknown): Record<number, OptionLetter> {
  if (!raw) return {};
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object') return {};
    const clean: Record<number, OptionLetter> = {};
    for (const [k, v] of Object.entries(obj)) {
      const qNum = Number(k);
      const letter = typeof v === 'string' ? v.trim().toUpperCase() : '';
      if (Number.isInteger(qNum) && qNum > 0 && (letter === 'A' || letter === 'B' || letter === 'C' || letter === 'D')) {
        clean[qNum] = letter;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() === '.pdf' ? '.pdf' : '.pdf';
    const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';
    if (isPdfMime || isPdfExt) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported.'));
    }
  },
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const store = readStore();
    res.json(store);
  });

  app.post('/api/pdfs', upload.single('file'), (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'Please select a valid PDF file to upload.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
    const fallbackTitle = req.file.originalname.replace(/\.pdf$/i, '').trim() || 'Untitled Test Paper';
    const title = (rawTitle || fallbackTitle).slice(0, 160);

    const durationMinutes = Math.max(0, Math.min(360, Number(body.durationMinutes) || 0));
    const totalQuestions = Math.max(0, Math.min(300, Number(body.totalQuestions) || 0));
    const marksPerQuestion = Math.max(0.25, Math.min(10, Number(body.marksPerQuestion) || 1));
    const negativeMarks = Math.max(0, Math.min(5, Number(body.negativeMarks) || 0));
    const answerKey = parseAnswerKey(body.answerKeyJson);

    const newPdf: PdfPaper = {
      id: crypto.randomUUID(),
      title,
      exam: sanitizeExam(body.exam),
      subject: sanitizeSubject(body.subject),
      category: sanitizePdfCategory(body.category),
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      durationMinutes,
      totalQuestions: totalQuestions || Object.keys(answerKey).length,
      marksPerQuestion,
      negativeMarks,
      answerKey,
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.pdfs.unshift(newPdf);
    writeStore(store);
    res.status(201).json(newPdf);
  });

  app.patch('/api/pdfs/:id', (req: Request, res: Response) => {
    const store = readStore();
    const index = store.pdfs.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'PDF paper not found.' });
      return;
    }

    const current = store.pdfs[index];
    const body = req.body as Record<string, unknown>;

    const updated: PdfPaper = {
      ...current,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 160) : current.title,
      exam: body.exam !== undefined ? sanitizeExam(body.exam) : current.exam,
      subject: body.subject !== undefined ? sanitizeSubject(body.subject) : current.subject,
      category: body.category !== undefined ? sanitizePdfCategory(body.category) : current.category,
      durationMinutes: body.durationMinutes !== undefined ? Math.max(0, Math.min(360, Number(body.durationMinutes) || 0)) : current.durationMinutes,
      totalQuestions: body.totalQuestions !== undefined ? Math.max(0, Math.min(300, Number(body.totalQuestions) || 0)) : current.totalQuestions,
      marksPerQuestion: body.marksPerQuestion !== undefined ? Math.max(0.25, Math.min(10, Number(body.marksPerQuestion) || 1)) : current.marksPerQuestion,
      negativeMarks: body.negativeMarks !== undefined ? Math.max(0, Math.min(5, Number(body.negativeMarks) || 0)) : current.negativeMarks,
      answerKey: body.answerKey !== undefined ? parseAnswerKey(body.answerKey) : current.answerKey,
    };

    store.pdfs[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.get('/api/pdfs/:id/file', (req: Request, res: Response) => {
    const store = readStore();
    const paper = store.pdfs.find((p) => p.id === req.params.id);
    if (!paper) {
      res.status(404).json({ error: 'PDF paper not found.' });
      return;
    }

    const safeFileName = path.basename(paper.fileName);
    const fullPath = path.join(UPLOADS_DIR, safeFileName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'PDF file is missing on server.' });
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${paper.originalName.replace(/"/g, '')}"`);
    res.sendFile(fullPath);
  });

  app.delete('/api/pdfs/:id', (req: Request, res: Response) => {
    const store = readStore();
    const index = store.pdfs.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'PDF paper not found.' });
      return;
    }

    const [removed] = store.pdfs.splice(index, 1);
    const fullPath = path.join(UPLOADS_DIR, path.basename(removed.fileName));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    writeStore(store);
    res.json({ ok: true, id: removed.id });
  });

  app.post('/api/mcqs', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    if (!title) {
      res.status(400).json({ error: 'Test title is required.' });
      return;
    }

    const rawQuestions = Array.isArray(body.questions) ? body.questions : [];
    const questions: McqQuestion[] = rawQuestions
      .map((q): McqQuestion | null => {
        if (!q || typeof q !== 'object') return null;
        const item = q as Record<string, unknown>;
        const text = typeof item.question === 'string' ? item.question.trim() : '';
        const opts = Array.isArray(item.options) ? item.options.map((o) => String(o ?? '').trim()) : [];
        const correct = Number(item.correctIndex);
        if (!text || opts.length !== 4 || opts.some((o) => !o) || ![0, 1, 2, 3].includes(correct)) {
          return null;
        }
        return {
          id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
          question: text,
          options: [opts[0], opts[1], opts[2], opts[3]],
          correctIndex: correct as 0 | 1 | 2 | 3,
          explanation: typeof item.explanation === 'string' ? item.explanation.trim() : undefined,
          topic: typeof item.topic === 'string' ? item.topic.trim() : undefined,
        };
      })
      .filter((q): q is McqQuestion => q !== null);

    if (questions.length === 0) {
      res.status(400).json({ error: 'Add at least one valid MCQ question with 4 options.' });
      return;
    }

    const newSet: McqSet = {
      id: crypto.randomUUID(),
      title,
      exam: sanitizeExam(body.exam),
      subject: sanitizeSubject(body.subject),
      category: sanitizeMcqCategory(body.category),
      durationMinutes: Math.max(1, Math.min(360, Number(body.durationMinutes) || 15)),
      marksPerQuestion: Math.max(0.25, Math.min(10, Number(body.marksPerQuestion) || 1)),
      negativeMarks: Math.max(0, Math.min(5, Number(body.negativeMarks) || 0)),
      questions,
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.mcqSets.unshift(newSet);
    writeStore(store);
    res.status(201).json(newSet);
  });

  app.put('/api/mcqs/:id', (req: Request, res: Response) => {
    const store = readStore();
    const index = store.mcqSets.findIndex((s) => s.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'MCQ set not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const current = store.mcqSets[index];
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 160) : current.title;

    const rawQuestions = Array.isArray(body.questions) ? body.questions : current.questions;
    const questions: McqQuestion[] = rawQuestions
      .map((q): McqQuestion | null => {
        if (!q || typeof q !== 'object') return null;
        const item = q as Record<string, unknown>;
        const text = typeof item.question === 'string' ? item.question.trim() : '';
        const opts = Array.isArray(item.options) ? item.options.map((o) => String(o ?? '').trim()) : [];
        const correct = Number(item.correctIndex);
        if (!text || opts.length !== 4 || opts.some((o) => !o) || ![0, 1, 2, 3].includes(correct)) {
          return null;
        }
        return {
          id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
          question: text,
          options: [opts[0], opts[1], opts[2], opts[3]],
          correctIndex: correct as 0 | 1 | 2 | 3,
          explanation: typeof item.explanation === 'string' ? item.explanation.trim() : undefined,
          topic: typeof item.topic === 'string' ? item.topic.trim() : undefined,
        };
      })
      .filter((q): q is McqQuestion => q !== null);

    if (questions.length === 0) {
      res.status(400).json({ error: 'MCQ set must have at least one valid question.' });
      return;
    }

    const updated: McqSet = {
      ...current,
      title,
      exam: body.exam !== undefined ? sanitizeExam(body.exam) : current.exam,
      subject: body.subject !== undefined ? sanitizeSubject(body.subject) : current.subject,
      category: body.category !== undefined ? sanitizeMcqCategory(body.category) : current.category,
      durationMinutes: body.durationMinutes !== undefined ? Math.max(1, Math.min(360, Number(body.durationMinutes) || 15)) : current.durationMinutes,
      marksPerQuestion: body.marksPerQuestion !== undefined ? Math.max(0.25, Math.min(10, Number(body.marksPerQuestion) || 1)) : current.marksPerQuestion,
      negativeMarks: body.negativeMarks !== undefined ? Math.max(0, Math.min(5, Number(body.negativeMarks) || 0)) : current.negativeMarks,
      questions,
    };

    store.mcqSets[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/mcqs/:id', (req: Request, res: Response) => {
    const store = readStore();
    const index = store.mcqSets.findIndex((s) => s.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'MCQ set not found.' });
      return;
    }
    const [removed] = store.mcqSets.splice(index, 1);
    writeStore(store);
    res.json({ ok: true, id: removed.id });
  });

  app.post('/api/attempts', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const attempt: TestAttempt = {
      id: crypto.randomUUID(),
      sourceType: body.sourceType === 'pdf-omr' ? 'pdf-omr' : 'mcq',
      sourceId: typeof body.sourceId === 'string' ? body.sourceId : '',
      title: typeof body.title === 'string' ? body.title.trim().slice(0, 160) : 'Untitled Test',
      exam: sanitizeExam(body.exam),
      subject: sanitizeSubject(body.subject),
      totalQuestions: Math.max(0, Number(body.totalQuestions) || 0),
      correctCount: Math.max(0, Number(body.correctCount) || 0),
      wrongCount: Math.max(0, Number(body.wrongCount) || 0),
      skippedCount: Math.max(0, Number(body.skippedCount) || 0),
      score: Number(body.score) || 0,
      maxScore: Math.max(0, Number(body.maxScore) || 0),
      accuracy: Math.max(0, Math.min(100, Number(body.accuracy) || 0)),
      timeTakenSeconds: Math.max(0, Number(body.timeTakenSeconds) || 0),
      answers: (body.answers && typeof body.answers === 'object' ? body.answers : {}) as Record<string, number>,
      completedAt: new Date().toISOString(),
    };

    const store = readStore();
    store.attempts.unshift(attempt);
    writeStore(store);
    res.status(201).json(attempt);
  });

  app.delete('/api/attempts/:id', (req: Request, res: Response) => {
    const store = readStore();
    const index = store.attempts.findIndex((a) => a.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Attempt not found.' });
      return;
    }
    store.attempts.splice(index, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  app.delete('/api/attempts', (_req: Request, res: Response) => {
    const store = readStore();
    store.attempts = [];
    writeStore(store);
    res.json({ ok: true });
  });

  app.put('/api/settings', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const store = readStore();
    store.settings = {
      studentName: typeof body.studentName === 'string' ? body.studentName.trim().slice(0, 80) : store.settings.studentName,
      targetExam: body.targetExam !== undefined ? sanitizeExam(body.targetExam) : store.settings.targetExam,
      instituteName: typeof body.instituteName === 'string' && body.instituteName.trim() ? body.instituteName.trim().slice(0, 80) : store.settings.instituteName,
      instituteCity: typeof body.instituteCity === 'string' ? body.instituteCity.trim().slice(0, 60) : store.settings.instituteCity,
      animationsEnabled: typeof body.animationsEnabled === 'boolean' ? body.animationsEnabled : store.settings.animationsEnabled,
    };
    writeStore(store);
    res.json(store.settings);
  });

  app.get('/api/export', (_req: Request, res: Response) => {
    const store = readStore();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="paramount-study-backup.json"');
    res.send(JSON.stringify(store, null, 2));
  });

  app.use((err: Error, _req: Request, res: Response, _next: () => void) => {
    res.status(400).json({ error: err.message || 'Request error' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Paramount Academy Study App running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
