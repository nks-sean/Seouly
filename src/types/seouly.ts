export type NavTab =
  | 'home'
  | 'learn'
  | 'games'
  | 'practice'
  | 'phrasebook'
  | 'survival'
  | 'profile';

export type FormalityLevel = 'formal' | 'polite' | 'casual' | 'neutral';

export type StageId = 1 | 2 | 3 | 4 | 5 | 6;

export interface VocabItem {
  id: string;
  korean: string;
  romanization: string;
  english: string;
  formality: FormalityLevel;
  usage: string;
  exampleKorean?: string;
  exampleRomanization?: string;
  exampleEnglish?: string;
  pronunciationTip?: string;
  dayNumber: number;
  category: PhraseCategory;
}

export type ExerciseType =
  | 'multiple-choice'
  | 'listen-identify'
  | 'fill-blank'
  | 'match-pairs'
  | 'syllable-order'
  | 'hangul-recognition';

export interface MatchPair {
  korean: string;
  english: string;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  koreanText?: string;
  romanization?: string;
  audioText?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  /** For match-pairs exercises */
  pairs?: MatchPair[];
  /** For syllable-order exercises */
  syllables?: string[];
  /** Related vocab ID for spaced repetition tracking */
  vocabId?: string;
}

export interface CombinationExample {
  parts: string[];
  result: string;
  romanization: string;
  meaning?: string;
  layout: 'side' | 'under' | 'batchim';
}

export interface CombinationGuide {
  title: string;
  description: string;
  examples: CombinationExample[];
  showInteractiveCombiner?: boolean;
  allowBatchim?: boolean;
}

export interface DayLesson {
  day: number;
  stage: StageId;
  stageName: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  romanizationHint: 'full' | 'light' | 'minimal';
  culturalNote: string;
  pronunciationFocus: string;
  /** Optional Hangul letter groups explicitly taught inside this lesson */
  hangulGroups?: HangulGroup[];
  /** Optional visual & interactive guide for combining Hangul into syllable blocks */
  combinationGuide?: CombinationGuide;
  vocab: VocabItem[];
  exercises: Exercise[];
  xpReward: number;
}

export type HangulGroup =
  | 'basic-consonants'
  | 'basic-vowels'
  | 'double-consonants'
  | 'compound-vowels';

export interface HangulChar {
  char: string;
  name: string;
  romanization: string;
  soundGuide: string;
  mnemonic: string;
  group: HangulGroup;
  exampleKorean: string;
  exampleRomanization: string;
  exampleEnglish: string;
  ttsChar: string;
}

export type PhraseCategory =
  | 'greetings'
  | 'restaurants'
  | 'shopping'
  | 'transportation'
  | 'directions'
  | 'hotels'
  | 'airport'
  | 'emergencies'
  | 'general';

export interface PhraseItem {
  id: string;
  korean: string;
  romanization: string;
  english: string;
  category: PhraseCategory;
  formality: FormalityLevel;
  usage: string;
  survivalEssential?: boolean;
  survivalTag?: string;
}

export interface ScenarioChoice {
  id: string;
  korean: string;
  romanization: string;
  english: string;
  quality: 'best' | 'acceptable' | 'awkward';
  feedback: string;
  nextStepId?: string;
}

export interface ScenarioStep {
  id: string;
  speaker: 'local' | 'narrator';
  speakerRole: string;
  korean?: string;
  romanization?: string;
  english: string;
  contextTip?: string;
  choices?: ScenarioChoice[];
  isEnd?: boolean;
}

export interface ConversationScenario {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  difficulty: 'Beginner' | 'Essential' | 'Practical';
  estimatedMinutes: number;
  xpReward: number;
  startStepId: string;
  steps: Record<string, ScenarioStep>;
}

export interface ArcadeHighScores {
  pochaRush: number;
  subwayRunner: number;
  subwayRush: number;
  blockSnap: number;
  menuBlitz: number;
}

export interface OnboardingProfile {
  completed: boolean;
  experienceLevel: 'zero' | 'hangul-known';
  travelDate: string; // YYYY-MM-DD or ''
  dailyGoalMinutes: 15 | 20 | 25;
  learnerName: string;
}

export interface UserSettings {
  showRomanization: boolean;
  autoSlowAudio: boolean;
  soundEffects: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpBonus: number;
}

export interface UserProgress {
  onboarding: OnboardingProfile;
  settings: UserSettings;
  completedDays: number[];
  unlockedUpToDay: number;
  lastActiveDay: number;
  xp: number;
  dailyXp: Record<string, number>; // YYYY-MM-DD -> XP earned
  streakDays: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  favorites: string[]; // Phrase IDs or Vocab IDs
  completedScenarios: string[];
  completedDailyChallengeDate: string | null;
  quizScores: Record<string, number>; // day-<n> -> percentage 0-100
  unlockedAchievements: string[];
  hangulPracticedCount: number;
  listeningCompletedCount: number;
  arcadeHighScores: ArcadeHighScores;
}
