export type ExamCategory =
  | 'SSC'
  | 'Railway'
  | 'Bank'
  | 'MP Police'
  | 'MPPSC'
  | 'Others';

export type SubjectName =
  | 'Maths'
  | 'Reasoning'
  | 'English'
  | 'General Awareness'
  | 'Science'
  | 'Hindi'
  | 'Full Mock';

export type PdfResourceCategory = 'Mock Test' | 'PYQ' | 'Study Notes';
export type McqResourceCategory = 'Subject Quiz' | 'PYQ' | 'Mock Test';
export type OptionLetter = 'A' | 'B' | 'C' | 'D';

export interface PdfPaper {
  id: string;
  title: string;
  exam: ExamCategory;
  subject: SubjectName;
  category: PdfResourceCategory;
  fileName: string;
  originalName: string;
  fileSize: number;
  durationMinutes: number;
  totalQuestions: number;
  marksPerQuestion: number;
  negativeMarks: number;
  answerKey: Record<number, OptionLetter>;
  createdAt: string;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation?: string;
  topic?: string;
}

export interface McqSet {
  id: string;
  title: string;
  exam: ExamCategory;
  subject: SubjectName;
  category: McqResourceCategory;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarks: number;
  questions: McqQuestion[];
  createdAt: string;
}

export interface TestAttempt {
  id: string;
  sourceType: 'mcq' | 'pdf-omr';
  sourceId: string;
  title: string;
  exam: ExamCategory;
  subject: SubjectName;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  score: number;
  maxScore: number;
  accuracy: number;
  timeTakenSeconds: number;
  answers: Record<string, number>;
  completedAt: string;
}

export interface AppSettings {
  studentName: string;
  targetExam: ExamCategory;
  instituteName: string;
  instituteCity: string;
  animationsEnabled: boolean;
}

export interface AppBootstrapData {
  pdfs: PdfPaper[];
  mcqSets: McqSet[];
  attempts: TestAttempt[];
  settings: AppSettings;
}

export type ActiveTab = 'home' | 'pdfs' | 'mcqs' | 'performance' | 'settings';

export const EXAM_CATEGORIES: readonly ExamCategory[] = [
  'SSC',
  'Railway',
  'Bank',
  'MP Police',
  'MPPSC',
  'Others',
] as const;

export const SUBJECT_LIST: readonly {
  id: SubjectName;
  label: string;
  subLabel: string;
  gradient: string;
  accentBg: string;
}[] = [
  {
    id: 'Maths',
    label: 'Maths',
    subLabel: 'Quantitative & Arithmetic',
    gradient: 'from-[#0284C7] via-[#0369A1] to-[#1D4ED8]',
    accentBg: 'bg-sky-50 text-sky-700',
  },
  {
    id: 'Reasoning',
    label: 'Reasoning',
    subLabel: 'Verbal & Analytical',
    gradient: 'from-[#9333EA] via-[#7E22CE] to-[#581C87]',
    accentBg: 'bg-purple-50 text-purple-700',
  },
  {
    id: 'English',
    label: 'English',
    subLabel: 'Grammar & Comprehension',
    gradient: 'from-[#16A34A] via-[#15803D] to-[#14532D]',
    accentBg: 'bg-emerald-50 text-emerald-700',
  },
  {
    id: 'General Awareness',
    label: 'General Awareness',
    subLabel: 'GK, Polity & Current',
    gradient: 'from-[#EA580C] via-[#C2410C] to-[#9A3412]',
    accentBg: 'bg-orange-50 text-orange-700',
  },
  {
    id: 'Science',
    label: 'Science',
    subLabel: 'Physics, Chem & Bio',
    gradient: 'from-[#0891B2] via-[#0284C7] to-[#1E40AF]',
    accentBg: 'bg-cyan-50 text-cyan-700',
  },
  {
    id: 'Hindi',
    label: 'हिंदी',
    subLabel: 'व्याकरण एवं शब्दावली',
    gradient: 'from-[#E11D48] via-[#BE123C] to-[#881337]',
    accentBg: 'bg-rose-50 text-rose-700',
  },
] as const;

export const ALL_SUBJECTS: readonly SubjectName[] = [
  'Maths',
  'Reasoning',
  'English',
  'General Awareness',
  'Science',
  'Hindi',
  'Full Mock',
] as const;
