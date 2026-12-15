export interface SubwaySignItem {
  id: string;
  korean: string;
  romanization: string;
  english: string;
  breakdown: string;
  tier: 'local' | 'express';
}

export interface BlockSnapTarget {
  id: string;
  syllable: string;
  romanization: string;
  choChar: string;
  jungChar: string;
  jongChar: string | null; // null if 2-letter block
  wordHint: string;
}

export const SUBWAY_SIGNS: SubwaySignItem[] = [
  // Local tier (beginner signs & loanwords)
  { id: 'sg-1', korean: '커피', romanization: 'keo-pi', english: 'Coffee', breakdown: 'ㅋ+ㅓ · ㅍ+ㅣ', tier: 'local' },
  { id: 'sg-2', korean: '버스', romanization: 'beo-seu', english: 'Bus', breakdown: 'ㅂ+ㅓ · ㅅ+ㅡ', tier: 'local' },
  { id: 'sg-3', korean: '택시', romanization: 'taek-si', english: 'Taxi', breakdown: 'ㅌ+ㅐ+ㄱ · ㅅ+ㅣ', tier: 'local' },
  { id: 'sg-4', korean: '호텔', romanization: 'ho-tel', english: 'Hotel', breakdown: 'ㅎ+ㅗ · ㅌ+ㅔ+ㄹ', tier: 'local' },
  { id: 'sg-5', korean: '메뉴', romanization: 'me-nyu', english: 'Menu', breakdown: 'ㅁ+ㅔ · ㄴ+ㅠ', tier: 'local' },
  { id: 'sg-6', korean: '물', romanization: 'mul', english: 'Water', breakdown: 'ㅁ+ㅜ+ㄹ', tier: 'local' },
  { id: 'sg-7', korean: '밥', romanization: 'bap', english: 'Rice / Meal', breakdown: 'ㅂ+ㅏ+ㅂ', tier: 'local' },
  { id: 'sg-8', korean: '빵', romanization: 'ppang', english: 'Bread / Bakery', breakdown: 'ㅃ+ㅏ+ㅇ', tier: 'local' },
  { id: 'sg-9', korean: '서울', romanization: 'Seo-ul', english: 'Seoul', breakdown: 'ㅅ+ㅓ · ㅇ+ㅜ+ㄹ', tier: 'local' },
  { id: 'sg-10', korean: '김치', romanization: 'gim-chi', english: 'Kimchi', breakdown: 'ㄱ+ㅣ+ㅁ · ㅊ+ㅣ', tier: 'local' },
  { id: 'sg-11', korean: '라면', romanization: 'ra-myeon', english: 'Ramen', breakdown: 'ㄹ+ㅏ · ㅁ+ㅕ+ㄴ', tier: 'local' },
  { id: 'sg-12', korean: '고기', romanization: 'go-gi', english: 'Meat / BBQ', breakdown: 'ㄱ+ㅗ · ㄱ+ㅣ', tier: 'local' },

  // Express tier (real Seoul signs & travel essentials)
  { id: 'sg-13', korean: '화장실', romanization: 'hwa-jang-sil', english: 'Restroom', breakdown: 'ㅎ+ㅘ · ㅈ+ㅏ+ㅇ · ㅅ+ㅣ+ㄹ', tier: 'express' },
  { id: 'sg-14', korean: '출구', romanization: 'chul-gu', english: 'Exit', breakdown: 'ㅊ+ㅜ+ㄹ · ㄱ+ㅜ', tier: 'express' },
  { id: 'sg-15', korean: '지하철', romanization: 'ji-ha-cheol', english: 'Subway', breakdown: 'ㅈ+ㅣ · ㅎ+ㅏ · ㅊ+ㅓ+ㄹ', tier: 'express' },
  { id: 'sg-16', korean: '편의점', romanization: 'pyeon-ui-jeom', english: 'Convenience Store', breakdown: 'ㅍ+ㅕ+ㄴ · ㅇ+ㅢ · ㅈ+ㅓ+ㅁ', tier: 'express' },
  { id: 'sg-17', korean: '약국', romanization: 'yak-guk', english: 'Pharmacy', breakdown: 'ㅇ+ㅑ+ㄱ · ㄱ+ㅜ+ㄱ', tier: 'express' },
  { id: 'sg-18', korean: '환승', romanization: 'hwan-seung', english: 'Transfer (Metro)', breakdown: 'ㅎ+ㅘ+ㄴ · ㅅ+ㅡ+ㅇ', tier: 'express' },
  { id: 'sg-19', korean: '포장', romanization: 'po-jang', english: 'Takeaway / To-Go', breakdown: 'ㅍ+ㅗ · ㅈ+ㅏ+ㅇ', tier: 'express' },
  { id: 'sg-20', korean: '계산', romanization: 'gye-san', english: 'Payment / Bill', breakdown: 'ㄱ+ㅖ · ㅅ+ㅏ+ㄴ', tier: 'express' },
  { id: 'sg-21', korean: '여권', romanization: 'yeo-gwon', english: 'Passport', breakdown: 'ㅇ+ㅕ · ㄱ+ㅝ+ㄴ', tier: 'express' },
  { id: 'sg-22', korean: '공항', romanization: 'gong-hang', english: 'Airport', breakdown: 'ㄱ+ㅗ+ㅇ · ㅎ+ㅏ+ㅇ', tier: 'express' },
  { id: 'sg-23', korean: '병원', romanization: 'byeong-won', english: 'Hospital / Clinic', breakdown: 'ㅂ+ㅕ+ㅇ · ㅇ+ㅝ+ㄴ', tier: 'express' },
  { id: 'sg-24', korean: '맥주', romanization: 'maek-ju', english: 'Beer', breakdown: 'ㅁ+ㅐ+ㄱ · ㅈ+ㅜ', tier: 'express' },
];

