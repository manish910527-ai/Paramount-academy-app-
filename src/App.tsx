import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  FileUp,
  Home,
  Layers,
  Play,
  Plus,
  Search,
  Settings,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ALL_SUBJECTS,
  EXAM_CATEGORIES,
  SUBJECT_LIST,
  type ActiveTab,
  type AppBootstrapData,
  type AppSettings,
  type ExamCategory,
  type McqResourceCategory,
  type McqSet,
  type PdfPaper,
  type PdfResourceCategory,
  type SubjectName,
  type TestAttempt,
} from './types.ts';
import { ExamEmblem, ParamountCrest, SubjectGraphic } from './components/BrandIcons.tsx';
import { PdfUploadModal } from './components/PdfUploadModal.tsx';
import { PdfTestViewer } from './components/PdfTestViewer.tsx';
import { McqCreatorModal } from './components/McqCreatorModal.tsx';
import { McqTestRunner } from './components/McqTestRunner.tsx';
import { PerformanceView } from './components/PerformanceView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { formatDateShort, formatFileSize } from './utils/mcqParser.ts';

const EMPTY_BOOTSTRAP: AppBootstrapData = {
  pdfs: [],
  mcqSets: [],
  attempts: [],
  settings: {
    studentName: '',
    targetExam: 'SSC',
    instituteName: 'Paramount Academy',
    instituteCity: 'Khandwa',
    animationsEnabled: false,
  },
};

