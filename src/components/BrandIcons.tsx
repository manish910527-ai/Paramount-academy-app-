import React from 'react';
import type { ExamCategory, SubjectName } from '../types.ts';

export function ParamountCrest({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE169" />
          <stop offset="100%" stopColor="#D99B04" />
        </linearGradient>
      </defs>
      {/* Laurel arc */}
      <path
        d="M16 44 C10 34, 12 20, 22 14 M48 44 C54 34, 52 20, 42 14"
        fill="none"
        stroke="url(#crestGold)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />
      <path
        d="M20 50 Q32 56 44 50"
        fill="none"
        stroke="url(#crestGold)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Flame */}
      <path
        d="M32 10 C35 16 37 20 32 26 C27 20 29 16 32 10 Z"
        fill="url(#crestGold)"
      />
      {/* Open Book */}
      <path
        d="M17 29 L32 34 L47 29 L47 45 L32 50 L17 45 Z"
        fill="rgba(245, 197, 24, 0.14)"
        stroke="url(#crestGold)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="32" y1="34" x2="32" y2="50" stroke="url(#crestGold)" strokeWidth="2.2" />
    </svg>
  );
}

export function ExamEmblem({ exam, className = 'w-9 h-9' }: { exam: ExamCategory | 'All'; className?: string }) {
  switch (exam) {
    case 'All':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="3" fill="#0F2D6B" />
          <rect x="22" y="6" width="12" height="12" rx="3" fill="#F5C518" />
          <rect x="6" y="22" width="12" height="12" rx="3" fill="#0284C7" />
          <rect x="22" y="22" width="12" height="12" rx="3" fill="#16A34A" />
        </svg>
      );
    case 'SSC':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="16" fill="#E8F5E9" stroke="#1B5E20" strokeWidth="2" />
          <circle cx="20" cy="20" r="10" fill="none" stroke="#2E7D32" strokeWidth="1.5" strokeDasharray="2 2" />
          <path d="M14 21 L18 25 L27 15" fill="none" stroke="#1B5E20" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'Railway':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9" y="8" width="22" height="20" rx="5" fill="#DC2626" />
          <rect x="12" y="11" width="16" height="8" rx="2" fill="#E0F2FE" />
          <circle cx="14" cy="23" r="2" fill="#FDE047" />
          <circle cx="26" cy="23" r="2" fill="#FDE047" />
          <path d="M12 31 L28 31 M10 34 L30 34" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'Bank':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M6 16 L20 7 L34 16 Z" fill="#1D4ED8" />
          <rect x="9" y="18" width="4" height="12" rx="1" fill="#1E40AF" />
          <rect x="18" y="18" width="4" height="12" rx="1" fill="#1E40AF" />
          <rect x="27" y="18" width="4" height="12" rx="1" fill="#1E40AF" />
          <rect x="6" y="31" width="28" height="3.5" rx="1.5" fill="#0F172A" />
        </svg>
      );
    case 'MP Police':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 5 L32 10 V20 C32 27.5 26.8 32.8 20 35.5 C13.2 32.8 8 27.5 8 20 V10 Z" fill="#1E3A8A" stroke="#F5C518" strokeWidth="2" />
          <polygon points="20,12 22.3,17 27.6,17.5 23.5,21 24.8,26.2 20,23.3 15.2,26.2 16.5,21 12.4,17.5 17.7,17" fill="#F5C518" />
        </svg>
      );
    case 'MPPSC':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="15" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
          <path d="M20 10 L25 18 H15 Z" fill="#B45309" />
          <rect x="13" y="20" width="14" height="7" rx="1.5" fill="#D97706" />
          <path d="M12 29 H28" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'Others':
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <polygon points="20,7 33,14 20,21 7,14" fill="#7C3AED" />
          <path d="M7 20 L20 27 L33 20" fill="none" stroke="#6D28D9" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7 26 L20 33 L33 26" fill="none" stroke="#5B21B6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function SubjectGraphic({ subject, className = 'w-11 h-11' }: { subject: SubjectName; className?: string }) {
  switch (subject) {
    case 'Maths':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="6" width="16" height="16" rx="4" fill="rgba(255,255,255,0.22)" />
          <path d="M14 10 V18 M10 14 H18" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="26" y="6" width="16" height="16" rx="4" fill="rgba(255,255,255,0.22)" />
          <path d="M30 14 H38" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="6" y="26" width="16" height="16" rx="4" fill="rgba(255,255,255,0.22)" />
          <path d="M10.5 30.5 L17.5 37.5 M17.5 30.5 L10.5 37.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="26" y="26" width="16" height="16" rx="4" fill="rgba(255,255,255,0.22)" />
          <path d="M30 34 H38" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="34" cy="30" r="1.6" fill="#FFFFFF" />
          <circle cx="34" cy="38" r="1.6" fill="#FFFFFF" />
        </svg>
      );
    case 'Reasoning':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="21" r="13" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M18 19 C18 15, 22 14, 24 16 C26 14, 30 15, 30 19 C30 22, 27 23, 27 26 H21 C21 23, 18 22, 18 19 Z" fill="#FDE047" />
          <path d="M21 30 H27 M22 34 H26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'English':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M7 13 C14 10, 20 11, 24 15 C28 11, 34 10, 41 13 V36 C34 33, 28 34, 24 38 C20 34, 14 33, 7 36 Z" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="24" y1="15" x2="24" y2="38" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M12 20 H19 M12 25 H19 M29 20 H36 M29 25 H36" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'General Awareness':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="2.2" />
          <ellipse cx="24" cy="24" rx="7" ry="15" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M10 19 H38 M10 29 H38" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    case 'Science':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M19 10 H29 M21 10 V19 L13 35 C12 37, 13.5 39, 16 39 H32 C34.5 39, 36 37, 35 35 L27 19 V10" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M16.5 31 H31.5 L33.8 35.5 C34.2 36.4 33.5 37.5 32 37.5 H16 C14.5 37.5 13.8 36.4 14.2 35.5 Z" fill="#FDE047" />
        </svg>
      );
    case 'Hindi':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="8" width="26" height="32" rx="4" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" strokeWidth="2.2" />
          <text x="24" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700" fontFamily="sans-serif">
            अ
          </text>
        </svg>
      );
    case 'Full Mock':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="10" y="9" width="28" height="31" rx="4" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M18 9 V6 H30 V9" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
          <path d="M16 20 L19 23 L24 18 M16 29 L19 32 L24 27 M27 20 H33 M27 29 H33" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
