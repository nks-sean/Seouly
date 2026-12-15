import type { DayLesson, StageId, VocabItem } from '../types/seouly';
import { STAGE_1_TO_3_LESSONS } from './curriculumStage1to3';
import { STAGE_4_TO_6_LESSONS } from './curriculumStage4to6';

export interface StageMeta {
  id: StageId;
  name: string;
  daysLabel: string;
  goal: string;
  accent: string;
}

export const STAGES: StageMeta[] = [
  {
    id: 1,
    name: 'Korean Foundations',
    daysLabel: 'Days 1–4',
    goal: 'Understand Hangul, read basic signs, and greet locals politely.',
    accent: '#E85D4A',
  },
  {
    id: 2,
    name: 'Everyday Survival Korean',
    daysLabel: 'Days 5–8',
    goal: 'Handle yes/no, sorry, excuse me, numbers, prices, and basic directions.',
    accent: '#2A9D8F',
  },
  {
    id: 3,
    name: 'Food & Restaurants',
    daysLabel: 'Days 9–11',
    goal: 'Order dishes independently, customize spice, ask for water, takeaway, and the bill.',
    accent: '#E9A23B',
  },
  {
    id: 4,
    name: 'Shopping & Transportation',
    daysLabel: 'Days 12–15',
    goal: 'Ask prices and sizes, navigate convenience stores, taxis, subways, and buses.',
    accent: '#3D5A80',
  },
  {
    id: 5,
    name: 'Real Travel Situations',
    daysLabel: 'Days 16–18',
    goal: 'Handle airport arrivals, hotel check-in, pharmacies, and emergencies.',
    accent: '#9C4A5E',
  },
  {
    id: 6,
    name: 'Travel Confidence Challenge',
    daysLabel: 'Days 19–21',
    goal: 'Review mixed reading, listening, and real-world scenarios to earn your certificate.',
    accent: '#1F7A6E',
  },
];

export const CURRICULUM: DayLesson[] = [
  ...STAGE_1_TO_3_LESSONS,
  ...STAGE_4_TO_6_LESSONS,
];

export const ALL_VOCAB: VocabItem[] = CURRICULUM.flatMap((lesson) => lesson.vocab);

export function getLessonByDay(day: number): DayLesson | undefined {
  return CURRICULUM.find((l) => l.day === day);
}
