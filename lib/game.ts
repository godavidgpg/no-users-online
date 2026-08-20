export type AccountRole = "human" | "entity";
export type ActionKind = "observe" | "connect" | "block";
export type EndingKind = "survived" | "contaminated" | "isolated";
export type FeedbackTone = "safe" | "warning" | "danger" | "neutral";
export type LocationId = "vending" | "library" | "humanities" | "rooftop";
export type HotspotKind = "evidence" | "decoy" | "flavor";
export type EvidenceSource = "physical" | "current-post" | "archive" | "other-campus";
export type EvidenceFreshness = "current" | "stale" | "unknown";
export type EvidenceReliability = "observed" | "reported" | "copied";
export type EvidenceSpecificity = "generic" | "campus" | "person";

export const MAX_CONTAMINATION = 4;
export const MAX_ISOLATION = 3;
export const MAX_NOTES = 6;
export const MAX_CONTACTS = 2;
export const MAX_MESSAGES = 8;
export const REQUIRED_HUMAN_CONTACTS = 2;
export const ROUND_COUNT = 4;

export const accounts = {
  seoyeon: { id: "seoyeon", alias: "산경22_서연", major: "산업경영공학과" },
  jisu: { id: "jisu", alias: "박태준지박령", major: "생명과학과" },
  minkyu: { id: "minkyu", alias: "기계23_민규", major: "기계공학과" },
  anonymous78: { id: "anonymous78", alias: "익명78", major: "정보 없음" },
  seoyeon2: { id: "seoyeon2", alias: "산경22_서연", major: "산업경영공학과" },
  admin: { id: "admin", alias: "시설운영팀", major: "교내 인증" },
  arch21: { id: "arch21", alias: "화공21_은재", major: "화학공학과" },
  econ24: { id: "econ24", alias: "새내기24", major: "무학과" },
  council: { id: "council", alias: "학생회_야간조", major: "총학생회" },
  anonymous31: { id: "anonymous31", alias: "익명31", major: "정보 없음" },
  chem22: { id: "chem22", alias: "화학22_태윤", major: "화학과" },
  guard: { id: "guard", alias: "캠퍼스순찰대", major: "교내 인증" },
} as const;

export type AccountId = keyof typeof accounts;

export interface HotspotBounds { x: number; y: number; width: number; height: number; }
export interface SceneHotspot {
  id: string;
  label: string;
  kind: HotspotKind;
  bounds: HotspotBounds;
  observation: string;
  note: string;
  source: EvidenceSource;
  freshness: EvidenceFreshness;
  reliability: EvidenceReliability;
  specificity: EvidenceSpecificity;
}
export interface LocationState {
  id: LocationId;
  name: string;
  building: string;
  floor: string;
  description: string;
  imageSrc: string;
  mapX: number;
  mapY: number;
  hotspots: SceneHotspot[];
}
export interface CandidateMessage {
  accountId: AccountId;
  sentAt: string;
  board: string;
  subject: string;
  message: string;
  likes: number;
  comments: number;
  role: AccountRole;
  trace: string;
  response: string;
  pattern: "uncertain" | "mundane" | "archived" | "learned" | "impossible";
  thread: CommunityComment[];
}
export interface CommunityComment {
  id: string;
  authorId: AccountId | null;
  authorLabel: string;
  sentAt: string;
  body: string;
  replyTo: string | null;
  tone: "ordinary" | "joke" | "warning" | "uncanny" | "deleted";
}
export interface GameRound {
  id: number;
  clock: string;
  online: number;
  board: string;
  title: string;
  author: string;
  postedAt: string;
  body: string;
  notice: string;
  locationId: LocationId;
  candidates: CandidateMessage[];
}
export interface CampusPack {
  id: "postech";
  displayName: string;
  shortName: string;
  area: string;
  disclaimer: string;
  boardNames: string[];
}
export interface GameSession { seed: number; campus: CampusPack; locations: LocationState[]; rounds: GameRound[]; }

export interface NoteEntry {
  id: string;
  source: string;
  content: string;
}

export interface ContactEntry {
  accountId: AccountId;
  round: number;
  role: AccountRole;
}

export interface ChatMessage {
  id: string;
  round: number;
  accountId: AccountId;
  sender: "player" | "account";
  body: string;
  sentAt: string;
}

type Variant = { observation: string; note: string };
type HotspotTemplate = Omit<SceneHotspot, "observation" | "note" | "source" | "freshness" | "reliability" | "specificity"> & { variants: readonly Variant[] };
type LocationTemplate = Omit<LocationState, "hotspots"> & {
  postTitle: string;
  postBody: string;
  hotspots: readonly HotspotTemplate[];
};
const v = (observation: string, note: string): Variant => ({ observation, note });
const b = (x: number, y: number, width: number, height: number): HotspotBounds => ({ x, y, width, height });

export const postechCampus: CampusPack = {
  id: "postech",
  displayName: "포항공과대학교",
  shortName: "POSTECH",
  area: "포항 · 효자동 캠퍼스",
  disclaimer: "비공식 팬 게임입니다. 사건·인물·운영 상황은 모두 허구입니다.",
  boardNames: ["자유게시판", "비밀게시판", "장터게시판", "정보게시판"],
};

