export type AccountRole = "human" | "entity";
export type ActionKind = "connect" | "block";
export type EndingKind = "survived" | "contaminated" | "isolated";
export type FeedbackTone = "safe" | "warning" | "danger" | "neutral";
export type LocationId = "vending" | "library" | "humanities" | "rooftop";
export type HotspotKind = "evidence" | "decoy" | "flavor";

export const MAX_CONTAMINATION = 2;
export const MAX_ISOLATION = 3;
export const REQUIRED_HUMAN_CONTACTS = 3;
export const ROUND_COUNT = 4;

export const accounts = {
  seoyeon: { id: "seoyeon", alias: "산경22_서연", major: "산업경영공학과" },
  jisu: { id: "jisu", alias: "도서관지박령", major: "생명과학과" },
  minkyu: { id: "minkyu", alias: "기계23_민규", major: "기계공학과" },
  anonymous78: { id: "anonymous78", alias: "익명78", major: "정보 없음" },
  seoyeon2: { id: "seoyeon2", alias: "산경22_서연", major: "산업경영공학과" },
  admin: { id: "admin", alias: "안전관리자", major: "교내 인증" },
  arch21: { id: "arch21", alias: "건축21_은재", major: "건축학과" },
  econ24: { id: "econ24", alias: "새내기24", major: "경제학과" },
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
}
export interface LocationState {
  id: LocationId;
  name: string;
  building: string;
  floor: string;
  description: string;
  imageSrc: string;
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
export interface GameSession { seed: number; locations: LocationState[]; rounds: GameRound[]; }

type Variant = { observation: string; note: string };
type HotspotTemplate = Omit<SceneHotspot, "observation" | "note"> & { variants: readonly Variant[] };
type LocationTemplate = Omit<LocationState, "hotspots"> & {
  postTitle: string;
  postBody: string;
  hotspots: readonly HotspotTemplate[];
};
const v = (observation: string, note: string): Variant => ({ observation, note });
const b = (x: number, y: number, width: number, height: number): HotspotBounds => ({ x, y, width, height });

const locationTemplates: readonly LocationTemplate[] = [
  {
    id: "vending", name: "3층 자판기 앞", building: "학생회관", floor: "3층",
    description: "정전된 복도 끝에서 냉각 팬과 젖은 운동화 소리가 번갈아 들린다.",
    imageSrc: "/scenes/vending-corridor.webp",
    postTitle: "학생회관 안에 남은 사람 있냐",
    postBody: "배터리 12퍼. 자판기 있는 층까지 왔는데 아래로 내려가는 길을 못 찾겠음. 학교 안이면 아무 말이나 남겨줘.",
    hotspots: [
      { id: "machine", label: "자판기", kind: "evidence", bounds: b(24, 26, 20, 48), variants: [
        v("상품 칸은 환하게 켜져 있지만 결제 단말기에는 노란 오류등 하나만 남아 있다.", "자판기 — 결제 단말기 노란 오류등"),
        v("상품 칸 조명은 꺼져 있고 맨 아래 배출구에서 차가운 바람만 새어 나온다.", "자판기 — 상품 칸 소등, 배출구 냉기"),
      ] },
      { id: "exit", label: "비상문", kind: "evidence", bounds: b(70, 20, 20, 55), variants: [
        v("손잡이는 움직이지 않는다. 문틀 바깥쪽에서 감긴 쇠사슬 때문에 안에서는 풀 수 없다.", "비상문 — 바깥쪽 쇠사슬"),
        v("문이 손바닥 너비만큼 열려 있다. 틈 사이로 빗물과 낙엽이 안쪽으로 들어왔다.", "비상문 — 손바닥 너비로 열림"),
      ] },
      { id: "speaker", label: "천장 스피커", kind: "decoy", bounds: b(48, 15, 7, 10), variants: [
        v("스피커에서 세 번의 잡음 뒤 오래된 교가 첫 소절이 흘러나온다. 녹음 날짜는 확인할 수 없다.", "스피커 — 잡음 3회 뒤 교가, 시점 불명"),
        v("스피커는 꺼져 있다. 바로 옆 천장 점검표에는 지난 학기 날짜가 적혀 있다.", "스피커 — 소등, 지난 학기 점검표"),
      ] },
      { id: "receipt", label: "구겨진 영수증", kind: "decoy", bounds: b(16, 83, 9, 10), variants: [
        v("젖은 영수증에는 오늘보다 닷새 전 날짜와 18:42가 찍혀 있다. 지금 상황을 보여 주는 기록은 아니다.", "영수증 — 닷새 전 18:42"),
        v("영수증 뒷면에 ‘우산 학생회실’이라고 적혀 있다. 잉크는 이미 물에 번져 오래돼 보인다.", "영수증 — 우산 학생회실, 작성 시점 불명"),
      ] },
      { id: "footprints", label: "젖은 발자국", kind: "decoy", bounds: b(52, 68, 16, 29), variants: [
        v("발자국은 비상문에서 자판기 쪽으로 이어지지만 가장자리부터 말라 있다. 방금 생긴 흔적은 아니다.", "발자국 — 비상문→자판기, 오래된 흔적"),
        v("서로 다른 운동화 밑창 두 개가 겹쳐 있다. 어느 쪽이 먼저였는지는 구분되지 않는다.", "발자국 — 두 종류가 겹침, 순서 불명"),
      ] },
      { id: "camera", label: "CCTV", kind: "flavor", bounds: b(90, 4, 9, 15), variants: [v("렌즈 옆 붉은 점은 켜져 있지만 카메라는 벽만 향해 천천히 떨리고 있다.", "CCTV — 작동등, 벽을 향함")] },
      { id: "extinguisher", label: "소화기", kind: "flavor", bounds: b(66, 45, 7, 19), variants: [v("봉인 끈은 멀쩡하다. 손잡이에 축제 때 쓰던 파란 리본이 묶여 있다.", "소화기 — 봉인 정상, 파란 리본")] },
      { id: "cup", label: "종이컵", kind: "flavor", bounds: b(84, 75, 8, 10), variants: [v("빈 종이컵 안쪽에 믹스커피가 굳어 있다. 컵은 움직이지 않는다.", "종이컵 — 굳은 커피 자국")] },
    ],
  },
  {
    id: "library", name: "B1 출입구", building: "중앙도서관", floor: "지하 1층",
    description: "출입 게이트 너머의 서가에는 불이 없고 반납기만 간헐적으로 진동한다.",
    imageSrc: "/scenes/library-basement.webp",
    postTitle: "도서관 지하에 나 말고 누구 있음?",
    postBody: "학생증을 잃어버려서 게이트 밖으로 못 나가는 중. 위층은 답이 없고 지하에서 글 올라오는 것만 보임.",
    hotspots: [
      { id: "gate", label: "출입 게이트", kind: "evidence", bounds: b(30, 46, 35, 27), variants: [
        v("세 게이트 모두 붉은 잠금등이다. 가운데 게이트만 8초마다 경고음 없이 한 번 깜빡인다.", "게이트 — 전체 잠금, 가운데만 8초 점멸"),
        v("왼쪽 게이트에만 초록 화살표가 떠 있다. 통과 막대는 밀어도 전혀 움직이지 않는다.", "게이트 — 왼쪽 초록불, 막대 고정"),
      ] },
      { id: "return", label: "무인 반납함", kind: "evidence", bounds: b(1, 46, 21, 39), variants: [
        v("투입구가 열린 채 멈춰 있다. 안쪽 컨베이어에서는 책이 아니라 물방울 떨어지는 소리가 난다.", "반납함 — 투입구 열림, 내부 물방울 소리"),
        v("투입구는 잠겼고 화면에 반납 처리 0권이 반복해서 표시된다.", "반납함 — 잠김, 처리 0권 반복"),
      ] },
      { id: "clock", label: "전자시계", kind: "decoy", bounds: b(62, 22, 8, 10), variants: [
        v("전자시계는 02:51에서 멈춰 있다. 유리 위 먼지가 두꺼워 정전 전부터 고장이었던 듯하다.", "전자시계 — 02:51 정지, 오래된 먼지"),
        v("붉은 숫자가 현재보다 17분 빠르다. 옆면의 시간 조정 덮개가 열려 있다.", "전자시계 — 17분 빠름, 덮개 열림"),
      ] },
      { id: "student-card", label: "떨어진 학생증", kind: "decoy", bounds: b(35, 88, 6, 7), variants: [
        v("학생증 사진은 긁혀 보이지 않는다. 뒷면 도서 대출 스티커는 작년 2학기 것이다.", "학생증 — 사진 훼손, 작년 대출 스티커"),
        v("졸업생 출입증이다. 유효기간은 이미 두 달 전에 끝났다.", "출입증 — 졸업생용, 두 달 전 만료"),
      ] },
      { id: "speaker", label: "안내 스피커", kind: "decoy", bounds: b(4, 3, 11, 10), variants: [
        v("아주 작은 볼륨으로 ‘폐관 10분 전’ 안내가 반복된다. 어느 날의 녹음인지는 알 수 없다.", "스피커 — 폐관 10분 전 안내 반복"),
        v("전원 잡음 사이로 책 넘기는 소리만 들린다. 사람 목소리는 없다.", "스피커 — 책장 소리, 음성 없음"),
      ] },
      { id: "cart", label: "도서 카트", kind: "flavor", bounds: b(76, 45, 20, 34), variants: [v("빈 카트의 바퀴 하나가 바깥쪽을 향해 잠겨 있다. 손잡이는 차갑고 마른 상태다.", "도서 카트 — 비어 있음, 바퀴 잠김")] },
      { id: "camera", label: "보안 카메라", kind: "flavor", bounds: b(89, 4, 8, 13), variants: [v("카메라 아래 작동등은 붉다. 렌즈에 작은 거미줄이 걸려 있다.", "보안 카메라 — 작동등, 거미줄")] },
      { id: "keypad", label: "벽면 단말기", kind: "flavor", bounds: b(63, 38, 5, 13), variants: [v("카드 단말기 화면에는 아무 글자도 없다. 누르면 짧은 진동만 손끝에 남는다.", "벽면 단말기 — 화면 없음, 진동만 있음")] },
    ],
  },
  {
    id: "humanities", name: "4층 계단실", building: "인문관", floor: "4층",
    description: "학교 도면상 마지막 층이다. 위로 이어진 듯한 계단은 콘크리트 벽에서 끝난다.",
    imageSrc: "/scenes/humanities-stairwell.webp",
    postTitle: "인문관 계단에서 사람 목소리 들림",
    postBody: "몇 층인지는 모르겠는데 계속 한 칸 위에서 부르는 것처럼 들려. 센서등 켜질 때만 조용해짐.",
    hotspots: [
      { id: "floor-sign", label: "층수 표지", kind: "evidence", bounds: b(2, 11, 10, 18), variants: [
        v("4F 표지는 벽에 단단히 고정돼 있다. 아래에는 ‘본관 최상층’이라는 오래된 안내 스티커가 남아 있다.", "4F 표지 — 본관 최상층 안내"),
        v("4F 표지가 나사 한쪽만 남은 채 기울어 있다. 뒷면에도 다른 층 숫자는 없다.", "4F 표지 — 한쪽 나사, 다른 숫자 없음"),
      ] },
      { id: "landing", label: "위층 계단", kind: "evidence", bounds: b(20, 29, 28, 55), variants: [
        v("계단은 반 층 위의 막힌 벽에서 끝난다. 벽의 페인트와 먼지층은 주변과 이어져 있다.", "위층 계단 — 반 층 위에서 벽으로 끝남"),
        v("마지막 계단 앞에 합판이 덧대어져 있다. 틈 사이에는 계단이 아니라 단열재만 보인다.", "위층 계단 — 합판 뒤 단열재"),
      ] },
      { id: "hose", label: "소화전함", kind: "decoy", bounds: b(6, 32, 11, 42), variants: [
        v("소화전함 유리 안쪽에 젖은 손자국이 있지만 먼지가 그 위를 덮고 있다.", "소화전함 — 오래된 안쪽 손자국"),
        v("경보 버튼의 붉은 불은 켜져 있다. 사용 기록표는 지난달에서 끝난다.", "소화전함 — 경보등, 기록은 지난달"),
      ] },
      { id: "notice", label: "게시판", kind: "decoy", bounds: b(51, 29, 17, 22), variants: [
        v("동아리 모집 종이와 작년 대피 훈련 공지가 겹쳐 있다. 가장 최신 종이는 두 달 전 것이다.", "게시판 — 최신 문서도 두 달 전"),
        v("‘5층 세미나실’이라고 적힌 쪽지가 꽂혀 있지만 인쇄물이 아니라 누군가 쓴 낙서다.", "게시판 — 5층 세미나실 낙서"),
      ] },
      { id: "lights", label: "센서등", kind: "decoy", bounds: b(25, 1, 45, 16), variants: [
        v("센서등 두 개가 서로 다른 박자로 꺼진다. 움직이지 않아도 창가 쪽 등이 다시 켜진다.", "센서등 — 서로 다른 박자, 창가 재점등"),
        v("계단 위 등이 먼저 켜지고 입구 쪽 등이 뒤늦게 따라온다. 센서 방향은 모두 계단 아래다.", "센서등 — 위쪽부터 점등"),
      ] },
      { id: "umbrella", label: "검은 우산", kind: "flavor", bounds: b(70, 74, 18, 13), variants: [v("마른 검은 우산이다. 손잡이에 교양수업 이름표가 반쯤 붙어 있다.", "검은 우산 — 마름, 교양수업 이름표")] },
      { id: "window", label: "창문", kind: "flavor", bounds: b(69, 21, 20, 33), variants: [v("창밖에는 인문관 맞은편 건물 옥상이 보인다. 유리에 안쪽 손자국은 없다.", "창문 — 맞은편 옥상, 손자국 없음")] },
      { id: "extinguisher", label: "소화기", kind: "flavor", bounds: b(91, 62, 7, 19), variants: [v("압력 게이지는 정상 범위다. 바닥의 받침만 최근에 옮긴 자국이 있다.", "소화기 — 압력 정상, 받침 이동 흔적")] },
    ],
  },
  {
    id: "rooftop", name: "옥상 출입문", building: "학생회관", floor: "옥상",
    description: "빗물이 고인 옥상에서 환풍기 소리가 멎을 때마다 문고리가 한 번씩 내려간다.",
    imageSrc: "/scenes/rooftop-access.webp",
    postTitle: "03:45 구조 신호 본 사람",
    postBody: "학생회관 옥상에서 불이 돈다는 글 봤는데 아직 유효함? 지상에서는 아무것도 안 보임.",
    hotspots: [
      { id: "door", label: "옥상문", kind: "evidence", bounds: b(58, 13, 22, 64), variants: [
        v("문고리는 바깥에서 눌린 자국 없이 안쪽 방향으로만 젖어 있다. 문은 잠겨 있다.", "옥상문 — 안쪽만 젖음, 잠김"),
        v("문 아래 틈으로 실내의 마른 종이 조각이 밀려 나온다. 잠금쇠는 풀려 있지만 문은 열리지 않는다.", "옥상문 — 잠금 해제, 문은 열리지 않음"),
      ] },
      { id: "beacon", label: "경광등", kind: "evidence", bounds: b(46, 12, 7, 14), variants: [
        v("붉은 경광등은 6초마다 한 번 길게 밝아진다. 회전 모터 소리는 나지 않는다.", "경광등 — 6초마다 붉은빛, 회전 없음"),
        v("경광등 덮개는 붉지만 안쪽 전구는 꺼져 있다. 반사된 푸른빛은 맞은편 건물에서 온다.", "경광등 — 소등, 푸른빛은 반사"),
      ] },
      { id: "chain", label: "늘어진 체인", kind: "decoy", bounds: b(52, 27, 6, 44), variants: [
        v("체인은 벽 고리에 걸린 채 바닥에 닿지 않는다. 끝부분의 녹은 오래됐다.", "체인 — 벽 고리, 오래된 녹"),
        v("체인 한쪽에 새 긁힘이 있지만 문고리에는 맞는 흔적이 없다.", "체인 — 새 긁힘, 문고리 흔적 없음"),
      ] },
      { id: "puddle", label: "물웅덩이", kind: "decoy", bounds: b(1, 73, 52, 24), variants: [
        v("물웅덩이 표면은 바람 방향과 반대로 잔물결이 인다. 신발 자국은 보이지 않는다.", "물웅덩이 — 역방향 잔물결, 발자국 없음"),
        v("웅덩이에 비친 경광등은 실제 불보다 한 박자 늦게 꺼진다.", "물웅덩이 — 경광등 반사가 한 박자 늦음"),
      ] },
      { id: "cigarettes", label: "담배꽁초", kind: "decoy", bounds: b(61, 86, 23, 12), variants: [
        v("서로 다른 브랜드의 꽁초 네 개가 완전히 젖어 있다. 재는 이미 빗물에 씻겼다.", "담배꽁초 — 네 개, 모두 오래 젖음"),
        v("꽁초 끝에 립스틱 자국이 있지만 빗물 얼룩 아래에 있어 언제 생겼는지 알 수 없다.", "담배꽁초 — 립스틱 자국, 시점 불명"),
      ] },
      { id: "keypad", label: "출입 키패드", kind: "flavor", bounds: b(79, 34, 7, 16), variants: [v("숫자 버튼은 모두 눌린 흔적이 있다. 별표 버튼만 먼지가 그대로다.", "키패드 — 별표 버튼만 먼지")] },
      { id: "duct", label: "환풍 덕트", kind: "flavor", bounds: b(5, 44, 35, 30), variants: [v("팬은 멈춰 있다. 안쪽에서 규칙적인 기계음 대신 빗물이 떨어지는 소리가 난다.", "환풍 덕트 — 정지, 빗물 소리")] },
      { id: "cloth", label: "문 위 천 조각", kind: "flavor", bounds: b(73, 8, 7, 21), variants: [v("회색 체육복 소매 조각이다. 바람이 불어도 문틀에 붙은 채 움직이지 않는다.", "천 조각 — 회색 체육복, 움직이지 않음")] },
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
type PostCopy = Pick<CandidateMessage, "board" | "subject" | "message">;

function humanPost(roundIndex: number, location: LocationState): PostCopy {
  const posts: PostCopy[] = [
    { board: "자유게시판", subject: "학생회관 안에 사람 있으면 답 좀", message: "3층 비상계단 쪽은 못 내려감. 자판기 소리 나는 데서 기다리는 중인데 나 혼자 있는 거 아니지?" },
    { board: "분실물게시판", subject: "지하 출입구에 학생증 떨어져 있음", message: "주인 있으면 댓글 남겨. 도서관 안쪽은 불 다 꺼졌고 난 게이트 옆에 숨어 있음. 직접 오지는 마셈." },
    { board: "자유게시판", subject: "인문관에 남아 있는 사람", message: "4층 소화전 옆에 있음. 센서등 켜질 때마다 위에서 발 끄는 소리 나니까 이름 부르지 말고 댓글만 달아줘." },
    { board: "자유게시판", subject: "옥상문 근처임", message: "경광등 말고 덕트 뒤에 숨어 있음. 체인 소리가 한 번 났는데 사람 있으면 문 열지 말고 게시판에 점 하나만 찍어줘." },
  ];
  return { ...posts[roundIndex], subject: posts[roundIndex].subject.replace("학생회관", location.building) };
}
function entityPost(roundIndex: number, entityOrder: number): PostCopy {
  const posts: readonly [PostCopy, PostCopy][] = [
    [
      { board: "장터게시판", subject: "자판기 안쪽 자리 양도", message: "안쪽이 생각보다 넓어요. 한 명 더 들어올 수 있어요. 버튼을 누르면 입구가 열립니다." },
      { board: "장터게시판", subject: "사이다 5천원 직거래", message: "학생회관 3층에서만 거래해요 지금 오실 분? 네고 안 받고 문 앞까지 가져오세요." },
    ],
    [
      { board: "공지사항", subject: "[2024.09.02] 중앙도서관 야간 운영 안내", message: "개강 기간 열람실을 오전 5시까지 정상 운영합니다. 출입 오류는 안내데스크로 문의 바랍니다." },
      { board: "자유게시판", subject: "반납함 소리 원래 이럼?", message: "책을 삼킬 때마다 이름을 하나씩 읽어 줌. 방금은 내 이름이었고 다음은 네 이름이던데." },
    ],
    [
      { board: "자유게시판", subject: "인문관 5층에서 내려가는 중", message: "계단 멀쩡함. 5층 세미나실에 세 명 더 있으니까 4층이면 그냥 올라와도 됨." },
      { board: "홍보게시판", subject: "영화 동아리 2학기 신입 모집", message: "오늘 자정까지 지원받습니다. 4층 게시판 QR로 신청해 주세요. 첫 모임은 9월 6일입니다." },
    ],
    [
      { board: "공지사항", subject: "[2025.10.18] 학생회관 옥상 야간 개방 안내", message: "오늘 18시부터 별빛제 관람을 위해 옥상을 개방합니다. 학생증 확인 후 출입해 주세요." },
      { board: "자유게시판", subject: "옥상 문 앞 도착", message: "여기 맞음. 비를 하나도 안 맞았는데 발바닥에서 젖은 하늘 냄새가 남. 안에 있으면 세 번 두드려." },
    ],
  ];
  return posts[roundIndex][entityOrder];
}

export function createSession(seed: number): GameSession {
  const normalizedSeed = seed >>> 0;
  const random = mulberry32(normalizedSeed);
  const locations = locationTemplates.map((template): LocationState => ({
    id: template.id, name: template.name, building: template.building, floor: template.floor,
    description: template.description, imageSrc: template.imageSrc,
    hotspots: template.hotspots.map((hotspot) => {
      const variant = hotspot.variants[randomIndex(random, hotspot.variants.length)];
      return { id: hotspot.id, label: hotspot.label, kind: hotspot.kind, bounds: hotspot.bounds, ...variant };
    }),
  }));
  const rounds = locationTemplates.map((template, roundIndex): GameRound => {
    const location = locations[roundIndex];
    const humanIndex = randomIndex(random, 3);
    let entityOrder = 0;
    const candidates = accountPools[roundIndex].map((accountId, candidateIndex): CandidateMessage => {
      const role: AccountRole = candidateIndex === humanIndex ? "human" : "entity";
      const copy = role === "human" ? humanPost(roundIndex, location) : entityPost(roundIndex, entityOrder++);
      return { accountId, sentAt: sentTimes[roundIndex][candidateIndex], ...copy,
        likes: role === "entity" ? 1 + randomIndex(random, 14) : randomIndex(random, 5),
        comments: role === "entity" ? randomIndex(random, 8) : 1 + randomIndex(random, 4), role };
    });
    return { id: roundIndex + 1, clock: clocks[roundIndex], online: 7 + randomIndex(random, 8),
      board: "긴급게시판", title: template.postTitle, author: "익명", postedAt: postedTimes[roundIndex],
      body: template.postBody, notice: `${template.building} ${template.floor}로 이동해 글의 시간과 장소가 가능한지 확인하세요.`,
      locationId: template.id, candidates };
  });
  return { seed: normalizedSeed, locations, rounds };
}

export interface GameFeedback { tone: FeedbackTone; text: string; }
export interface HistoryEntry { round: number; text: string; tone: FeedbackTone; }
export interface GameState extends GameSession {
  phase: "intro" | "playing" | "ended";
  roundIndex: number;
  contamination: number;
  isolation: number;
  trust: number;
  humanContacts: number;
  blocked: AccountId[];
  explored: LocationId[];
  inspectedHotspots: string[];
  contactMade: boolean;
  feedback: GameFeedback | null;
  history: HistoryEntry[];
  ending: EndingKind | null;
}
function stateFromSession(session: GameSession, phase: GameState["phase"]): GameState {
  return { ...session, phase, roundIndex: 0, contamination: 0, isolation: 1, trust: 0,
    humanContacts: 0, blocked: [], explored: [], inspectedHotspots: [], contactMade: false,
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
function findCandidate(state: GameState, accountId: AccountId) { return currentRound(state).candidates.find((candidate) => candidate.accountId === accountId); }
function addHistory(state: GameState, text: string, tone: FeedbackTone): HistoryEntry[] { return [...state.history, { round: currentRound(state).id, text, tone }]; }
function markHumanContact(state: GameState): GameState {
  if (state.contactMade) return state;
  return { ...state, contactMade: true, trust: Math.min(4, state.trust + 1), isolation: Math.max(0, state.isolation - 1), humanContacts: state.humanContacts + 1 };
}
function endGame(state: GameState, ending: EndingKind, feedback: GameFeedback): GameState { return { ...state, phase: "ended", ending, feedback }; }

export function exploreLocation(state: GameState, locationId: LocationId): GameState {
  if (state.phase !== "playing") return state;
  const location = state.locations.find((item) => item.id === locationId);
  if (!location || state.explored.includes(locationId)) return state;
  return { ...state, explored: [...state.explored, locationId], feedback: { tone: "neutral", text: `${location.building} ${location.floor}에 도착했다. 화면 속 사물을 눌러 조사하세요.` } };
}
export function hotspotKey(locationId: LocationId, hotspotId: string) { return `${locationId}:${hotspotId}`; }
export function inspectHotspot(state: GameState, locationId: LocationId, hotspotId: string): GameState {
  if (state.phase !== "playing") return state;
  const location = state.locations.find((item) => item.id === locationId);
  const hotspot = location?.hotspots.find((item) => item.id === hotspotId);
  if (!location || !hotspot) return state;
  const key = hotspotKey(locationId, hotspotId);
  if (state.inspectedHotspots.includes(key)) return state;
  return { ...state, explored: state.explored.includes(locationId) ? state.explored : [...state.explored, locationId],
    inspectedHotspots: [...state.inspectedHotspots, key],
    feedback: { tone: "neutral", text: `${hotspot.label}을 조사했다. 메모할 가치가 있는지는 직접 판단해야 한다.` } };
}

export function resolveAction(state: GameState, accountId: AccountId, action: ActionKind): GameState {
  if (state.phase !== "playing") return state;
  const candidate = findCandidate(state, accountId);
  if (!candidate) return state;
  const account = accounts[accountId];
  let next = { ...state };
  let feedback: GameFeedback;
  if (action === "connect") {
    if (candidate.role === "entity") {
      const text = `${account.alias}과 연결한 순간 네 계정이 ‘오프라인’으로 바뀌었다.`;
      next = { ...next, contamination: MAX_CONTAMINATION, history: addHistory(next, text, "danger") };
      return endGame(next, "contaminated", { tone: "danger", text });
    }
    next = markHumanContact(next);
    feedback = { tone: "safe", text: `${account.alias}과 연결했다. 짧은 숨소리 뒤 사람이 대답했다.` };
  } else {
    next = { ...next, blocked: [...next.blocked, accountId] };
    if (candidate.role === "entity") feedback = { tone: "safe", text: `${account.alias}을 차단했다. 같은 문장을 쓰던 글 하나가 함께 사라졌다.` };
    else {
      next = { ...next, trust: Math.max(0, next.trust - 1), isolation: next.isolation + 1 };
      feedback = { tone: "warning", text: `${account.alias}을 차단했다. 잠시 뒤 현장 쪽 불빛이 한 번 꺼졌다.` };
    }
  }
  if (!next.contactMade) next = { ...next, isolation: next.isolation + 1 };
  next = { ...next, feedback, history: addHistory(next, feedback.text, feedback.tone) };
  if (next.isolation >= MAX_ISOLATION) return endGame(next, "isolated", { tone: "warning", text: "마지막 접속 표시가 사라졌다. 게시판에는 네 글만 남았다." });
  const isLastRound = next.roundIndex === next.rounds.length - 1;
  if (isLastRound) return next.humanContacts >= REQUIRED_HUMAN_CONTACTS
    ? endGame(next, "survived", { tone: "safe", text: "03:45. 네 메모와 같은 장소에서 사람 목소리가 들렸다." })
    : endGame(next, "isolated", { tone: "warning", text: "문은 열렸지만 네 기록을 확인해 줄 사람은 없었다." });
  return { ...next, roundIndex: next.roundIndex + 1, contactMade: false };
}

export const endingCopy: Record<EndingKind, { eyebrow: string; title: string; body: string }> = {
  survived: { eyebrow: "ENDING 01 · 현장 일치", title: "사람이 네 기록을 먼저 읽었다.", body: "쓸모없는 흔적 사이에서 필요한 것만 남겼다. 해가 뜬 뒤 온라인 인원은 3명으로 고정됐다." },
  contaminated: { eyebrow: "ENDING 02 · 계정 양도", title: "네가 누르기 전에 계정이 연결됐다.", body: "게시판에는 네 말투로 작성된 평범한 글이 계속 올라온다. 날짜만 항상 하루 전이다." },
  isolated: { eyebrow: "ENDING 03 · 접속자 없음", title: "기록은 남았지만 읽을 사람이 없다.", body: "빈 게시판에서 네 메모는 항상 조회수 1을 기록한다. 새로고침할 때마다 작성자가 네 이름에 가까워진다." },
};