export default function App() {
  const [data, setData] = useState<AppBootstrapData>(EMPTY_BOOTSTRAP);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedExam, setSelectedExam] = useState<ExamCategory | 'All'>('All');
  const [selectedSubject, setSelectedSubject] = useState<SubjectName | 'All'>('All');
  const [pdfTypeFilter, setPdfTypeFilter] = useState<PdfResourceCategory | 'All'>('All');
  const [mcqTypeFilter, setMcqTypeFilter] = useState<McqResourceCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Active Players
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfModalDefaults, setPdfModalDefaults] = useState<{
    category?: PdfResourceCategory;
    subject?: SubjectName;
  }>({});

  const [mcqModalOpen, setMcqModalOpen] = useState(false);
  const [editingMcqSet, setEditingMcqSet] = useState<McqSet | null>(null);
  const [mcqModalDefaults, setMcqModalDefaults] = useState<{
    category?: McqResourceCategory;
    subject?: SubjectName;
    mode?: 'single' | 'bulk';
  }>({});

  const [activePdfPaper, setActivePdfPaper] = useState<PdfPaper | null>(null);
  const [activeMcqRunner, setActiveMcqRunner] = useState<{
    set: McqSet;
    reviewAttempt?: TestAttempt | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/bootstrap')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load study library');
        return (await res.json()) as AppBootstrapData;
      })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to connect to server');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredPdfs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.pdfs.filter((p) => {
      if (selectedExam !== 'All' && p.exam !== selectedExam) return false;
      if (selectedSubject !== 'All' && p.subject !== selectedSubject) return false;
      if (pdfTypeFilter !== 'All' && p.category !== pdfTypeFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.subject.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data.pdfs, pdfTypeFilter, searchQuery, selectedExam, selectedSubject]);

  const filteredMcqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.mcqSets.filter((m) => {
      if (selectedExam !== 'All' && m.exam !== selectedExam) return false;
      if (selectedSubject !== 'All' && m.subject !== selectedSubject) return false;
      if (mcqTypeFilter !== 'All' && m.category !== mcqTypeFilter) return false;
      if (q && !m.title.toLowerCase().includes(q) && !m.subject.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data.mcqSets, mcqTypeFilter, searchQuery, selectedExam, selectedSubject]);

  const subjectCounts = useMemo(() => {
    const counts = new Map<SubjectName, { mcqs: number; pdfs: number }>();
    for (const s of ALL_SUBJECTS) {
      counts.set(s, { mcqs: 0, pdfs: 0 });
    }
    for (const m of data.mcqSets) {
      if (selectedExam !== 'All' && m.exam !== selectedExam) continue;
      const cur = counts.get(m.subject) ?? { mcqs: 0, pdfs: 0 };
      cur.mcqs += 1;
      counts.set(m.subject, cur);
    }
    for (const p of data.pdfs) {
      if (selectedExam !== 'All' && p.exam !== selectedExam) continue;
      const cur = counts.get(p.subject) ?? { mcqs: 0, pdfs: 0 };
      cur.pdfs += 1;
      counts.set(p.subject, cur);
    }
    return counts;
  }, [data.mcqSets, data.pdfs, selectedExam]);

  const examCounts = useMemo(() => {
    const counts = new Map<ExamCategory, number>();
    for (const ex of EXAM_CATEGORIES) counts.set(ex, 0);
    for (const p of data.pdfs) counts.set(p.exam, (counts.get(p.exam) ?? 0) + 1);
    for (const m of data.mcqSets) counts.set(m.exam, (counts.get(m.exam) ?? 0) + 1);
    return counts;
  }, [data.mcqSets, data.pdfs]);

  const pyqCount = useMemo(
    () =>
      data.pdfs.filter((p) => p.category === 'PYQ').length +
      data.mcqSets.filter((m) => m.category === 'PYQ').length,
    [data.mcqSets, data.pdfs]
  );

  const mockCount = useMemo(
    () =>
      data.pdfs.filter((p) => p.category === 'Mock Test').length +
      data.mcqSets.filter((m) => m.category === 'Mock Test').length,
    [data.mcqSets, data.pdfs]
  );

  const notesCount = useMemo(
    () => data.pdfs.filter((p) => p.category === 'Study Notes').length,
    [data.pdfs]
  );

  const openPdfUpload = (opts?: { category?: PdfResourceCategory; subject?: SubjectName }) => {
    setShowAddMenu(false);
    setPdfModalDefaults(opts ?? {});
    setPdfModalOpen(true);
  };

  const openMcqCreator = (opts?: {
    existing?: McqSet | null;
    category?: McqResourceCategory;
    subject?: SubjectName;
    mode?: 'single' | 'bulk';
  }) => {
    setShowAddMenu(false);
    setEditingMcqSet(opts?.existing ?? null);
    setMcqModalDefaults({
      category: opts?.category,
      subject: opts?.subject,
      mode: opts?.mode,
    });
    setMcqModalOpen(true);
  };

  const handleDeletePdf = async (id: string) => {
    const res = await fetch(`/api/pdfs/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        pdfs: prev.pdfs.filter((p) => p.id !== id),
      }));
    }
  };

  const handleDeleteMcqSet = async (id: string) => {
    const res = await fetch(`/api/mcqs/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        mcqSets: prev.mcqSets.filter((m) => m.id !== id),
      }));
    }
  };

  const handleDeleteAttempt = async (id: string) => {
    const res = await fetch(`/api/attempts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        attempts: prev.attempts.filter((a) => a.id !== id),
      }));
    }
  };

  const handleClearAttempts = async () => {
    const res = await fetch('/api/attempts', { method: 'DELETE' });
    if (res.ok) {
      setData((prev) => ({ ...prev, attempts: [] }));
    }
  };

  const handleSaveSettings = async (next: AppSettings) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    if (res.ok) {
      const saved = (await res.json()) as AppSettings;
      setData((prev) => ({ ...prev, settings: saved }));
    }
  };

  const handleSubjectCardClick = (subject: SubjectName) => {
    setSelectedSubject(subject);
    const counts = subjectCounts.get(subject);
    if (counts && counts.pdfs > 0 && counts.mcqs === 0) {
      setActiveTab('pdfs');
    } else {
      setActiveTab('mcqs');
    }
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'pdfs', label: 'PDF Papers', icon: FileText },
    { id: 'mcqs', label: 'MCQ Tests', icon: CheckSquare },
    { id: 'performance', label: 'Performance', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Full-screen Active Test Runners
  if (activePdfPaper) {
    return (
      <PdfTestViewer
        paper={activePdfPaper}
        onBack={() => setActivePdfPaper(null)}
        onPaperUpdated={(updated) => {
          setActivePdfPaper(updated);
          setData((prev) => ({
            ...prev,
            pdfs: prev.pdfs.map((p) => (p.id === updated.id ? updated : p)),
          }));
        }}
        onAttemptSaved={(attempt) => {
          setData((prev) => ({
            ...prev,
            attempts: [attempt, ...prev.attempts],
          }));
        }}
      />
    );
  }

  if (activeMcqRunner) {
    return (
      <McqTestRunner
        mcqSet={activeMcqRunner.set}
        reviewAttempt={activeMcqRunner.reviewAttempt}
        onExit={() => setActiveMcqRunner(null)}
        onAttemptSaved={(attempt) => {
          setData((prev) => ({
            ...prev,
            attempts: [attempt, ...prev.attempts],
          }));
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F6FB] text-slate-900">
      {/* Top Bar: 3-zone contract on desktop, compact 52px bar on mobile */}
      <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-[#081B4B] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              setSelectedSubject('All');
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <ParamountCrest className="w-8 h-8 lg:w-9 lg:h-9 shrink-0" />
            <span className="font-display font-extrabold text-base lg:text-lg tracking-tight text-white">
              {data.settings.instituteName || 'Paramount Academy'}
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-blue-100">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#F5C518] border-[#F5C518] font-semibold'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="h-9 lg:h-10 px-3.5 lg:px-4 rounded-xl bg-[#F5C518] text-[#081B4B] text-xs lg:text-sm font-bold hover:bg-[#eab308] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Paper / MCQ</span>
            </button>

            {showAddMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowAddMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white text-slate-900 shadow-xl border border-slate-200 p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => openPdfUpload()}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-slate-100 flex items-center gap-2.5"
                  >
                    <FileUp className="w-4 h-4 text-[#0F2D6B]" />
                    <span>Upload PDF Test Paper</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ mode: 'single' })}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-slate-100 flex items-center gap-2.5"
                  >
                    <CheckSquare className="w-4 h-4 text-emerald-700" />
                    <span>Create MCQ Test Set</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ mode: 'bulk' })}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-slate-100 flex items-center gap-2.5"
                  >
                    <Layers className="w-4 h-4 text-purple-700" />
                    <span>Bulk Import MCQs</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-24 lg:pb-10">
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Loading your study workspace...
          </div>
        ) : loadError ? (
          <div className="my-8 rounded-2xl bg-white border border-red-200 p-6 text-center max-w-md mx-auto space-y-2">
            <h2 className="text-base font-bold text-red-700">Connection Error</h2>
            <p className="text-xs text-slate-600">{loadError}</p>
          </div>
        ) : activeTab === 'home' ? (
          <div data-anim-slot="pageEnter" className="space-y-6">
            {/* Hero Study Banner */}
            <section
              data-anim-slot="heroBanner"
              className="rounded-3xl bg-gradient-to-br from-[#081B4B] via-[#0F2D6B] to-[#1641A6] text-white p-5 sm:p-7 shadow-lg overflow-hidden relative"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <div className="text-xs sm:text-sm font-medium text-[#F5C518]">
                    {data.settings.instituteCity || 'Khandwa'} · Dream · Prepare · Achieve
                    {data.settings.studentName ? ` · Welcome, ${data.settings.studentName}` : ''}
                  </div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-balance leading-tight">
                    Crack Your Dream Exam With{' '}
                    <span className="text-[#F5C518]">
                      {data.settings.instituteName || 'Paramount Academy'}
                    </span>
                  </h1>
                  <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">
                    Smart Study · PDF Test Papers with Digital OMR · Custom MCQ Test Series
                  </p>

                  <div className="flex items-center gap-3 pt-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openPdfUpload()}
                      className="h-11 px-4 sm:px-5 rounded-xl bg-[#F5C518] text-[#081B4B] text-xs sm:text-sm font-bold hover:bg-[#eab308] transition-colors flex items-center gap-2"
                    >
                      <FileUp className="w-4 h-4" />
                      <span>Upload PDF Paper</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openMcqCreator({ mode: 'single' })}
                      className="h-11 px-4 sm:px-5 rounded-xl bg-white/12 border border-white/25 text-white text-xs sm:text-sm font-semibold hover:bg-white/20 transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create MCQ Test</span>
                    </button>
                  </div>
                </div>

                {/* Live Exam Focus Summary (Real Data Only) */}
                <div className="lg:col-span-4 rounded-2xl bg-slate-950/35 border border-white/15 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#F5C518]">
                    Your Library by Exam
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {EXAM_CATEGORIES.map((exam) => (
                      <button
                        key={exam}
                        type="button"
                        onClick={() => setSelectedExam(exam)}
                        className="px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-left flex items-center justify-between transition-colors"
                      >
                        <span className="text-xs font-medium text-white truncate">{exam}</span>
                        <span className="text-xs font-mono-num font-bold text-[#F5C518]">
                          {examCounts.get(exam) ?? 0}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Select Your Exam */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Select Your Exam
                </h2>
                {selectedExam !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSelectedExam('All')}
                    className="text-xs font-semibold text-[#0F2D6B] hover:underline"
                  >
                    Show All Exams
                  </button>
                )}
              </div>

              <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedExam('All')}
                  className={`min-w-[84px] sm:flex-1 p-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-colors shrink-0 ${
                    selectedExam === 'All'
                      ? 'bg-[#081B4B] border-[#081B4B] text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <ExamEmblem exam="All" className="w-8 h-8" />
                  <span className="text-xs font-bold whitespace-nowrap">All Exams</span>
                </button>

                {EXAM_CATEGORIES.map((exam) => {
                  const isActive = selectedExam === exam;
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => setSelectedExam(exam)}
                      className={`min-w-[88px] sm:flex-1 p-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-colors shrink-0 ${
                        isActive
                          ? 'bg-[#081B4B] border-[#081B4B] text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <ExamEmblem exam={exam} className="w-8 h-8" />
                      <span className="text-xs font-bold whitespace-nowrap">{exam}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Subject Cards Grid */}
            <section data-anim-slot="subjectGrid" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Study & Practice by Subject
                  {selectedExam !== 'All' ? ` (${selectedExam})` : ''}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubject('All');
                    setActiveTab('mcqs');
                  }}
                  className="text-xs font-semibold text-[#0F2D6B] hover:underline flex items-center gap-0.5 whitespace-nowrap"
                >
                  <span>View All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {SUBJECT_LIST.map((sub) => {
                  const counts = subjectCounts.get(sub.id) ?? { mcqs: 0, pdfs: 0 };
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      data-anim-slot="subjectCard"
                      onClick={() => handleSubjectCardClick(sub.id)}
                      className={`group rounded-2xl bg-gradient-to-br ${sub.gradient} text-white p-4 text-left flex flex-col justify-between min-h-[156px] shadow-sm hover:shadow-md transition-transform active:scale-[0.99]`}
                    >
                      <div className="flex items-start justify-between">
                        <SubjectGraphic subject={sub.id} className="w-11 h-11" />
                      </div>
                      <div className="space-y-2 mt-3">
                        <div>
                          <div className="text-sm font-extrabold leading-tight">
                            {sub.label}
                          </div>
                          <div className="text-[11px] text-white/85 mt-0.5 tabular-nums">
                            {counts.mcqs} MCQ · {counts.pdfs} PDF
                          </div>
                        </div>
                        <div className="w-full py-1.5 px-2.5 rounded-lg bg-[#F5C518] text-[#081B4B] text-[11px] font-bold flex items-center justify-between">
                          <span>{counts.mcqs + counts.pdfs > 0 ? 'Open' : 'Add / Open'}</span>
                          <Play className="w-3 h-3 fill-current" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3 Core Study Sections (Zero Dummy Data) */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* PDF Papers Card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0F2D6B] to-[#081B4B] text-white p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#F5C518] tabular-nums">
                    {data.pdfs.length} Uploaded {data.pdfs.length === 1 ? 'File' : 'Files'}
                  </div>
                  <h3 className="text-lg font-extrabold">PDF Test Papers & OMR</h3>
                  <p className="text-xs text-blue-100 leading-relaxed">
                    Read question papers inline on mobile and solve with a digital A/B/C/D OMR sheet & timer.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPdfTypeFilter('All');
                      setActiveTab('pdfs');
                    }}
                    className="h-10 px-4 rounded-xl bg-white text-[#081B4B] text-xs font-bold hover:bg-blue-50"
                  >
                    Open Library
                  </button>
                  <button
                    type="button"
                    onClick={() => openPdfUpload({ category: 'Mock Test' })}
                    className="h-10 px-3.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-semibold hover:bg-white/25"
                  >
                    + Upload PDF
                  </button>
                </div>
              </div>

              {/* PYQ Card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#1D4ED8] text-white p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#FFE066] tabular-nums">
                    {pyqCount} PYQ {pyqCount === 1 ? 'Resource' : 'Resources'}
                  </div>
                  <h3 className="text-lg font-extrabold">Previous Year Questions (PYQ)</h3>
                  <p className="text-xs text-sky-50 leading-relaxed">
                    Organize SSC, Railway, Bank, MP Police, and MPPSC previous papers in PDF or MCQ format.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPdfTypeFilter('PYQ');
                      setActiveTab('pdfs');
                    }}
                    className="h-10 px-4 rounded-xl bg-white text-[#081B4B] text-xs font-bold hover:bg-sky-50"
                  >
                    Browse PYQs
                  </button>
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ category: 'PYQ' })}
                    className="h-10 px-3.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-semibold hover:bg-white/25"
                  >
                    + Add PYQ
                  </button>
                </div>
              </div>

              {/* Mock Test Series Card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#15803D] text-white p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#FEF08A] tabular-nums">
                    {mockCount} Mock {mockCount === 1 ? 'Test' : 'Tests'}
                  </div>
                  <h3 className="text-lg font-extrabold">Mock Test Series (CBT)</h3>
                  <p className="text-xs text-emerald-50 leading-relaxed">
                    Real exam-like CBT runner with countdown timer, negative marking, and solution review.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMcqTypeFilter('Mock Test');
                      setActiveTab('mcqs');
                    }}
                    className="h-10 px-4 rounded-xl bg-white text-[#14532D] text-xs font-bold hover:bg-emerald-50"
                  >
                    View Mocks
                  </button>
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ category: 'Mock Test' })}
                    className="h-10 px-3.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-semibold hover:bg-white/25"
                  >
                    + Create Mock
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Tools Strip */}
            <section className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {[
                {
                  label: 'Upload PDF',
                  icon: FileUp,
                  color: 'text-sky-700 bg-sky-50',
                  onClick: () => openPdfUpload(),
                },
                {
                  label: 'Add MCQ Set',
                  icon: CheckSquare,
                  color: 'text-emerald-700 bg-emerald-50',
                  onClick: () => openMcqCreator({ mode: 'single' }),
                },
                {
                  label: `Notes (${notesCount})`,
                  icon: BookOpen,
                  color: 'text-indigo-700 bg-indigo-50',
                  onClick: () => {
                    setPdfTypeFilter('Study Notes');
                    setActiveTab('pdfs');
                  },
                },
                {
                  label: 'Performance',
                  icon: Trophy,
                  color: 'text-amber-700 bg-amber-50',
                  onClick: () => setActiveTab('performance'),
                },
                {
                  label: 'Bulk Import',
                  icon: Zap,
                  color: 'text-purple-700 bg-purple-50',
                  onClick: () => openMcqCreator({ mode: 'bulk' }),
                },
                {
                  label: 'Settings',
                  icon: Settings,
                  color: 'text-slate-700 bg-slate-100',
                  onClick: () => setActiveTab('settings'),
                },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.onClick}
                    className="rounded-2xl bg-white border border-slate-200 p-3 flex flex-col items-center justify-center gap-2 hover:border-[#0F2D6B]/40 transition-colors min-h-[86px]"
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tool.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-800 text-center leading-tight">
                      {tool.label}
                    </span>
                  </button>
                );
              })}
            </section>
          </div>
        ) : activeTab === 'pdfs' ? (
          <div data-anim-slot="pageEnter" className="space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-xl font-bold text-slate-900">PDF Test Papers & Study Notes</h1>
                <p className="text-xs text-slate-500 tabular-nums">
                  {filteredPdfs.length} of {data.pdfs.length} PDF files
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openPdfUpload({
                    subject: selectedSubject === 'All' ? 'Maths' : selectedSubject,
                    category: pdfTypeFilter === 'All' ? 'Mock Test' : pdfTypeFilter,
                  })
                }
                className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488] flex items-center gap-1.5"
              >
                <FileUp className="w-4 h-4" />
                <span>Upload PDF</span>
              </button>
            </div>

            {/* Filter Toolbar */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PDF papers..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value as ExamCategory | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Exams</option>
                {EXAM_CATEGORIES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value as SubjectName | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Subjects</option>
                {ALL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
              <select
                value={pdfTypeFilter}
                onChange={(e) => setPdfTypeFilter(e.target.value as PdfResourceCategory | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Resource Types</option>
                <option value="Mock Test">Mock Test</option>
                <option value="PYQ">PYQ</option>
                <option value="Study Notes">Study Notes</option>
              </select>
            </div>

            {filteredPdfs.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center max-w-lg mx-auto space-y-3">
                <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                <h2 className="text-base font-bold text-slate-900">
                  {data.pdfs.length === 0 ? 'No PDF Papers Added Yet' : 'No Matching PDF Papers'}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload your test papers, previous year papers, or notes in PDF format. You can also attach an OMR answer key for automatic scoring.
                </p>
                <button
                  type="button"
                  onClick={() => openPdfUpload()}
                  className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488]"
                >
                  + Upload Your First PDF
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPdfs.map((paper) => {
                  const keyCount = Object.keys(paper.answerKey).length;
                  return (
                    <div
                      key={paper.id}
                      data-anim-slot="listItem"
                      className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="text-xs font-medium text-slate-500">
                          {paper.exam} · {paper.subject} · {paper.category}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {paper.title}
                        </h3>
                        <div className="text-xs text-slate-500 tabular-nums flex items-center gap-2 flex-wrap">
                          <span>{formatFileSize(paper.fileSize)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateShort(paper.createdAt)}</span>
                          {paper.durationMinutes > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {paper.durationMinutes}m
                              </span>
                            </>
                          )}
                          {keyCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 font-semibold">
                                {keyCount} OMR Keys
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setActivePdfPaper(paper)}
                          className="flex-1 h-10 px-3 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488] flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>
                            {paper.category === 'Study Notes' ? 'Read PDF' : 'Open & Practice OMR'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePdf(paper.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${paper.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'mcqs' ? (
          <div data-anim-slot="pageEnter" className="space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-xl font-bold text-slate-900">MCQ Practice & Mock Tests</h1>
                <p className="text-xs text-slate-500 tabular-nums">
                  {filteredMcqs.length} of {data.mcqSets.length} MCQ sets
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openMcqCreator({
                      mode: 'bulk',
                      subject: selectedSubject === 'All' ? 'Maths' : selectedSubject,
                    })
                  }
                  className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                >
                  Bulk Import
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openMcqCreator({
                      mode: 'single',
                      subject: selectedSubject === 'All' ? 'Maths' : selectedSubject,
                      category: mcqTypeFilter === 'All' ? 'Subject Quiz' : mcqTypeFilter,
                    })
                  }
                  className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488] flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create MCQ Set</span>
                </button>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search MCQ sets..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value as ExamCategory | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Exams</option>
                {EXAM_CATEGORIES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value as SubjectName | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Subjects</option>
                {ALL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
              <select
                value={mcqTypeFilter}
                onChange={(e) => setMcqTypeFilter(e.target.value as McqResourceCategory | 'All')}
                className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="All">All Test Types</option>
                <option value="Subject Quiz">Subject Quiz</option>
                <option value="PYQ">PYQ</option>
                <option value="Mock Test">Mock Test</option>
              </select>
            </div>

            {filteredMcqs.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center max-w-lg mx-auto space-y-3">
                <CheckSquare className="w-10 h-10 text-slate-400 mx-auto" />
                <h2 className="text-base font-bold text-slate-900">
                  {data.mcqSets.length === 0 ? 'No MCQ Test Sets Created Yet' : 'No Matching MCQ Sets'}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Add multiple-choice questions one-by-one or paste a full question set using Bulk Import to launch timed CBT tests.
                </p>
                <div className="flex items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ mode: 'single' })}
                    className="h-10 px-4 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488]"
                  >
                    + Create MCQ Set
                  </button>
                  <button
                    type="button"
                    onClick={() => openMcqCreator({ mode: 'bulk' })}
                    className="h-10 px-4 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50"
                  >
                    Bulk Import
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMcqs.map((set) => (
                  <div
                    key={set.id}
                    data-anim-slot="listItem"
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-slate-500">
                        {set.exam} · {set.subject} · {set.category}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {set.title}
                      </h3>
                      <div className="text-xs text-slate-500 tabular-nums flex items-center gap-2 flex-wrap">
                        <span>{set.questions.length} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span>{set.durationMinutes} mins</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          +{set.marksPerQuestion} / -{set.negativeMarks}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setActiveMcqRunner({ set })}
                        className="flex-1 h-10 px-3 rounded-xl bg-[#081B4B] text-white text-xs font-bold hover:bg-[#103488] flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Test</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openMcqCreator({ existing: set })}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        aria-label={`Edit ${set.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMcqSet(set.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${set.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'performance' ? (
          <PerformanceView
            attempts={data.attempts}
            mcqSets={data.mcqSets}
            onGoToMcqs={() => setActiveTab('mcqs')}
            onGoToPdfs={() => setActiveTab('pdfs')}
            onReviewAttempt={(attempt) => {
              const found = data.mcqSets.find((s) => s.id === attempt.sourceId);
              if (found) {
                setActiveMcqRunner({ set: found, reviewAttempt: attempt });
              }
            }}
            onDeleteAttempt={handleDeleteAttempt}
            onClearAllAttempts={handleClearAttempts}
          />
        ) : (
          <SettingsView settings={data.settings} onSaveSettings={handleSaveSettings} />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (<= 60px, fits within 15% sticky cap with 52px header) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px] items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-[#081B4B]' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {pdfModalOpen && (
        <PdfUploadModal
          defaultExam={selectedExam === 'All' ? data.settings.targetExam : selectedExam}
          defaultSubject={pdfModalDefaults.subject ?? 'Maths'}
          defaultCategory={pdfModalDefaults.category ?? 'Mock Test'}
          onClose={() => setPdfModalOpen(false)}
          onUploaded={(paper) => {
            setData((prev) => ({
              ...prev,
              pdfs: [paper, ...prev.pdfs],
            }));
            setActiveTab('pdfs');
          }}
        />
      )}

      {mcqModalOpen && (
        <McqCreatorModal
          existingSet={editingMcqSet}
          defaultExam={selectedExam === 'All' ? data.settings.targetExam : selectedExam}
          defaultSubject={mcqModalDefaults.subject ?? 'Maths'}
          defaultCategory={mcqModalDefaults.category ?? 'Subject Quiz'}
          initialMode={mcqModalDefaults.mode ?? 'single'}
          onClose={() => {
            setMcqModalOpen(false);
            setEditingMcqSet(null);
          }}
          onSaved={(saved) => {
            setData((prev) => {
              const exists = prev.mcqSets.some((s) => s.id === saved.id);
              return {
                ...prev,
                mcqSets: exists
                  ? prev.mcqSets.map((s) => (s.id === saved.id ? saved : s))
                  : [saved, ...prev.mcqSets],
              };
            });
            setActiveTab('mcqs');
          }}
        />
      )}
    </div>
  );
}