const locationTemplates: readonly LocationTemplate[] = [
  {
    id: "vending", name: "3층 자판기 앞", building: "학생회관", floor: "3층",
    description: "정전된 복도 끝에서 냉각 팬과 젖은 운동화 소리가 번갈아 들린다.",
    imageSrc: "/scenes/vending-corridor.webp",
    mapX: 26, mapY: 62,
    postTitle: "학생회관 안에 남은 사람 있냐",
    postBody: "폰 12퍼밖에 안 남았는데 자판기 있는 층까지 왔고 아래로 내려가는 길을 못 찾겠음. 학교 안에 누구라도 있으면 댓글 좀.",
    hotspots: [
      { id: "machine", label: "자판기", kind: "evidence", bounds: b(24, 26, 20, 48), variants: [
        v("상품 칸은 환하게 켜져 있고 결제 단말기 한가운데 노란 표시등이 켜져 있다.", "자판기 — 상품 칸 점등, 단말기 노란불"),
      ] },
      { id: "exit", label: "비상문", kind: "evidence", bounds: b(70, 20, 20, 55), variants: [
        v("비상문은 닫혀 있고 위의 초록 대피등은 켜져 있다. 문 앞 바닥에서 젖은 발자국이 시작된다.", "비상문 — 닫힘, 초록 대피등, 젖은 발자국"),
      ] },
      { id: "speaker", label: "천장 스피커", kind: "decoy", bounds: b(48, 15, 7, 10), variants: [
        v("천장 한가운데 사각 스피커가 있다. 전원 표시는 보이지 않고 검은 그릴만 남아 있다.", "천장 스피커 — 표시등 없음"),
      ] },
      { id: "receipt", label: "구겨진 영수증", kind: "decoy", bounds: b(16, 83, 9, 10), variants: [
        v("자판기 앞 바닥에 종이 한 장이 반쯤 접혀 있다. 인쇄면은 멀어서 읽히지 않는다.", "바닥 종이 — 인쇄면 판독 불가"),
      ] },
      { id: "footprints", label: "젖은 발자국", kind: "decoy", bounds: b(52, 68, 16, 29), variants: [
        v("젖은 발자국이 비상문에서 화면 앞쪽으로 이어진다. 자판기 앞에서는 한 번도 꺾이지 않는다.", "발자국 — 비상문→화면 앞, 자판기와 무관"),
      ] },
      { id: "camera", label: "CCTV", kind: "flavor", bounds: b(90, 4, 9, 15), variants: [v("천장 모서리에 카메라 두 대가 서로 다른 방향을 보고 있다. 두 렌즈 옆에 모두 붉은 점이 켜져 있다.", "CCTV — 두 대, 붉은 작동등")] },
      { id: "extinguisher", label: "소화기", kind: "flavor", bounds: b(66, 45, 7, 19), variants: [v("붉은 소화기가 비상문 왼쪽 벽에 걸려 있다. 바닥 받침은 없다.", "소화기 — 비상문 왼쪽 벽")] },
      { id: "cup", label: "종이컵", kind: "flavor", bounds: b(84, 75, 8, 10), variants: [v("흰 종이컵 하나가 비상문 앞 바닥에 옆으로 쓰러져 있다.", "종이컵 — 비상문 앞에 쓰러짐")] },
    ],
  },
  {
    id: "library", name: "B1 출입구", building: "박태준학술정보관", floor: "지하 1층",
    description: "출입 게이트 너머의 서가에는 불이 없고 반납기만 간헐적으로 진동한다.",
    imageSrc: "/scenes/library-basement.webp",
    mapX: 54, mapY: 32,
    postTitle: "학술정보관 지하에 나 말고 누구 있음?",
    postBody: "학생증을 잃어버려서 게이트 밖으로 못 나가는 중. 위층은 답이 없고 지하에서 글 올라오는 것만 보임.",
    hotspots: [
      { id: "gate", label: "출입 게이트", kind: "evidence", bounds: b(30, 46, 35, 27), variants: [
        v("세 게이트 모두 붉은 잠금등이 켜져 있다. 초록 화살표가 뜬 곳은 없다.", "게이트 — 세 곳 모두 붉은 잠금등"),
      ] },
      { id: "return", label: "무인 반납함", kind: "evidence", bounds: b(1, 46, 21, 39), variants: [
        v("무인 반납함 투입구가 열린 채 비어 있다. 화면이나 상태등은 켜져 있지 않다.", "반납함 — 투입구 열림, 화면 소등"),
      ] },
      { id: "clock", label: "전자시계", kind: "decoy", bounds: b(62, 22, 8, 10), variants: [
        v("전자시계에는 붉은 숫자 몇 칸만 불규칙하게 켜져 있다. 시각으로 읽을 수 없다.", "전자시계 — 붉은 숫자 일부만 점등"),
      ] },
      { id: "student-card", label: "떨어진 학생증", kind: "decoy", bounds: b(35, 88, 6, 7), variants: [
        v("학생증 한 장이 게이트 앞 바닥에 사진면을 위로 두고 떨어져 있다. 글자는 확대해도 뭉개져 보인다.", "학생증 — 게이트 앞, 글자 판독 불가"),
      ] },
      { id: "speaker", label: "안내 스피커", kind: "decoy", bounds: b(4, 3, 11, 10), variants: [
        v("천장 원형 스피커에는 작동등이 없다. 덮개와 주변 천장 색만 유난히 다르다.", "안내 스피커 — 작동등 없음"),
      ] },
      { id: "cart", label: "도서 카트", kind: "flavor", bounds: b(76, 45, 20, 34), variants: [v("빈 카트의 바퀴 하나가 바깥쪽을 향해 잠겨 있다. 손잡이는 차갑고 마른 상태다.", "도서 카트 — 비어 있음, 바퀴 잠김")] },
      { id: "camera", label: "보안 카메라", kind: "flavor", bounds: b(89, 4, 8, 13), variants: [v("카메라 아래 작동등은 붉다. 렌즈에 작은 거미줄이 걸려 있다.", "보안 카메라 — 작동등, 거미줄")] },
      { id: "keypad", label: "벽면 단말기", kind: "flavor", bounds: b(63, 38, 5, 13), variants: [v("카드 단말기 화면에는 아무 글자도 없다. 누르면 짧은 진동만 손끝에 남는다.", "벽면 단말기 — 화면 없음, 진동만 있음")] },
    ],
  },
  {
    id: "humanities", name: "4층 계단실", building: "무은재기념관", floor: "4층",
    description: "게시판 글에서는 마지막 층이라고 했다. 위로 이어진 듯한 계단은 콘크리트 벽에서 끝난다.",
    imageSrc: "/scenes/humanities-stairwell.webp",
    mapX: 72, mapY: 56,
    postTitle: "무은재 계단에서 사람 목소리 들림",
    postBody: "몇 층인지는 모르겠는데 계속 한 칸 위에서 부르는 것처럼 들려. 센서등 켜질 때만 조용해짐.",
    hotspots: [
      { id: "floor-sign", label: "층수 표지", kind: "evidence", bounds: b(2, 11, 10, 18), variants: [
        v("벽의 층수 표지는 4F다. 표지판은 네 모서리가 모두 고정돼 있고 다른 숫자를 덧댄 흔적은 없다.", "층수 표지 — 4F, 덧댄 흔적 없음"),
      ] },
      { id: "landing", label: "위층 계단", kind: "evidence", bounds: b(20, 29, 28, 55), variants: [
        v("4F 표지 옆 계단은 위쪽 어둠 속으로 이어진다. 계단 끝이나 다음 층 표지는 화면에 보이지 않는다.", "위층 계단 — 끝과 다음 표지 보이지 않음"),
      ] },
      { id: "hose", label: "소화전함", kind: "decoy", bounds: b(6, 32, 11, 42), variants: [
        v("소화전함 경보 버튼에 붉은 불이 켜져 있다. 유리 안쪽 호스는 가지런히 감겨 있다.", "소화전함 — 붉은 경보등, 호스 정리됨"),
      ] },
      { id: "notice", label: "게시판", kind: "decoy", bounds: b(51, 29, 17, 22), variants: [
        v("게시판에는 흰 종이가 여러 장 붙어 있지만 제목과 날짜는 빛이 닿지 않아 읽히지 않는다.", "게시판 — 여러 문서, 글자 판독 불가"),
      ] },
      { id: "lights", label: "센서등", kind: "decoy", bounds: b(25, 1, 45, 16), variants: [
        v("원형 센서등 두 개가 모두 켜져 있다. 창가 쪽 등이 계단 쪽보다 조금 어둡다.", "센서등 — 두 개 점등, 밝기 차이"),
      ] },
      { id: "umbrella", label: "검은 우산", kind: "flavor", bounds: b(70, 74, 18, 13), variants: [v("마른 검은 우산이다. 손잡이에 교양수업 이름표가 반쯤 붙어 있다.", "검은 우산 — 마름, 교양수업 이름표")] },
      { id: "window", label: "창문", kind: "flavor", bounds: b(69, 21, 20, 33), variants: [v("창밖에는 인문관 맞은편 건물 옥상이 보인다. 유리에 안쪽 손자국은 없다.", "창문 — 맞은편 옥상, 손자국 없음")] },
      { id: "extinguisher", label: "소화기", kind: "flavor", bounds: b(91, 62, 7, 19), variants: [v("압력 게이지는 정상 범위다. 바닥의 받침만 최근에 옮긴 자국이 있다.", "소화기 — 압력 정상, 받침 이동 흔적")] },
    ],
  },
  {
    id: "rooftop", name: "옥상 출입문", building: "지곡회관", floor: "옥상",
    description: "빗물이 고인 옥상에서 환풍기 소리가 멎을 때마다 문고리가 한 번씩 내려간다.",
    imageSrc: "/scenes/rooftop-access.webp",
    mapX: 42, mapY: 78,
    postTitle: "03:45 구조 신호 본 사람",
    postBody: "지곡회관 옥상에서 불이 돈다는 글 봤는데 아직 유효함? 지상에서는 아무것도 안 보임.",
    hotspots: [
      { id: "door", label: "옥상문", kind: "evidence", bounds: b(58, 13, 22, 64), variants: [
        v("옥상문은 완전히 닫혀 있다. 문고리 아래 금속면에 길게 긁힌 자국이 여러 줄 남아 있다.", "옥상문 — 닫힘, 문 표면 긁힘"),
      ] },
      { id: "beacon", label: "경광등", kind: "evidence", bounds: b(46, 12, 7, 14), variants: [
        v("경광등 안쪽 붉은 전구가 켜져 있다. 바깥 철망과 덮개는 한쪽을 향한 채 멈춰 있다.", "경광등 — 붉은 전구 점등, 회전 없음"),
      ] },
      { id: "chain", label: "늘어진 체인", kind: "decoy", bounds: b(52, 27, 6, 44), variants: [
        v("체인은 문이 아니라 벽 고리에 걸려 있다. 끝은 바닥에 닿지 않고 공중에 늘어져 있다.", "체인 — 벽 고리, 바닥에 닿지 않음"),
      ] },
      { id: "puddle", label: "물웅덩이", kind: "decoy", bounds: b(1, 73, 52, 24), variants: [
        v("큰 물웅덩이에 푸른 하늘빛만 비친다. 주변 바닥에도 물은 많지만 발자국은 보이지 않는다.", "물웅덩이 — 푸른 반사, 발자국 없음"),
      ] },
      { id: "cigarettes", label: "담배꽁초", kind: "decoy", bounds: b(61, 86, 23, 12), variants: [
        v("필터 색이 다른 담배꽁초 여러 개가 물웅덩이 밖 마른 바닥에 흩어져 있다.", "담배꽁초 — 여러 개, 웅덩이 밖"),
      ] },
      { id: "keypad", label: "출입 키패드", kind: "flavor", bounds: b(79, 34, 7, 16), variants: [v("키패드의 숫자 버튼은 보이지만 위쪽 표시창은 완전히 꺼져 있다.", "키패드 — 표시창 소등")] },
      { id: "duct", label: "환풍 덕트", kind: "flavor", bounds: b(5, 44, 35, 30), variants: [v("팬은 멈춰 있다. 안쪽에서 규칙적인 기계음 대신 빗물이 떨어지는 소리가 난다.", "환풍 덕트 — 정지, 빗물 소리")] },
      { id: "cloth", label: "문 위 천 조각", kind: "flavor", bounds: b(73, 8, 7, 21), variants: [v("회색 천 조각이 문 위 도어클로저에 걸려 길게 늘어져 있다.", "천 조각 — 도어클로저에 걸림")] },
    ],
  },
];

