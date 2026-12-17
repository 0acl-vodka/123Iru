/* ==========================================================================
 * [image_loader.js] 공식 출시순(#01 ~ #92) 실험체 ID 데이터 & GitHub 이미지 로더
 * ========================================================================== */
export const CHARACTERS = [
  { id: 1, characterId: 1, code: "01", name: "재키", en: "Jackie", aliases: ["Jackie"], accent: ["#dc2626", "#7f1d1d"] },
  { id: 2, characterId: 2, code: "02", name: "아야", en: "Aya", aliases: ["Aya"], accent: ["#2563eb", "#1e3a8a"] },
  { id: 3, characterId: 7, code: "03", name: "현우", en: "Hyunwoo", aliases: ["Hyunwoo"], accent: ["#b91c1c", "#450a0a"] },
  { id: 4, characterId: 4, code: "04", name: "매그너스", en: "Magnus", aliases: ["Magnus"], accent: ["#ea580c", "#7c2d12"] },
  { id: 5, characterId: 3, code: "05", name: "피오라", en: "Fiora", aliases: ["Fiora"], accent: ["#4f46e5", "#312e81"] },
  { id: 6, characterId: 6, code: "06", name: "나딘", en: "Nadine", aliases: ["Nadine"], accent: ["#16a34a", "#14532d"] },
  { id: 7, characterId: 5, code: "07", name: "자히르", en: "Zahir", aliases: ["Zahir"], accent: ["#d97706", "#78350f"] },
  { id: 8, characterId: 8, code: "08", name: "하트", en: "Hart", aliases: ["Hart"], accent: ["#db2777", "#831843"] },
  { id: 9, characterId: 9, code: "09", name: "아이솔", en: "Isol", aliases: ["Isol"], accent: ["#059669", "#064e3b"] },
  { id: 10, characterId: 10, code: "10", name: "리 다이린", en: "Li Dailin", aliases: ["리다이린", "LiDailin", "Li Dailin", "Dailin"], accent: ["#0284c7", "#0c4a6e"] },
  { id: 11, characterId: 11, code: "11", name: "유키", en: "Yuki", aliases: ["Yuki"], accent: ["#3b82f6", "#1d4ed8"] },
  { id: 12, characterId: 12, code: "12", name: "혜진", en: "Hyejin", aliases: ["Hyejin"], accent: ["#9333ea", "#581c87"] },
  { id: 13, characterId: 13, code: "13", name: "쇼우", en: "Xiukai", aliases: ["Xiukai"], accent: ["#f59e0b", "#92400e"] },
  { id: 14, characterId: 15, code: "14", name: "시셀라", en: "Sissela", aliases: ["Sissela"], accent: ["#e11d48", "#881337"] },
  { id: 15, characterId: 14, code: "15", name: "키아라", en: "Chiara", aliases: ["Chiara"], accent: ["#7c3aed", "#2e1065"] },
  { id: 16, characterId: 17, code: "16", name: "아드리아나", en: "Adriana", aliases: ["Adriana"], accent: ["#f97316", "#9a3412"] },
  { id: 17, characterId: 18, code: "17", name: "쇼이치", en: "Shoichi", aliases: ["Shoichi"], accent: ["#475569", "#0f172a"] },
  { id: 18, characterId: 16, code: "18", name: "실비아", en: "Silvia", aliases: ["Silvia"], accent: ["#06b6d4", "#155e75"] },
  { id: 19, characterId: 19, code: "19", name: "엠마", en: "Emma", aliases: ["Emma"], accent: ["#ec4899", "#831843"] },
  { id: 20, characterId: 20, code: "20", name: "레녹스", en: "Lenox", aliases: ["Lenox"], accent: ["#0891b2", "#164e63"] },
  { id: 21, characterId: 21, code: "21", name: "로지", en: "Rozzi", aliases: ["Rozzi"], accent: ["#e11d48", "#4c0519"] },
  { id: 22, characterId: 22, code: "22", name: "루크", en: "Luke", aliases: ["Luke"], accent: ["#64748b", "#1e293b"] },
  { id: 23, characterId: 23, code: "23", name: "캐시", en: "Cathy", aliases: ["Cathy"], accent: ["#dc2626", "#7f1d1d"] },
  { id: 24, characterId: 24, code: "24", name: "아델라", en: "Adela", aliases: ["Adela"], accent: ["#8b5cf6", "#4c1d95"] },
  { id: 25, characterId: 25, code: "25", name: "버니스", en: "Bernice", aliases: ["Bernice"], accent: ["#15803d", "#14532d"] },
  { id: 26, characterId: 26, code: "26", name: "바바라", en: "Barbara", aliases: ["Barbara"], accent: ["#eab308", "#713f12"] },
  { id: 27, characterId: 27, code: "27", name: "알렉스", en: "Alex", aliases: ["Alex"], accent: ["#334155", "#0f172a"] },
  { id: 28, characterId: 28, code: "28", name: "수아", en: "Sua", aliases: ["Sua"], accent: ["#2563eb", "#172554"] },
  { id: 29, characterId: 29, code: "29", name: "레온", en: "Leon", aliases: ["Leon"], accent: ["#0ea5e9", "#0369a1"] },
  { id: 30, characterId: 30, code: "30", name: "일레븐", en: "Eleven", aliases: ["Eleven"], accent: ["#f43f5e", "#9f1239"] },
  { id: 31, characterId: 31, code: "31", name: "리오", en: "Rio", aliases: ["Rio"], accent: ["#ef4444", "#7f1d1d"] },
  { id: 32, characterId: 32, code: "32", name: "윌리엄", en: "William", aliases: ["William"], accent: ["#d97706", "#78350f"] },
  { id: 33, characterId: 33, code: "33", name: "니키", en: "Nicky", aliases: ["Nicky"], accent: ["#f97316", "#7c2d12"] },
  { id: 34, characterId: 34, code: "34", name: "나타폰", en: "Nathapon", aliases: ["Nathapon"], accent: ["#14b8a6", "#115e59"] },
  { id: 35, characterId: 35, code: "35", name: "얀", en: "Jan", aliases: ["Jan"], accent: ["#dc2626", "#450a0a"] },
  { id: 36, characterId: 36, code: "36", name: "이바", en: "Eva", aliases: ["Eva"], accent: ["#a855f7", "#581c87"] },
  { id: 37, characterId: 37, code: "37", name: "다니엘", en: "Daniel", aliases: ["Daniel"], accent: ["#6366f1", "#1e1b4b"] },
  { id: 38, characterId: 38, code: "38", name: "제니", en: "Jenny", aliases: ["Jenny"], accent: ["#be123c", "#4c0519"] },
  { id: 39, characterId: 39, code: "39", name: "카밀로", en: "Camilo", aliases: ["Camilo"], accent: ["#e11d48", "#881337"] },
  { id: 40, characterId: 40, code: "40", name: "클로에", en: "Chloe", aliases: ["Chloe"], accent: ["#ec4899", "#701a75"] },
  { id: 41, characterId: 41, code: "41", name: "요한", en: "Johann", aliases: ["Johann"], accent: ["#facc15", "#854d0e"] },
  { id: 42, characterId: 42, code: "42", name: "비앙카", en: "Bianca", aliases: ["Bianca"], accent: ["#9f1239", "#4c0519"] },
  { id: 43, characterId: 43, code: "43", name: "셀린", en: "Celine", aliases: ["Celine"], accent: ["#06b6d4", "#164e63"] },
  { id: 44, characterId: 44, code: "44", name: "에키온", en: "Echion", aliases: ["Echion"], accent: ["#4f46e5", "#1e1b4b"] },
  { id: 45, characterId: 45, code: "45", name: "마이", en: "Mai", aliases: ["Mai"], accent: ["#c026d3", "#701a75"] },
  { id: 46, characterId: 46, code: "46", name: "에이든", en: "Aiden", aliases: ["Aiden"], accent: ["#eab308", "#1e293b"] },
  { id: 47, characterId: 47, code: "47", name: "라우라", en: "Laura", aliases: ["Laura"], accent: ["#9333ea", "#3b0764"] },
  { id: 48, characterId: 48, code: "48", name: "띠아", en: "Tia", aliases: ["Tia"], accent: ["#38bdf8", "#ec4899"] },
  { id: 49, characterId: 49, code: "49", name: "펠릭스", en: "Felix", aliases: ["Felix"], accent: ["#2563eb", "#1e3a8a"] },
  { id: 50, characterId: 50, code: "50", name: "엘레나", en: "Elena", aliases: ["Elena"], accent: ["#0ea5e9", "#0c4a6e"] },
  { id: 51, characterId: 51, code: "51", name: "프리야", en: "Priya", aliases: ["Priya"], accent: ["#10b981", "#065f46"] },
  { id: 52, characterId: 52, code: "52", name: "아디나", en: "Adina", aliases: ["Adina"], accent: ["#8b5cf6", "#3b0764"] },
  { id: 53, characterId: 53, code: "53", name: "마커스", en: "Markus", aliases: ["Markus"], accent: ["#b45309", "#451a03"] },
  { id: 54, characterId: 54, code: "54", name: "칼라", en: "Karla", aliases: ["Karla"], accent: ["#0284c7", "#0f172a"] },
  { id: 55, characterId: 55, code: "55", name: "에스텔", en: "Estelle", aliases: ["Estelle"], accent: ["#ef4444", "#991b1b"] },
  { id: 56, characterId: 56, code: "56", name: "피올로", en: "Piolo", aliases: ["Piolo"], accent: ["#f59e0b", "#78350f"] },
  { id: 57, characterId: 57, code: "57", name: "마르티나", en: "Martina", aliases: ["Martina"], accent: ["#f43f5e", "#881337"] },
  { id: 58, characterId: 58, code: "58", name: "헤이즈", en: "Haze", aliases: ["Haze"], accent: ["#be185d", "#500724"] },
  { id: 59, characterId: 59, code: "59", name: "아이작", en: "Isaac", aliases: ["Isaac"], accent: ["#475569", "#1e293b"] },
  { id: 60, characterId: 60, code: "60", name: "타지아", en: "Tazia", aliases: ["Tazia"], accent: ["#38bdf8", "#0369a1"] },
  { id: 61, characterId: 61, code: "61", name: "이렘", en: "Irem", aliases: ["Irem"], accent: ["#fb923c", "#9a3412"] },
  { id: 62, characterId: 62, code: "62", name: "테오도르", en: "Theodore", aliases: ["Theodore"], accent: ["#0d9488", "#134e4a"] },
  { id: 63, characterId: 63, code: "63", name: "이안", en: "Ly Anh", aliases: ["LyAnh", "Ly Anh"], accent: ["#991b1b", "#18181b"] },
  { id: 64, characterId: 64, code: "64", name: "바냐", en: "Vanya", aliases: ["Vanya"], accent: ["#2dd4bf", "#115e59"] },
  { id: 65, characterId: 65, code: "65", name: "데비&마를렌", en: "Debi & Marlene", aliases: ["데비 & 마를렌", "DebiMarlene", "Debi & Marlene", "Debi", "Marlene"], accent: ["#3b82f6", "#ec4899"] },
  { id: 66, characterId: 66, code: "66", name: "아르다", en: "Arda", aliases: ["Arda"], accent: ["#d97706", "#451a03"] },
  { id: 67, characterId: 67, code: "67", name: "아비게일", en: "Abigail", aliases: ["Abigail"], accent: ["#7e22ce", "#3b0764"] },
  { id: 68, characterId: 68, code: "68", name: "알론소", en: "Alonso", aliases: ["Alonso"], accent: ["#4f46e5", "#1e1b4b"] },
  { id: 69, characterId: 69, code: "69", name: "레니", en: "Leni", aliases: ["Leni"], accent: ["#f472b6", "#9d174d"] },
  { id: 70, characterId: 70, code: "70", name: "츠바메", en: "Tsubame", aliases: ["Tsubame"], accent: ["#1e293b", "#dc2626"] },
  { id: 71, characterId: 71, code: "71", name: "케네스", en: "Kenneth", aliases: ["Kenneth"], accent: ["#ea580c", "#431407"] },
  { id: 72, characterId: 72, code: "72", name: "카티야", en: "Katja", aliases: ["Katja"], accent: ["#64748b", "#0f172a"] },
  { id: 73, characterId: 73, code: "73", name: "샬럿", en: "Charlotte", aliases: ["Charlotte"], accent: ["#fde047", "#a16207"] },
  { id: 74, characterId: 74, code: "74", name: "다르코", en: "Darko", aliases: ["Darko"], accent: ["#713f12", "#1c1917"] },
  { id: 75, characterId: 75, code: "75", name: "르노어", en: "Lenore", aliases: ["Lenore"], accent: ["#6d28d9", "#1e1b4b"] },
  { id: 76, characterId: 76, code: "76", name: "가넷", en: "Garnet", aliases: ["Garnet"], accent: ["#be123c", "#4c0519"] },
  { id: 77, characterId: 77, code: "77", name: "유민", en: "Yumin", aliases: ["YuMin", "Yu Min", "Yumin"], accent: ["#0284c7", "#0c4a6e"] },
  { id: 78, characterId: 78, code: "78", name: "히스이", en: "Hisui", aliases: ["Hisui"], accent: ["#10b981", "#064e3b"] },
  { id: 79, characterId: 79, code: "79", name: "유스티나", en: "Justyna", aliases: ["Justyna"], accent: ["#e11d48", "#1e1b4b"] },
  { id: 80, characterId: 80, code: "80", name: "이슈트반", en: "Istvan", aliases: ["Istvan"], accent: ["#0891b2", "#0f172a"] },
  { id: 81, characterId: 81, code: "81", name: "니아", en: "NiaH", aliases: ["NiaH", "Nia"], accent: ["#c084fc", "#4c1d95"] },
  { id: 82, characterId: 82, code: "82", name: "슈린", en: "Xuelin", aliases: ["Xuelin", "Shurin"], accent: ["#f59e0b", "#78350f"] },
  { id: 83, characterId: 83, code: "83", name: "헨리", en: "Henry", aliases: ["Henry"], accent: ["#6366f1", "#1e1b4b"] },
  { id: 84, characterId: 84, code: "84", name: "블레어", en: "Blair", aliases: ["Blair"], accent: ["#e11d48", "#4c0519"] },
  { id: 85, characterId: 85, code: "85", name: "미르카", en: "Mirka", aliases: ["Mirka"], accent: ["#14b8a6", "#115e59"] },
  { id: 86, characterId: 86, code: "86", name: "펜리르", en: "Fenrir", aliases: ["Fenrir"], accent: ["#475569", "#0f172a"] },
  { id: 87, characterId: 87, code: "87", name: "코렐라인", en: "Coraline", aliases: ["Coraline"], accent: ["#0ea5e9", "#0c4a6e"] },
  { id: 88, characterId: 88, code: "88", name: "비형", en: "Bihyung", aliases: ["Bihyung", "Bihyeong"], accent: ["#dc2626", "#450a0a"] },
  { id: 89, characterId: 89, code: "89", name: "크레이버", en: "Craver", aliases: ["Craver"], accent: ["#d97706", "#451a03"] },
  { id: 90, characterId: 90, code: "90", name: "루치아", en: "Lucia", aliases: ["Lucia"], accent: ["#f43f5e", "#881337"] },
  { id: 91, characterId: 91, code: "91", name: "세레스", en: "Seres", aliases: ["Seres", "Ceres"], accent: ["#10b981", "#064e3b"] },
  { id: 92, characterId: 92, code: "92", name: "메이사", en: "Meissa", aliases: ["Meissa"], accent: ["#8b5cf6", "#3b0764"] }
];

