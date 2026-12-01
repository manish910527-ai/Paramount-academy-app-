import type { Transition, Variants } from 'motion/react';

/**
 * Central Animation Registry
 * --------------------------
 * Add or customize your Motion animations here later without modifying
 * individual UI components. Every major section/card checks this config
 * via `getAnimationProps(slot, animationsEnabled)` and exposes a
 * `data-anim-slot="..."` attribute in the DOM.
 */

export type AnimationSlot =
  | 'pageEnter'
  | 'heroBanner'
  | 'subjectGrid'
  | 'subjectCard'
  | 'listItem'
  | 'modalSheet'
  | 'omrBubble'
  | 'questionCard';

export const DEFAULT_TRANSITION: Transition = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1],
};

export const ANIMATION_VARIANTS: Record<AnimationSlot, Variants> = {
  pageEnter: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  heroBanner: {
    initial: { opacity: 1, y: 0 },
    animate: { opacity: 1, y: 0 },
  },
  subjectGrid: {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
  },
  subjectCard: {
    initial: { opacity: 1, scale: 1 },
    animate: { opacity: 1, scale: 1 },
  },
  listItem: {
    initial: { opacity: 1, y: 0 },
    animate: { opacity: 1, y: 0 },
  },
  modalSheet: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 12 },
  },
  omrBubble: {
    initial: { scale: 1 },
    animate: { scale: 1 },
  },
  questionCard: {
    initial: { opacity: 0, x: 8 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -8 },
  },
};

export function getSlotMotionProps(slot: AnimationSlot, enabled: boolean) {
  if (!enabled) {
    return {
      'data-anim-slot': slot,
    };
  }

  return {
    'data-anim-slot': slot,
    variants: ANIMATION_VARIANTS[slot],
    initial: 'initial',
    animate: 'animate',
    exit: 'exit',
    transition: DEFAULT_TRANSITION,
  };
}