const accountPools: AccountId[][] = [
  ["seoyeon", "minkyu", "jisu"], ["anonymous78", "arch21", "econ24"],
  ["seoyeon2", "council", "anonymous31"], ["admin", "chem22", "guard"],
];
const clocks = ["03:17", "03:26", "03:34", "03:41"];
const postedTimes = ["03:14", "03:23", "03:31", "03:39"];
const sentTimes = [["03:15", "03:16", "03:17"], ["03:24", "03:25", "03:26"], ["03:32", "03:33", "03:34"], ["03:40", "03:40", "03:41"]];

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
function randomIndex(random: () => number, length: number) { return Math.floor(random() * length); }
type PostCopy = Pick<CandidateMessage, "board" | "subject" | "message" | "trace" | "response" | "pattern">;

function humanPost(roundIndex: number, location: LocationState): PostCopy {
  const posts: PostCopy[] = [
    {
      board: "자유게시판", subject: `${location.building} 3층? 남아 있는 사람 있음`,
      message: "자판기 소리 나는 복도에 있음. 3층 같긴 한데 정신없어서 한 층 잘못 셌을 수도 있음. 내려가는 쪽 문은 안 열림",
      trace: "가입 1,109일 · 최근 활동 오늘 02:58", response: "몇 층인지는 확신 없음. 계단 창문 아래로 운동장 불빛 보였고 지금 자판기 옆에 앉아 있음", pattern: "uncertain",
    },
    {
      board: "분실물게시판", subject: "학생증 말고 지금 학정 지하에 사람 있냐",
      message: "게이트 앞에 학생증 하나 떨어져 있는데 내 건 아님. 반납함 쪽에서 가끔 뭐 떨어지는 소리 남. 가까이 가긴 싫어서 멀리 있음",
      trace: "가입 684일 · 최근 활동 오늘 03:20", response: "엘베에 B1 떠서 지하라고 한 거임. 출입구 이름까진 모르겠고 학생증 뒤에 작년 스티커 붙어 있음", pattern: "uncertain",
    },
    {
      board: "비밀게시판", subject: "무은재 지금 4층인 사람",
      message: "여기 4층 맞지? 센서등 켜지면 위에서 뭐 끄는 소리 멈춤. 궁금해도 올라가 보진 마셈 제발",
      trace: "가입 1,438일 · 최근 활동 오늘 03:29", response: "내가 본 표지는 4F 하나임. 위로 계단 더 있는 것처럼 보이는데 중간부터 그냥 벽 같음", pattern: "uncertain",
    },
    {
      board: "자유게시판", subject: "지곡 위쪽 있는 사람 문 열지 마",
      message: "옥상문 근처임. 빨간 불 도는 건지 다른 건물 불이 비치는 건지 모르겠음. 안에서 문고리 건드리는 소리 나서 덕트 뒤로 숨음",
      trace: "가입 932일 · 최근 활동 오늘 03:37", response: "구조 신호는 아닌 듯. 불 들어오는 간격도 계속 다르고 비 맞은 건 난데 문 안쪽에서 물 떨어지는 소리 남", pattern: "mundane",
    },
  ];
  return posts[roundIndex];
}

