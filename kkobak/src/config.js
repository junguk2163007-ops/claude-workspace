// 모든 밸런스 숫자. 난이도는 여기만 고치면 된다.
export const DAY = 24; // 게임 하루 = 24초
export const START_MONEY = 220;
export const LOTS = 12;

// 하루 일과 (0~1)
export const PHASE = { leave: 0.08, gone: 0.26, back: 0.64, home: 0.82 };

export const JOBS = ['알바', '사원', '대리', '과장', '부장', '사장'];
export const WAGES = [40, 70, 120, 200, 320, 500]; // 하루 월급
export const PROMOTE_DAYS = [2, 4, 6, 9, 12]; // 다음 직급까지 출근 일수
export const TRAIN_COST = [80, 200, 450, 900, 1800]; // 교육비(바로 승진)
export const LIVING_COST = 15; // 주민 1명 하루 생활비

export const NAMES = ['하루', '보리', '나루', '솔이', '단비', '마루', '새봄', '도담', '라온', '여름', '가온', '별이'];

export const BUILDINGS = {
  house: {
    name: '집', desc: '주민이 들어와 매일 출근하고 월급을 들고 와요',
    cost: 120, growth: 1.6, max: 6, upgrade: [500], maxLevel: 2,
  },
  bank: {
    name: '은행', desc: '가만히 둬도 1초마다 금화가 들어와요',
    cost: 200, growth: 2, max: 4, upgrade: [500, 1500], maxLevel: 3,
    perSec: [2, 5, 12],
  },
  shop: {
    name: '가게', desc: '주민이 많을수록 잘 벌어요',
    cost: 300, growth: 1.8, max: 3, upgrade: [600, 1600], maxLevel: 3,
    perResident: [20, 35, 60], // 주민 1명당 하루 매출
  },
  rental: {
    name: '원룸 건물', desc: '매일 아침 월세가 한꺼번에 들어와요',
    cost: 900, growth: 1.7, max: 4, upgrade: [1200, 3000], maxLevel: 3,
    perDay: [180, 380, 700],
  },
};

export const LOAN_STEP = 500;
export const LOAN_RATE = 0.05; // 하루 이자

export const SELL_RATE = 0.5;

// 목표를 순서대로 달성하며 마을이 커진다.
export const GOALS = [
  { id: 'bank', title: '첫 은행 짓기', reward: '가게를 지을 수 있어요',
    progress: (s, f) => [s.lots.filter((l) => l?.type === 'bank').length, 1] },
  { id: 'flow200', title: '하루 현금흐름 200원', reward: '땅 3칸과 대출이 열려요',
    progress: (s, f) => [f.net, 200] },
  { id: 'flow600', title: '하루 현금흐름 600원', reward: '원룸 건물을 지을 수 있어요',
    progress: (s, f) => [f.net, 600] },
  { id: 'flow1200', title: '하루 현금흐름 1,200원', reward: '땅 3칸이 더 열려요',
    progress: (s, f) => [f.net, 1200] },
  { id: 'free', title: '월급 빼고도 하루 1,500원', reward: '"경제적 자유" 달성',
    progress: (s, f) => [f.passive, 1500] },
  { id: 'flow5000', title: '하루 현금흐름 5,000원', reward: '꼬박꼬박 도시 완성',
    progress: (s, f) => [f.net, 5000] },
];

// 달성한 목표 수에 따라 열리는 땅 칸 수
export const openLots = (goal) => (goal >= 4 ? 12 : goal >= 2 ? 9 : 6);

// 창을 닫아둔 동안: 최대 4시간, 실제 흐름의 10%만 (최대 게임 60일)
export const AWAY = { minSec: 60, maxSec: 4 * 3600, rate: 0.1 };