const GITHUB_REPO = "LuoRenMu/EternalReturnResource";
const GITHUB_TREE_CACHE_KEY = "er_github_tree_cache_v5";

let githubBranch = "master";
const githubImageMap = {}; // { [releaseId]: [url1, url2, ...] }

function getDefaultSkinId(characterId) {
  return 1000000 + Number(characterId) * 1000;
}

export function buildDirectRawFallbacks(branch = "master") {
  const imageTypes = ["half", "mini", "round", "full"];
  CHARACTERS.forEach(char => {
    const cid = char.characterId;
    const skinId = getDefaultSkinId(cid);
    const base = `https://raw.githubusercontent.com/${GITHUB_REPO}/${branch}/resources/images/character/${cid}`;
    githubImageMap[char.id] = imageTypes.map(type => `${base}/${type}/${skinId}.png`);
  });
}

function mapGitHubPathsToCharacters(treePaths, branch = "master") {
  const typeRank = { half: 1, mini: 2, round: 3, full: 4 };
  const imageTypes = ["half", "mini", "round", "full"];

  // /character/ 경로만 1회 선필터링 & 소문자 캐시
  const charEntries = treePaths
    .map(p => {
      const clean = p.replace(/^\/+/, "");
      return { clean, lower: "/" + clean.toLowerCase() };
    })
    .filter(item => item.lower.includes("/character/"));

  let matchedTotal = 0;

  CHARACTERS.forEach(char => {
    const cid = char.characterId;
    const defaultSkin = String(getDefaultSkinId(cid));
    const dirToken = `/character/${cid}/`;

    const matchedItems = charEntries.filter(item => item.lower.includes(dirToken));
    if (matchedItems.length > 0) matchedTotal++;

    const matched = matchedItems
      .sort((a, b) => {
        const aDefault = a.clean.includes(defaultSkin) ? 0 : 1;
        const bDefault = b.clean.includes(defaultSkin) ? 0 : 1;
        if (aDefault !== bDefault) return aDefault - bDefault;

        const aType = Object.keys(typeRank).find(t => a.lower.includes(`/${t}/`)) || "z";
        const bType = Object.keys(typeRank).find(t => b.lower.includes(`/${t}/`)) || "z";
        return (typeRank[aType] || 9) - (typeRank[bType] || 9);
      })
      .map(item => `https://raw.githubusercontent.com/${GITHUB_REPO}/${branch}/${item.clean}`);

    const base = `https://raw.githubusercontent.com/${GITHUB_REPO}/${branch}/resources/images/character/${cid}`;
    const directDefaults = imageTypes.map(type => `${base}/${type}/${defaultSkin}.png`);

    githubImageMap[char.id] = Array.from(new Set([...matched, ...directDefaults]));
  });

  return matchedTotal;
}

