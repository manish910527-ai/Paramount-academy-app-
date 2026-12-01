import React, { useState } from 'react';
import { Download, Save, Smartphone, Sparkles } from 'lucide-react';
import { EXAM_CATEGORIES, type AppSettings, type ExamCategory } from '../types.ts';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => Promise<void>;
}

export function SettingsView({ settings, onSaveSettings }: SettingsViewProps) {
  const [studentName, setStudentName] = useState(settings.studentName);
  const [targetExam, setTargetExam] = useState<ExamCategory>(settings.targetExam);
  const [instituteName, setInstituteName] = useState(settings.instituteName);
  const [instituteCity, setInstituteCity] = useState(settings.instituteCity);
  const [animationsEnabled, setAnimationsEnabled] = useState(settings.animationsEnabled);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        studentName: studentName.trim(),
        targetExam,
        instituteName: instituteName.trim() || 'Paramount Academy',
        instituteCity: instituteCity.trim(),
        animationsEnabled,
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settings & Mobile Setup</h2>
        <p className="text-xs text-slate-500">
          Customize your academy profile, animation slots, and mobile testing setup
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Student / Faculty Name
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter your name"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Target Exam
            </label>
            <select
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value as ExamCategory)}
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {EXAM_CATEGORIES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Academy / Institute Name
            </label>
            <input
              type="text"
              value={instituteName}
              onChange={(e) => setInstituteName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              City / Branch
            </label>
            <input
              type="text"
              value={instituteCity}
              onChange={(e) => setInstituteCity(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* Animation-Ready Hook Toggle */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Sparkles className="w-4 h-4 text-[#0F2D6B]" />
              <span>Animation Slots (src/config/animations.ts)</span>
            </div>
            <p className="text-xs text-slate-500">
              All major views expose <span className="font-mono">data-anim-slot</span> hooks so you can plug in custom Motion animations later.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={animationsEnabled}
            onClick={() => setAnimationsEnabled((v) => !v)}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
              animationsEnabled ? 'bg-[#081B4B]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                animationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <a
            href="/api/export"
            className="h-10 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export MCQ & History Backup</span>
          </a>

          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="text-xs font-semibold text-emerald-700">Saved</span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-[#081B4B] text-white text-xs font-semibold hover:bg-[#103488] flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Honest Mobile Testing & APK Packaging Guide */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-[#0F2D6B]" />
          <h3 className="text-sm font-bold text-slate-900">
            Mobile Testing & Building an Android APK
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          You can test this app on your phone immediately by opening the shared app URL in Android Chrome and tapping <span className="font-semibold text-slate-800">Menu → Install app / Add to Home screen</span>. Because Android SDK and Gradle are not present in this web sandbox, a binary <span className="font-mono">.apk</span> file cannot be compiled directly here. To generate a real installable APK on your computer with Android Studio installed, run:
        </p>
        <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Paramount Academy" "com.paramount.khandwa" --web-dir=dist
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug`}
        </pre>
      </div>
    </div>
  );
}