export const BLOCK_SNAP_TARGETS: BlockSnapTarget[] = [
  { id: 'bs-1', syllable: '가', romanization: 'ga', choChar: 'ㄱ', jungChar: 'ㅏ', jongChar: null, wordHint: 'as in 가방 (bag)' },
  { id: 'bs-2', syllable: '고', romanization: 'go', choChar: 'ㄱ', jungChar: 'ㅗ', jongChar: null, wordHint: 'as in 고기 (meat)' },
  { id: 'bs-3', syllable: '나', romanization: 'na', choChar: 'ㄴ', jungChar: 'ㅏ', jongChar: null, wordHint: 'as in 나라 (country)' },
  { id: 'bs-4', syllable: '버', romanization: 'beo', choChar: 'ㅂ', jungChar: 'ㅓ', jongChar: null, wordHint: 'as in 버스 (bus)' },
  { id: 'bs-5', syllable: '스', romanization: 'seu', choChar: 'ㅅ', jungChar: 'ㅡ', jongChar: null, wordHint: 'as in 버스 (bus)' },
  { id: 'bs-6', syllable: '서', romanization: 'seo', choChar: 'ㅅ', jungChar: 'ㅓ', jongChar: null, wordHint: 'as in 서울 (Seoul)' },
  { id: 'bs-7', syllable: '호', romanization: 'ho', choChar: 'ㅎ', jungChar: 'ㅗ', jongChar: null, wordHint: 'as in 호텔 (hotel)' },
  { id: 'bs-8', syllable: '한', romanization: 'han', choChar: 'ㅎ', jungChar: 'ㅏ', jongChar: 'ㄴ', wordHint: '1st block of 한글 (Hangul)' },
  { id: 'bs-9', syllable: '글', romanization: 'geul', choChar: 'ㄱ', jungChar: 'ㅡ', jongChar: 'ㄹ', wordHint: '2nd block of 한글 (Hangul)' },
  { id: 'bs-10', syllable: '물', romanization: 'mul', choChar: 'ㅁ', jungChar: 'ㅜ', jongChar: 'ㄹ', wordHint: 'water (물)' },
  { id: 'bs-11', syllable: '밥', romanization: 'bap', choChar: 'ㅂ', jungChar: 'ㅏ', jongChar: 'ㅂ', wordHint: 'rice / meal (밥)' },
  { id: 'bs-12', syllable: '방', romanization: 'bang', choChar: 'ㅂ', jungChar: 'ㅏ', jongChar: 'ㅇ', wordHint: 'room / 2nd block of 가방' },
  { id: 'bs-13', syllable: '김', romanization: 'gim', choChar: 'ㄱ', jungChar: 'ㅣ', jongChar: 'ㅁ', wordHint: '1st block of 김치 (kimchi)' },
  { id: 'bs-14', syllable: '울', romanization: 'ul', choChar: 'ㅇ', jungChar: 'ㅜ', jongChar: 'ㄹ', wordHint: '2nd block of 서울 (Seoul)' },
];