export function buildMonogramDataURI(char) {
  const c1 = (char.accent && char.accent[0]) || "#0ea5e9";
  const c2 = (char.accent && char.accent[1]) || "#1e293b";
  const label = char.name.length > 4 ? char.name.slice(0, 4) : char.name;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 170">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="160" height="170" fill="url(#g)"/>
    <circle cx="80" cy="68" r="34" fill="rgba(255,255,255,0.12)"/>
    <text x="80" y="76" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="800">${label}</text>
    <text x="80" y="124" text-anchor="middle" fill="rgba(255,255,255,0.75)" font-family="monospace" font-size="13" font-weight="700">#${char.code}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getPrimaryImageSrc(char) {
  const candidates = githubImageMap[char.id] || [];
  return candidates[0] || buildMonogramDataURI(char);
}

export function handleCharacterImgError(imgEl, charId) {
  const candidates = githubImageMap[charId] || [];
  const nextIdx = Number(imgEl.dataset.idx || 0) + 1;
  if (nextIdx < candidates.length) {
    imgEl.dataset.idx = String(nextIdx);
    imgEl.src = candidates[nextIdx];
    return;
  }
  imgEl.onerror = null;
  const char = CHARACTERS.find(c => c.id === charId);
  if (char) {
    imgEl.src = buildMonogramDataURI(char);
  }
}

export function getGitHubBranch() {
  return githubBranch;
}

export async function initGitHubImages(onComplete) {
  const statusDot = document.getElementById("gh-status-dot");
  const statusText = document.getElementById("gh-status-text");
  const beforeKey = CHARACTERS.map(c => githubImageMap[c.id]?.[0] || "").join("|");

  try {
    let treeData = null;
    let branchUsed = "master";

    // 1. 로컬 스토리지 캐시 확인 (24시간 유효)
    const cachedRaw = localStorage.getItem(GITHUB_TREE_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && Array.isArray(cached.paths) && Date.now() - cached.timestamp < 86400000) {
        treeData = cached.paths;
        branchUsed = cached.branch || "master";
      }
    }

    // 2. 캐시 미스 시 GitHub Trees API 호출 (master -> main 폴백)
    if (!treeData) {
      for (const branch of ["master", "main"]) {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/git/trees/${branch}?recursive=1`);
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.tree)) {
            treeData = json.tree
              .filter(item => item.type === "blob" && /\.(png|jpg|jpeg|webp)$/i.test(item.path))
              .map(item => item.path);
            branchUsed = branch;
            localStorage.setItem(GITHUB_TREE_CACHE_KEY, JSON.stringify({
              branch: branchUsed,
              paths: treeData,
              timestamp: Date.now()
            }));
            break;
          }
        }
      }
    }

    githubBranch = branchUsed;

    if (treeData && treeData.length > 0) {
      const matchedTotal = mapGitHubPathsToCharacters(treeData, branchUsed);
      if (statusDot) statusDot.className = "w-1.5 h-1.5 rounded-full bg-emerald-400";
      if (statusText) {
        statusText.textContent = `GitHub 이미지 연결됨 (${matchedTotal}/${CHARACTERS.length})`;
        statusText.className = "truncate text-emerald-400 font-medium";
      }
    } else {
      buildDirectRawFallbacks("master");
      if (statusDot) statusDot.className = "w-1.5 h-1.5 rounded-full bg-cyan-400";
      if (statusText) statusText.textContent = "GitHub Raw 직접 경로 사용";
    }
  } catch (err) {
    console.warn("GitHub API 조회 중 예외 발생, 직접 Raw 경로로 폴백합니다:", err);
    buildDirectRawFallbacks("master");
    if (statusDot) statusDot.className = "w-1.5 h-1.5 rounded-full bg-cyan-400";
    if (statusText) statusText.textContent = "GitHub Raw 경로 활성";
  }

  // 대표 이미지 경로가 실제로 달라진 경우에만 재렌더링 (로딩 중 깜빡임·재요청 방지)
  const afterKey = CHARACTERS.map(c => githubImageMap[c.id]?.[0] || "").join("|");
  if (beforeKey !== afterKey && typeof onComplete === "function") {
    onComplete();
  }
}

// ES 모듈 환경에서도 인라인 onerror 핸들러가 동작하도록 전역 바인딩
window.handleCharacterImgError = handleCharacterImgError;