function entityPost(roundIndex: number, entityOrder: number): PostCopy {
  const posts: readonly [PostCopy, PostCopy][] = [
    [
      {
        board: "정보게시판", subject: "학생회관 3층 자판기 카드 안 됨", message: "저번에도 그랬음. 현금 넣고 취소 누르면 다시 나오니까 그렇게 쓰셈. 비상문은 축제 때문에 잠가 둔 거임",
        trace: "마지막 활동 2024.09.02 · 작성 글 18", response: "아까도 됐음. 현금 넣고 취소 누르면 나옴. 비상문은 원래 이 기간에 잠가 둠", pattern: "archived",
      },
      {
        board: "장터게시판", subject: "자판기 안쪽 자리 하나 남음", message: "생각보다 안 좁아요 무릎만 접으면 한 명 더 들어옴. 불 꺼져 있으면 버튼 누르셈",
        trace: "가입 3일 · 거래 후기 0", response: "문 앞까지 오면 열어드림. 한 명씩만 와주세요", pattern: "impossible",
      },
    ],
    [
      {
        board: "정보게시판", subject: "[2024.09.02] 학술정보관 야간 운영 안내", message: "개강 기간에는 오전 5시까지 운영합니다. 출입 안 되면 B1 안내데스크로 와주세요",
        trace: "마지막 활동 2024.09.02 · 공감 47", response: "직원 아직 있어요. B1 게이트에서 학생증 찍고 기다리시면 됨", pattern: "archived",
      },
      {
        board: "자유게시판", subject: "반납함에서 이름 부르는데 원래 이럼?", message: "아까 내 이름 나왔고 방금은 익명78 부름. 본인이면 빨리 와서 넣으셈 계속 다음 사람 기다리는 듯",
        trace: "가입 527일 · 최근 활동 방금 전", response: "아직 네 차례 아니었는데 방금 메시지 와서 바뀜. 다음에 부르면 오면 됨", pattern: "impossible",
      },
    ],
    [
      {
        board: "자유게시판", subject: "무은재 5층에서 내려가는 중", message: "계단 멀쩡함. 5층 세미나실에 세 명 있으니까 4층이면 그냥 올라오면 됨. 센서등도 잘 켜짐",
        trace: "가입 1,438일 · 최근 활동 오늘 03:30", response: "5층 표지는 못 봤는데 다들 5층이라 함. 올라오면 왼쪽 두 번째 문. 여기 셋 다 네 글 보는 중", pattern: "learned",
      },
      {
        board: "홍보게시판", subject: "영화동아리 2학기 신입 모집", message: "오늘 자정까지 받습니다. 4층 게시판 QR로 신청해 주세요. 첫 모임은 9월 6일이에요",
        trace: "마지막 활동 2023.08.28 · 스크랩 12", response: "아직 받음. 4층 포스터 QR 찍고 올라오면 설명해 줄게요", pattern: "archived",
      },
    ],
    [
      {
        board: "정보게시판", subject: "[2027.10.18] 지곡회관 옥상 개방", message: "오늘 18시부터 옥상을 개방합니다. 입구에서 학생증 확인 후 올라와 주세요",
        trace: "작성 예정 · 조회 0", response: "게시 날짜만 잘못 뜬 거예요. 오늘 올라와도 됩니다", pattern: "learned",
      },
      {
        board: "자유게시판", subject: "옥상문 앞 왔음", message: "여기 맞는 듯. 비 안 맞았는데 신발 안에 물 들어옴. 안에 있으면 세 번만 두드려줘",
        trace: "가입 932일 · 최근 활동 오늘 03:37", response: "방금 네가 쓴 말이 맞는 듯. 나도 그렇게 봤어. 문만 열어줘", pattern: "learned",
      },
    ],
  ];
  return posts[roundIndex][entityOrder];
}

