export type RunnerStage = 1 | 2 | 3 | 4;

export interface RunnerGateItem {
  id: string;
  stage: RunnerStage;
  korean: string;
  ttsText: string;
  correctLabel: string;
  wrongLabels: string[];
  english: string;
  breakdown: string;
}

export const RUNNER_STAGE_META: Record<RunnerStage, { name: string; goal: number | null }> = {
  1: { name: 'VOWELS & CONSONANTS', goal: 6 },
  2: { name: '2-LETTER BLOCKS', goal: 6 },
  3: { name: '3-LETTER BLOCKS', goal: 6 },
  4: { name: 'SEOUL WORDS', goal: null },
};

export const SUBWAY_RUNNER_ITEMS: RunnerGateItem[] = [
  // Stage 1: Basic Vowels & Consonants (See Hangul -> Pick Sound)
  { id: 'r1-a', stage: 1, korean: 'ㅏ', ttsText: '아', correctLabel: 'a', wrongLabels: ['eo', 'o', 'u'], english: 'Vowel a', breakdown: 'ㅏ = a (points right)' },
  { id: 'r1-eo', stage: 1, korean: 'ㅓ', ttsText: '어', correctLabel: 'eo', wrongLabels: ['a', 'u', 'eu'], english: 'Vowel eo', breakdown: 'ㅓ = eo (points left)' },
  { id: 'r1-o', stage: 1, korean: 'ㅗ', ttsText: '오', correctLabel: 'o', wrongLabels: ['u', 'a', 'eu'], english: 'Vowel o', breakdown: 'ㅗ = o (points up)' },
  { id: 'r1-u', stage: 1, korean: 'ㅜ', ttsText: '우', correctLabel: 'u', wrongLabels: ['o', 'eo', 'i'], english: 'Vowel u', breakdown: 'ㅜ = u (points down)' },
  { id: 'r1-eu', stage: 1, korean: 'ㅡ', ttsText: '으', correctLabel: 'eu', wrongLabels: ['i', 'u', 'o'], english: 'Vowel eu', breakdown: 'ㅡ = eu (flat line)' },
  { id: 'r1-i', stage: 1, korean: 'ㅣ', ttsText: '이', correctLabel: 'i', wrongLabels: ['eu', 'a', 'eo'], english: 'Vowel i', breakdown: 'ㅣ = i (tall vertical)' },
  { id: 'r1-g', stage: 1, korean: 'ㄱ', ttsText: '가', correctLabel: 'g / k', wrongLabels: ['n', 'd / t', 'm'], english: 'Consonant ㄱ', breakdown: 'ㄱ = g / k' },
  { id: 'r1-n', stage: 1, korean: 'ㄴ', ttsText: '나', correctLabel: 'n', wrongLabels: ['g / k', 'r / l', 'm'], english: 'Consonant ㄴ', breakdown: 'ㄴ = n' },
  { id: 'r1-m', stage: 1, korean: 'ㅁ', ttsText: '마', correctLabel: 'm', wrongLabels: ['b / p', 'n', 's'], english: 'Consonant ㅁ', breakdown: 'ㅁ = m (mouth box)' },
  { id: 'r1-b', stage: 1, korean: 'ㅂ', ttsText: '바', correctLabel: 'b / p', wrongLabels: ['m', 'd / t', 'h'], english: 'Consonant ㅂ', breakdown: 'ㅂ = b / p' },
  { id: 'r1-s', stage: 1, korean: 'ㅅ', ttsText: '사', correctLabel: 's / sh', wrongLabels: ['h', 'g / k', 'r / l'], english: 'Consonant ㅅ', breakdown: 'ㅅ = s / sh' },
  { id: 'r1-h', stage: 1, korean: 'ㅎ', ttsText: '하', correctLabel: 'h', wrongLabels: ['s / sh', 'm', 'n'], english: 'Consonant ㅎ', breakdown: 'ㅎ = h (hat)' },

  // Stage 2: 2-Letter Blocks
  { id: 'r2-ga', stage: 2, korean: '가', ttsText: '가', correctLabel: 'ga', wrongLabels: ['go', 'na', 'ma'], english: 'ga', breakdown: 'ㄱ + ㅏ = ga' },
  { id: 'r2-go', stage: 2, korean: '고', ttsText: '고', correctLabel: 'go', wrongLabels: ['ga', 'gu', 'ho'], english: 'go', breakdown: 'ㄱ + ㅗ = go' },
  { id: 'r2-na', stage: 2, korean: '나', ttsText: '나', correctLabel: 'na', wrongLabels: ['ga', 'no', 'ma'], english: 'na', breakdown: 'ㄴ + ㅏ = na' },
  { id: 'r2-beo', stage: 2, korean: '버', ttsText: '버', correctLabel: 'beo', wrongLabels: ['ba', 'bo', 'seo'], english: 'beo', breakdown: 'ㅂ + ㅓ = beo' },
  { id: 'r2-seu', stage: 2, korean: '스', ttsText: '스', correctLabel: 'seu', wrongLabels: ['si', 'so', 'seo'], english: 'seu', breakdown: 'ㅅ + ㅡ = seu' },
  { id: 'r2-seo', stage: 2, korean: '서', ttsText: '서', correctLabel: 'seo', wrongLabels: ['sa', 'seu', 'beo'], english: 'seo', breakdown: 'ㅅ + ㅓ = seo' },
  { id: 'r2-keo', stage: 2, korean: '커', ttsText: '커', correctLabel: 'keo', wrongLabels: ['ko', 'ka', 'pi'], english: 'keo', breakdown: 'ㅋ + ㅓ = keo' },
  { id: 'r2-pi', stage: 2, korean: '피', ttsText: '피', correctLabel: 'pi', wrongLabels: ['pa', 'bi', 'keo'], english: 'pi', breakdown: 'ㅍ + ㅣ = pi' },

  // Stage 3: 3-Letter Batchim Blocks
  { id: 'r3-mul', stage: 3, korean: '물', ttsText: '물', correctLabel: 'mul', wrongLabels: ['mal', 'bap', 'ul'], english: 'Water', breakdown: 'ㅁ + ㅜ + ㄹ = mul' },
  { id: 'r3-bap', stage: 3, korean: '밥', ttsText: '밥', correctLabel: 'bap', wrongLabels: ['bang', 'mul', 'han'], english: 'Rice / Meal', breakdown: 'ㅂ + ㅏ + ㅂ = bap' },
  { id: 'r3-han', stage: 3, korean: '한', ttsText: '한', correctLabel: 'han', wrongLabels: ['geul', 'gim', 'bang'], english: 'han (Hangul)', breakdown: 'ㅎ + ㅏ + ㄴ = han' },
  { id: 'r3-geul', stage: 3, korean: '글', ttsText: '글', correctLabel: 'geul', wrongLabels: ['han', 'mul', 'gim'], english: 'geul (Hangul)', breakdown: 'ㄱ + ㅡ + ㄹ = geul' },
  { id: 'r3-gim', stage: 3, korean: '김', ttsText: '김', correctLabel: 'gim', wrongLabels: ['gam', 'bap', 'ppang'], english: 'gim (Kimchi)', breakdown: 'ㄱ + ㅣ + ㅁ = gim' },
  { id: 'r3-ppang', stage: 3, korean: '빵', ttsText: '빵', correctLabel: 'ppang', wrongLabels: ['bap', 'bang', 'han'], english: 'Bread', breakdown: 'ㅃ + ㅏ + ㅇ = ppang' },
  { id: 'r3-bang', stage: 3, korean: '방', ttsText: '방', correctLabel: 'bang', wrongLabels: ['bap', 'ppang', 'mul'], english: 'Room', breakdown: 'ㅂ + ㅏ + ㅇ = bang' },

  // Stage 4: Real Seoul Travel Words
  { id: 'r4-coffee', stage: 4, korean: '커피', ttsText: '커피', correctLabel: 'keo-pi', wrongLabels: ['taek-si', 'beo-seu', 'ho-tel'], english: 'Coffee', breakdown: '커피 = keo-pi (Coffee)' },
  { id: 'r4-ramen', stage: 4, korean: '라면', ttsText: '라면', correctLabel: 'ra-myeon', wrongLabels: ['gim-chi', 'go-gi', 'maek-ju'], english: 'Ramen', breakdown: '라면 = ra-myeon (Ramen)' },
  { id: 'r4-kimchi', stage: 4, korean: '김치', ttsText: '김치', correctLabel: 'gim-chi', wrongLabels: ['ra-myeon', 'go-gi', 'keo-pi'], english: 'Kimchi', breakdown: '김치 = gim-chi (Kimchi)' },
  { id: 'r4-gogi', stage: 4, korean: '고기', ttsText: '고기', correctLabel: 'go-gi', wrongLabels: ['gim-chi', 'seo-ul', 'maek-ju'], english: 'Meat / BBQ', breakdown: '고기 = go-gi (Meat)' },
  { id: 'r4-bus', stage: 4, korean: '버스', ttsText: '버스', correctLabel: 'beo-seu', wrongLabels: ['taek-si', 'ho-tel', 'chul-gu'], english: 'Bus', breakdown: '버스 = beo-seu (Bus)' },
  { id: 'r4-taxi', stage: 4, korean: '택시', ttsText: '택시', correctLabel: 'taek-si', wrongLabels: ['beo-seu', 'keo-pi', 'yak-guk'], english: 'Taxi', breakdown: '택시 = taek-si (Taxi)' },
  { id: 'r4-hotel', stage: 4, korean: '호텔', ttsText: '호텔', correctLabel: 'ho-tel', wrongLabels: ['seo-ul', 'chul-gu', 'taek-si'], english: 'Hotel', breakdown: '호텔 = ho-tel (Hotel)' },
  { id: 'r4-seoul', stage: 4, korean: '서울', ttsText: '서울', correctLabel: 'Seo-ul', wrongLabels: ['ho-tel', 'chul-gu', 'beo-seu'], english: 'Seoul', breakdown: '서울 = Seo-ul (Seoul)' },
  { id: 'r4-exit', stage: 4, korean: '출구', ttsText: '출구', correctLabel: 'chul-gu', wrongLabels: ['yak-guk', 'ho-tel', 'maek-ju'], english: 'Exit', breakdown: '출구 = chul-gu (Exit)' },
  { id: 'r4-pharmacy', stage: 4, korean: '약국', ttsText: '약국', correctLabel: 'yak-guk', wrongLabels: ['chul-gu', 'taek-si', 'po-jang'], english: 'Pharmacy', breakdown: '약국 = yak-guk (Pharmacy)' },
  { id: 'r4-beer', stage: 4, korean: '맥주', ttsText: '맥주', correctLabel: 'maek-ju', wrongLabels: ['ra-myeon', 'go-gi', 'keo-pi'], english: 'Beer', breakdown: '맥주 = maek-ju (Beer)' },
  { id: 'r4-restroom', stage: 4, korean: '화장실', ttsText: '화장실', correctLabel: 'hwa-jang-sil', wrongLabels: ['ji-ha-cheol', 'pyeon-ui-jeom', 'chul-gu'], english: 'Restroom', breakdown: '화장실 = hwa-jang-sil (Restroom)' },
];

export function getRunnerRank(score: number): { title: string; korean: string } {
  if (score >= 2200) return { title: 'Line 2 Express Legend', korean: '2호선 전설' };
  if (score >= 1200) return { title: 'Seoul Commuter', korean: '서울 통근러' };
  if (score >= 500) return { title: 'Station Explorer', korean: '역 탐험가' };
  return { title: 'First-Time Rider', korean: '첫 탑승객' };
}