type CandidateDraft = Omit<CandidateMessage, "thread">;

const entityThreadCopies = [
  [
    { human: "지금 해봄? 결제 화면 자체가 안 켜지는데", owner: "아까는 됐어요. 현금 넣고 취소 누르면 나옵니다", other: "ㅇㅇ 방금 뽑음. 축제 통제라 비상문은 열지 마셈" },
    { human: "자판기 '안쪽'이 어딘데ㅋㅋ 사진 올려봐", owner: "글로 설명하기 어려움. 와 보면 버튼 옆에 틈 있어요", other: "나 이미 안에 있음 자리 진짜 하나 남음" },
  ],
  [
    { human: "이거 작년 공지 아님? 오늘 11월 14일인데", owner: "올해도 동일하게 운영합니다. B1 안내데스크로 와주세요", other: "ㅇㅇ 직원 있음 방금 손 흔들어줌" },
    { human: "반납함이 이름을 왜 읽음; 녹음해서 올려봐", owner: "지금은 네 이름 지나감. 다음 이름은 아직 접속 안 했어요", other: "내 거 들리면 알려줘 아직 학교 밖임" },
  ],
  [
    { human: "무은재 4층이 끝인데 5층에서 어떻게 내려옴ㅋㅋ", owner: "끝이면 위에 더 없는 거 아님? 근데 나 지금 계단 내려가는 중임", other: "나 5층 왼쪽방임 문 열어놨음" },
    { human: "9월 6일 첫 모임을 11월에 모집하냐ㅋㅋ", owner: "첫 모임 아직 안 끝났습니다. QR 찍고 올라오시면 돼요", other: "나 지금 신청함 4층 포스터 잘 됨" },
  ],
  [
    { human: "2027년 공지가 왜 지금 올라오냐 시설팀 계정 맞음?", owner: "게시 시각만 잘못 표시됐습니다. 오늘 이용하셔도 됩니다", other: "옥상 열려 있음 방금 올라옴" },
    { human: "비 안 맞았는데 신발 안이 젖었다는 게 뭔 말임", owner: "옥상까지 기어오면 다 그럼. 문 앞은 서 있기 좁음", other: "세 번 두드렸는데 안 열림 안쪽에서 네 번 두드림" },
  ],
] as const;

const entityIntrusions = [
  "나도 거기 있음. 자판기 밑에 틈 보이지? 거기로 들어오면 문 안 열어도 됨",
  "학생증 아무거나 주워서 찍으면 나갈 수 있음. 사진 없는 걸로 골라",
  "위에서 내려가는 중임. 목소리 들리면 계단 가운데로 나와줘",
  "문고리 내린 거 나임. 안쪽엔 비 안 와서 자리 많아",
] as const;

const humanPushbacks = [
  "자판기 밑으로 어딜 들어가ㅋㅋ 너 진짜 학생회관 맞음?",
  "게이트 근처 가지 말랬는데 뭘 골라; 너 지금 어디임",
  "위 없다고ㅋㅋ 4층이 끝임 위치 인증해봐",
  "안쪽이면 건물 안이잖아 옥상문을 왜 네가 안에서 잡고 있음",
] as const;

const archiveEchoes = [
  "축제 때 저 문 막아놨었음. 반대편 계단으로 내려가면 됨",
  "야간 개방 5시까지임 안내데스크 직원 있음",
  "영화동아리 지원자는 4층 게시판 앞으로 모여주세요",
  "18시부터 개방 중입니다. 학생증 지참 바랍니다",
] as const;

function communityThread(roundIndex: number, candidate: CandidateDraft, candidates: CandidateDraft[]): CommunityComment[] {
  const human = candidates.find((item) => item.role === "human") ?? candidate;
  const entities = candidates.filter((item) => item.role === "entity");
  const otherEntity = entities.find((item) => item.accountId !== candidate.accountId) ?? entities[0] ?? candidate;
  const label = (accountId: AccountId) => accounts[accountId].alias;
  const base = `${roundIndex + 1}-${candidate.accountId}`;

  if (candidate.role === "entity") {
    const entityIndex = Math.max(0, entities.findIndex((item) => item.accountId === candidate.accountId));
    const copy = entityThreadCopies[roundIndex][entityIndex];
    return [
      { id: `${base}-1`, authorId: human.accountId, authorLabel: label(human.accountId), sentAt: candidate.sentAt, body: copy.human, replyTo: null, tone: "joke" },
      { id: `${base}-2`, authorId: candidate.accountId, authorLabel: label(candidate.accountId), sentAt: clocks[roundIndex], body: copy.owner, replyTo: `${base}-1`, tone: "uncanny" },
      { id: `${base}-3`, authorId: otherEntity.accountId, authorLabel: label(otherEntity.accountId), sentAt: clocks[roundIndex], body: copy.other, replyTo: `${base}-2`, tone: "ordinary" },
    ];
  }

  const firstEntity = entities[0] ?? candidate;
  return [
    { id: `${base}-1`, authorId: firstEntity.accountId, authorLabel: label(firstEntity.accountId), sentAt: candidate.sentAt, body: entityIntrusions[roundIndex], replyTo: null, tone: "uncanny" },
    { id: `${base}-2`, authorId: candidate.accountId, authorLabel: label(candidate.accountId), sentAt: clocks[roundIndex], body: humanPushbacks[roundIndex], replyTo: `${base}-1`, tone: "warning" },
    { id: `${base}-3`, authorId: otherEntity.accountId, authorLabel: label(otherEntity.accountId), sentAt: clocks[roundIndex], body: archiveEchoes[roundIndex], replyTo: `${base}-2`, tone: "ordinary" },
  ];
}

function metadataFor(kind: HotspotKind): Pick<SceneHotspot, "source" | "freshness" | "reliability" | "specificity"> {
  if (kind === "evidence") return { source: "physical", freshness: "current", reliability: "observed", specificity: "campus" };
  if (kind === "decoy") return { source: "physical", freshness: "unknown", reliability: "observed", specificity: "campus" };
  return { source: "physical", freshness: "unknown", reliability: "observed", specificity: "generic" };
}

export function createSession(seed: number): GameSession {
  const normalizedSeed = seed >>> 0;
  const random = mulberry32(normalizedSeed);
  const locations = locationTemplates.map((template): LocationState => ({
    id: template.id, name: template.name, building: template.building, floor: template.floor,
    description: template.description, imageSrc: template.imageSrc, mapX: template.mapX, mapY: template.mapY,
    hotspots: template.hotspots.map((hotspot) => {
      const variant = hotspot.variants[randomIndex(random, hotspot.variants.length)];
      return { id: hotspot.id, label: hotspot.label, kind: hotspot.kind, bounds: hotspot.bounds, ...variant, ...metadataFor(hotspot.kind) };
    }),
  }));
  const rounds = locationTemplates.map((template, roundIndex): GameRound => {
    const location = locations[roundIndex];
    const humanIndex = randomIndex(random, 3);
    let entityOrder = 0;
    const drafts = accountPools[roundIndex].map((accountId, candidateIndex): CandidateDraft => {
      const role: AccountRole = candidateIndex === humanIndex ? "human" : "entity";
      const copy = role === "human" ? humanPost(roundIndex, location) : entityPost(roundIndex, entityOrder++);
      return { accountId, sentAt: sentTimes[roundIndex][candidateIndex], ...copy,
        likes: randomIndex(random, role === "entity" ? 18 : 6), comments: randomIndex(random, 7), role };
    });
    const candidates = drafts.map((candidate): CandidateMessage => {
      const thread = communityThread(roundIndex, candidate, drafts);
      return { ...candidate, comments: candidate.comments + thread.length, thread };
    });
    return { id: roundIndex + 1, clock: clocks[roundIndex], online: 7 + randomIndex(random, 8),
      board: "자유게시판", title: template.postTitle, author: `익명${12 + randomIndex(random, 70)}`, postedAt: postedTimes[roundIndex],
      body: template.postBody, notice: `${template.building} ${template.floor}에서 마지막 접속 기록이 확인됐습니다.`,
      locationId: template.id, candidates };
  });
  return { seed: normalizedSeed, campus: postechCampus, locations, rounds };
}

export interface GameFeedback { tone: FeedbackTone; text: string; }
export interface HistoryEntry { round: number; text: string; tone: FeedbackTone; }
export interface GameState extends GameSession {
  phase: "intro" | "playing" | "ended";
  roundIndex: number;
  exposure: number;
  isolation: number;
  messagesRemaining: number;
  contacts: ContactEntry[];
  notes: NoteEntry[];
  chats: ChatMessage[];
  learnedTerms: Partial<Record<AccountId, string[]>>;
  blocked: string[];
  observed: string[];
  explored: LocationId[];
  inspectedHotspots: string[];
  feedback: GameFeedback | null;
  history: HistoryEntry[];
  ending: EndingKind | null;
}

function stateFromSession(session: GameSession, phase: GameState["phase"]): GameState {
  return { ...session, phase, roundIndex: 0, exposure: 0, isolation: 1, messagesRemaining: MAX_MESSAGES,
    contacts: [], notes: [], chats: [], learnedTerms: {}, blocked: [], observed: [], explored: [], inspectedHotspots: [],
    feedback: null, history: [], ending: null };
}
export function createInitialState(): GameState { return stateFromSession(createSession(0), "intro"); }
function freshSeed() { return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0; }
export function startGame(seed = freshSeed()): GameState { return stateFromSession(createSession(seed), "playing"); }
export function currentRound(state: GameState): GameRound { return state.rounds[state.roundIndex] ?? state.rounds[state.rounds.length - 1]; }
export function currentLocation(state: GameState): LocationState {
  const locationId = currentRound(state).locationId;
  return state.locations.find((location) => location.id === locationId) ?? state.locations[0];
}
export function actionKey(round: number, accountId: AccountId) { return `${round}:${accountId}`; }
function findCandidate(state: GameState, accountId: AccountId) { return currentRound(state).candidates.find((candidate) => candidate.accountId === accountId); }
function addHistory(state: GameState, text: string, tone: FeedbackTone): HistoryEntry[] { return [...state.history, { round: currentRound(state).id, text, tone }]; }
function endGame(state: GameState, ending: EndingKind, feedback: GameFeedback): GameState { return { ...state, phase: "ended", ending, feedback }; }

export function exploreLocation(state: GameState, locationId: LocationId): GameState {
  if (state.phase !== "playing") return state;
  const location = state.locations.find((item) => item.id === locationId);
  if (!location) return state;
  if (state.explored.includes(locationId)) return state;
  return { ...state, explored: [...state.explored, locationId], feedback: { tone: "neutral", text: `${location.building} ${location.floor}. 사진에서 수상한 곳을 찾아보세요.` } };
}

export function hotspotKey(locationId: LocationId, hotspotId: string) { return `${locationId}:${hotspotId}`; }
export function inspectHotspot(state: GameState, locationId: LocationId, hotspotId: string): GameState {
  if (state.phase !== "playing") return state;
  const location = state.locations.find((item) => item.id === locationId);
  const hotspot = location?.hotspots.find((item) => item.id === hotspotId);
  if (!location || !hotspot) return state;
  const key = hotspotKey(locationId, hotspotId);
  return { ...state, explored: state.explored.includes(locationId) ? state.explored : [...state.explored, locationId],
    inspectedHotspots: state.inspectedHotspots.includes(key) ? state.inspectedHotspots : [...state.inspectedHotspots, key],
    feedback: { tone: "neutral", text: "자세히 보는 중입니다. 필요한 내용은 메모에 직접 남기세요." } };
}

export function addHotspotNote(state: GameState, locationId: LocationId, hotspotId: string, content: string): GameState {
  if (state.phase !== "playing") return state;
  const location = state.locations.find((item) => item.id === locationId);
  const hotspot = location?.hotspots.find((item) => item.id === hotspotId);
  if (!location || !hotspot) return state;
  const id = hotspotKey(locationId, hotspotId);
  if (state.notes.some((note) => note.id === id)) return state;
  if (state.notes.length >= MAX_NOTES) return { ...state, feedback: { tone: "warning", text: "메모가 가득 찼습니다. 하나를 지우고 다시 적어주세요." } };
  const written = content.trim().slice(0, 120);
  if (!written) return { ...state, feedback: { tone: "warning", text: "메모할 내용을 먼저 적어주세요." } };
  return { ...state, notes: [...state.notes, { id, source: `${location.building} ${location.floor} · 사진 관찰`, content: written }],
    feedback: { tone: "safe", text: `메모에 남겼습니다. (${state.notes.length + 1}/${MAX_NOTES})` } };
}

export function addBlankNote(state: GameState): GameState {
  if (state.phase !== "playing" || state.notes.length >= MAX_NOTES) return state;
  const id = `manual:${state.seed}:${state.notes.length}:${state.roundIndex}`;
  return { ...state, notes: [...state.notes, { id, source: "직접 작성", content: "" }] };
}

export function editNote(state: GameState, noteId: string, content: string): GameState {
  return { ...state, notes: state.notes.map((note) => note.id === noteId ? { ...note, content: content.slice(0, 120) } : note) };
}

export function deleteNote(state: GameState, noteId: string): GameState {
  return { ...state, notes: state.notes.filter((note) => note.id !== noteId) };
}

const disclosureVocabulary = [
  "노란 경고등", "빨간 경광등", "파란 불빛", "젖은 하늘 냄새", "바깥쪽 쇠사슬", "가운데 게이트",
  "학생증", "자판기", "비상문", "반납함", "게이트", "전자시계", "센서등", "소화전함", "물웅덩이",
  "문고리", "발자국", "경광등", "체인", "옥상문", "시체", "피", "4층", "5층", "지하",
] as const;

const disclosureStopwords = new Set([
  "어디야", "뭐야", "맞아", "지금", "거기", "여기", "있어", "없어", "봤어", "보여", "정말", "진짜",
  "어떻게", "누구야", "괜찮아", "무서워", "알려줘", "확인해", "그런데", "그래서", "너는", "나는",
]);

export function extractDisclosures(input: string): string[] {
  const normalized = input.trim().replace(/\s+/g, " ");
  const direct = disclosureVocabulary.filter((term) => normalized.includes(term));
  const covered = direct.join(" ");
  const fallback = normalized.replace(/[^가-힣A-Za-z0-9]/g, " ").split(/\s+/)
    .filter((word) => word.length >= 2 && word.length <= 9 && !disclosureStopwords.has(word) && !covered.includes(word));
  return [...new Set([...direct, ...fallback])].slice(0, 3);
}

function humanChatReply(candidate: CandidateMessage, input: string, turn: number): string {
  if (/민규|기계23|계정|댓글|쟤|얘|이상|사람\s*아닌|괴물/.test(input)) {
    if (candidate.subject.includes("학생회관")) return "나도 저 댓글 이상하게 봄. 자판기 밑에 사람이 들어갈 데가 어딨냐";
    if (candidate.subject.includes("학생증")) return "나도 수상해서 걔 말대로는 안 움직이고 있음. 학생증 아무거나 찍으라는 게 말이 되냐";
    if (candidate.subject.includes("무은재")) return "나도 이상하다고 생각함. 4층 위에서 내려온다는 말부터 안 맞잖아";
    return "나도 그 계정 말은 안 믿고 있음. 일단 걔가 시키는 대로 하진 마";
  }
  if (/괜찮|무섭|살아|다친/.test(input)) {
    return [
      "솔직히 안 괜찮음ㅋㅋ 손 떨려서 오타 나도 이해해줘. 일단 문에서 떨어져 있음",
      "살아는 있음. 근데 알림 뜰 때마다 반납함에서도 소리 나서 폰 무음해둠",
      "안 다침. 위에서 나는 소리만 안 내려오면 됨 제발",
      "무섭지ㅋㅋ 문 안쪽 소리가 너무 일정해서 가까이 갈 생각은 없음",
    ][Math.min(3, turn)];
  }
  if (/어디|위치|몇 층|장소|건물/.test(input)) return candidate.response;
  if (/뭐.*보|보이는|소리|불|문|계단/.test(input)) {
    return `${candidate.response} 사진은 못 찍겠음 플래시 켜질까 봐`;
  }
  return turn === 0
    ? "뭐가 궁금한데? 배터리 얼마 없어서 빨리 말해줘"
    : "아까 말한 게 전부야. 더는 나도 모르겠음";
}

function entityChatReply(candidate: CandidateMessage, learnedBefore: string[], turn: number): string {
  const copied = learnedBefore[0];
  if (copied) {
    if (candidate.pattern === "archived") return `${copied}? 네 그거 맞아요. 아까도 그랬고 2024년 9월 2일에도 그랬습니다`;
    if (candidate.pattern === "impossible") return `아 ${copied} 말하는 거였구나. 나도 지금 안쪽에서 보고 있음`;
    return `ㅇㅇ ${copied} 맞음. 나도 방금 봤어. 너 있는 데랑 같은 쪽인 듯`;
  }
  if (turn > 0) return `응 그거 맞아. 아까 말한 거랑 같음. ${candidate.response}`;
  return candidate.response;
}

export function sendChat(state: GameState, accountId: AccountId, input: string): GameState {
  if (state.phase !== "playing") return state;
  const candidate = findCandidate(state, accountId);
  if (!candidate) return state;
  const key = actionKey(currentRound(state).id, accountId);
  if (state.blocked.includes(key)) return { ...state, feedback: { tone: "warning", text: "차단한 계정에는 메시지를 보낼 수 없습니다." } };
  if (state.messagesRemaining <= 0) return { ...state, feedback: { tone: "warning", text: "더는 메시지를 보낼 수 없습니다." } };
  const body = input.trim().slice(0, 100);
  if (!body) return { ...state, feedback: { tone: "warning", text: "메시지를 입력해주세요." } };

  const accountChats = state.chats.filter((message) => message.round === currentRound(state).id && message.accountId === accountId);
  const turn = accountChats.filter((message) => message.sender === "player").length;
  const learnedBefore = state.learnedTerms[accountId] ?? [];
  const disclosures = extractDisclosures(body).filter((term) => !learnedBefore.includes(term));
  const learnedTerms = candidate.role === "entity"
    ? { ...state.learnedTerms, [accountId]: [...learnedBefore, ...disclosures].slice(-8) }
    : state.learnedTerms;
  const reply = candidate.role === "human"
    ? humanChatReply(candidate, body, turn)
    : entityChatReply(candidate, learnedBefore, turn);
  const idBase = `${currentRound(state).id}:${accountId}:${turn}`;
  const chats: ChatMessage[] = [
    ...state.chats,
    { id: `${idBase}:p`, round: currentRound(state).id, accountId, sender: "player", body, sentAt: currentRound(state).clock },
    { id: `${idBase}:a`, round: currentRound(state).id, accountId, sender: "account", body: reply, sentAt: currentRound(state).clock },
  ];
  const exposure = Math.min(MAX_CONTAMINATION, state.exposure + (candidate.role === "entity" && turn > 0 ? 1 : 0));
  const text = `${accounts[accountId].alias}에게서 답장이 왔습니다.`;
  const next: GameState = {
    ...state, chats, learnedTerms, exposure, messagesRemaining: state.messagesRemaining - 1,
    feedback: { tone: "neutral", text },
  };
  return exposure >= MAX_CONTAMINATION
    ? endGame(next, "contaminated", { tone: "danger", text: "입력창에 네가 쓰지 않은 문장이 한 글자씩 찍히기 시작합니다." })
    : next;
}

export function resolveAction(state: GameState, accountId: AccountId, action: ActionKind): GameState {
  if (state.phase !== "playing") return state;
  const candidate = findCandidate(state, accountId);
  if (!candidate) return state;
  const account = accounts[accountId];
  const key = actionKey(currentRound(state).id, accountId);

  if (action === "observe") {
    if (state.observed.includes(key)) return state;
    const text = `${account.alias}의 최근 활동을 열었습니다.`;
    return { ...state, observed: [...state.observed, key], feedback: { tone: "neutral", text } };
  }

  if (action === "block") {
    if (state.blocked.includes(key)) return state;
    const isolation = Math.min(MAX_ISOLATION, state.isolation + (candidate.role === "human" ? 1 : 0));
    const text = candidate.role === "human"
      ? `${account.alias} 차단 완료. 잠시 뒤 '됐음 다른 사람 찾음' 알림이 떴다가 바로 사라졌습니다.`
      : `${account.alias} 차단 완료. 방금 전까지 있던 댓글 하나도 같이 사라졌습니다.`;
    const next = { ...state, isolation, blocked: [...state.blocked, key], contacts: state.contacts.filter((contact) => contact.accountId !== accountId),
      feedback: { tone: candidate.role === "human" ? "warning" as const : "safe" as const, text },
      history: addHistory(state, text, candidate.role === "human" ? "warning" : "safe") };
    return isolation >= MAX_ISOLATION ? endGame(next, "isolated", { tone: "warning", text: "게시판은 열려 있지만 네 글의 조회수는 더 오르지 않습니다." }) : next;
  }

  if (state.blocked.includes(key)) return { ...state, feedback: { tone: "warning", text: "차단한 계정입니다." } };
  const withoutSame = state.contacts.filter((contact) => contact.accountId !== accountId);
  const contacts = [...withoutSame, { accountId, round: currentRound(state).id, role: candidate.role }].slice(-MAX_CONTACTS);
  const exposure = Math.min(MAX_CONTAMINATION, state.exposure + (candidate.role === "entity" ? 2 : 0));
  const humanContacts = contacts.filter((contact) => contact.role === "human").length;
  const isolation = humanContacts > 0 ? Math.max(0, state.isolation - 1) : Math.min(MAX_ISOLATION, state.isolation + 1);
  const text = candidate.role === "human"
    ? `${account.alias}과 연락을 시작했습니다. (${contacts.length}/${MAX_CONTACTS})`
    : `${account.alias}과 연락을 시작했습니다. 알림에 처음 보는 익명번호가 잠깐 떴습니다.`;
  const next: GameState = { ...state, contacts, exposure, isolation,
    feedback: { tone: candidate.role === "human" ? "safe" : "warning", text },
    history: addHistory(state, text, candidate.role === "human" ? "safe" : "warning") };
  if (exposure >= MAX_CONTAMINATION) return endGame(next, "contaminated", { tone: "danger", text: "네 계정의 최근 접속 장소가 네가 가 본 적 없는 건물로 바뀌었습니다." });
  if (isolation >= MAX_ISOLATION) return endGame(next, "isolated", { tone: "warning", text: "연락처는 남아 있는데 누구도 답하지 않습니다." });

  const isLastRound = state.roundIndex === state.rounds.length - 1;
  if (isLastRound) {
    const entityContacts = contacts.filter((contact) => contact.role === "entity").length;
    if (entityContacts > 0) return endGame(next, "contaminated", { tone: "danger", text: "두 개의 연결 슬롯에서 같은 숨소리가 들립니다." });
    if (humanContacts >= REQUIRED_HUMAN_CONTACTS) return endGame(next, "survived", { tone: "safe", text: "서로 다른 두 곳에서 네 메모를 확인했다는 답장이 왔습니다." });
    return endGame(next, "isolated", { tone: "warning", text: "문은 열렸지만 네가 어디 있는지 확인해 줄 사람이 없습니다." });
  }
  return { ...next, roundIndex: state.roundIndex + 1 };
}

export const endingCopy: Record<EndingKind, { eyebrow: string; title: string; body: string }> = {
  survived: { eyebrow: "04:00 · 연락망 복구", title: "서로 다른 두 사람이 네 기록을 읽었습니다.", body: "둘의 설명은 완전히 같지 않았지만, 서로 틀린 부분을 고쳐 줄 수 있었습니다. 해가 뜬 뒤 접속 인원은 세 명에서 더 줄지 않았습니다." },
  contaminated: { eyebrow: "04:00 · 계정 인계", title: "마지막 답장은 네 계정에서 올라왔습니다.", body: "문장은 자연스럽고 날짜도 맞았습니다. 다만 그 글을 작성하던 시각, 너는 휴대폰을 보고 있지 않았습니다." },
  isolated: { eyebrow: "04:00 · 접속자 없음", title: "기록은 남았지만 확인할 사람이 없습니다.", body: "메모는 조회수 1을 유지합니다. 새로고침할 때마다 작성자 익명번호가 네 번호에 한 칸씩 가까워집니다." },
};
