/* ==========================================================================
 * [script.js] Firestore REST API + 로컬 DB 계층, 상태 관리, 렌더링 & 이벤트
 * (WebChannel Listen/channel 차단 회피 · SDK CDN 로딩 제거)
 * ========================================================================== */
import {
  CHARACTERS,
  buildDirectRawFallbacks,
  getPrimaryImageSrc,
  initGitHubImages
} from "./image_loader.js";
import { initDataPasteModal } from "./data_paste.js";

/* ==========================================================================
 * 1. Firebase 설정 (본인 프로젝트 값으로 교체)
 * ========================================================================== */
const firebaseConfig = {
  apiKey: "AIzaSyDwfuIY6DpGoVPRbRD1E5zkcdPz26TSMNA",
  authDomain: "iru-6ba7f.firebaseapp.com",
  projectId: "iru-6ba7f",
  storageBucket: "iru-6ba7f.firebasestorage.app",
  messagingSenderId: "240593414113",
  appId: "1:240593414113:web:9fd0c157a91d59449b54a0",
  measurementId: "G-X6XMVWQ20H"
};

const isFirestoreEnabled = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.startsWith("여기에_") &&
  !firebaseConfig.projectId.startsWith("여기에_")
);

const COLLECTION_NAME = "player_records";
const PLAYED_LIST_FILE = "./played_list.json";
const FIRESTORE_TIMEOUT_MS = 8000;

/* ==========================================================================
 * 2. DB 계층 (로컬 즉시 조회 + Firestore REST API 백그라운드 동기화)
 * ========================================================================== */
function normalizeKey(nickname) {
  return (nickname || "default").trim().toLowerCase();
}

const RankDB = (() => {
  const DB_NAME = "EternalReturnRankDB";
  const DB_VERSION = 1;
  const STORE_NAME = "player_records";
  const LS_PREFIX = "er_rank_db_v5_";
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "key" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  // Firestore 문서 ID에는 '/' 문자를 사용할 수 없으므로 치환
  function normalizeDocId(nickname) {
    return normalizeKey(nickname).replace(/\//g, "_");
  }

  function getFirestoreDocUrl(nickname) {
    const projectId = encodeURIComponent(firebaseConfig.projectId);
    const collection = encodeURIComponent(COLLECTION_NAME);
    const docId = encodeURIComponent(normalizeDocId(nickname));
    const apiKey = encodeURIComponent(firebaseConfig.apiKey);
    return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${docId}?key=${apiKey}`;
  }

  function sanitizeUsedIds(rawIds) {
    if (!Array.isArray(rawIds)) return [];
    const validSet = new Set();
    rawIds.forEach(v => {
      const id = Number(v);
      if (Number.isInteger(id) && CHARACTERS.some(c => c.id === id)) {
        validSet.add(id);
      }
    });
    return Array.from(validSet).sort((a, b) => a - b);
  }

  function toFirestorePayload(record) {
    const idValues = (Array.isArray(record.usedIds) ? record.usedIds : []).map(id => ({
      integerValue: String(id)
    }));
    return {
      fields: {
        key: { stringValue: String(record.key) },
        nickname: { stringValue: String(record.nickname) },
        usedIds: {
          arrayValue: idValues.length > 0 ? { values: idValues } : {}
        },
        lastUpdated: record.lastUpdated
          ? { stringValue: String(record.lastUpdated) }
          : { nullValue: null }
      }
    };
  }

  function fromFirestoreDoc(docJson, fallbackNickname) {
    const f = (docJson && docJson.fields) || {};
    const rawValues =
      f.usedIds && f.usedIds.arrayValue && Array.isArray(f.usedIds.arrayValue.values)
        ? f.usedIds.arrayValue.values
        : [];
    const rawIds = rawValues.map(v => Number(v.integerValue ?? v.doubleValue ?? v.stringValue));
    const trimmed = fallbackNickname.trim();
    return {
      key: (f.key && f.key.stringValue) || normalizeKey(trimmed),
      nickname: (f.nickname && f.nickname.stringValue) || trimmed,
      usedIds: sanitizeUsedIds(rawIds),
      lastUpdated: (f.lastUpdated && f.lastUpdated.stringValue) || null
    };
  }

  async function fetchWithTimeout(url, options = {}, ms = FIRESTORE_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(url, {
        ...options,
        credentials: "omit",
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async function parseFirestoreError(res) {
    try {
      const json = await res.json();
      const err = json && json.error;
      return {
        code: (err && err.code) || res.status,
        status: (err && err.status) || "",
        message: (err && err.message) || res.statusText || `HTTP ${res.status}`
      };
    } catch (e) {
      return { code: res.status, status: "", message: res.statusText || `HTTP ${res.status}` };
    }
  }

  function readLocalFallback(key) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeLocalFallback(key, record) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(record));
    } catch (e) {
      console.warn("localStorage 백업 저장 실패:", e);
    }
  }

  async function saveLocalCache(record) {
    writeLocalFallback(record.key, record);

    const db = await open();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function readLocalCache(key) {
    const db = await open();
    if (db) {
      const fromIdb = await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, "readonly");
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
      if (fromIdb) return fromIdb;
    }
    return readLocalFallback(key);
  }

  // ./played_list.json 초기 시드 조회
  async function fetchStaticSeed(nickname) {
    try {
      const res = await fetch(PLAYED_LIST_FILE, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      const key = normalizeKey(nickname);

      if (data && data.records && typeof data.records === "object") {
        if (data.records[nickname]) return data.records[nickname];
        if (data.records[key]) return data.records[key];
        const matched = Object.entries(data.records).find(
          ([k, v]) => normalizeKey(k) === key || (v && normalizeKey(v.nickname) === key)
        );
        return matched ? matched[1] : null;
      }
      if (data && Array.isArray(data.usedIds)) return data;
      if (Array.isArray(data)) return { usedIds: data, lastUpdated: null };
    } catch (e) {
      // file:// 실행 환경이나 파일 미존재 시 무시
    }
    return null;
  }

  // 로컬 캐시(IndexedDB -> localStorage) -> ./played_list.json 즉시 조회
  async function getLocalRecord(nickname) {
    const trimmed = nickname.trim();
    const key = normalizeKey(trimmed);

    const localRec = await readLocalCache(key);
    if (localRec) {
      return {
        record: {
          key,
          nickname: localRec.nickname || trimmed,
          usedIds: sanitizeUsedIds(localRec.usedIds),
          lastUpdated: localRec.lastUpdated || null
        },
        source: "local"
      };
    }

    const seed = await fetchStaticSeed(trimmed);
    if (seed && Array.isArray(seed.usedIds)) {
      const validIds = sanitizeUsedIds(seed.usedIds);
      if (validIds.length > 0 || seed.lastUpdated) {
        const record = {
          key,
          nickname: trimmed,
          usedIds: validIds,
          lastUpdated: seed.lastUpdated || null
        };
        await saveLocalCache(record);
        return { record, source: "seed" };
      }
    }

    return {
      record: {
        key,
        nickname: trimmed,
        usedIds: [],
        lastUpdated: null
      },
      source: "empty"
    };
  }

  async function fetchFromFirestore(nickname) {
    if (!isFirestoreEnabled) return { status: "unconfigured", data: null };
    try {
      const res = await fetchWithTimeout(getFirestoreDocUrl(nickname), {
        method: "GET"
      });
      if (res.status === 404) {
        const info = await parseFirestoreError(res);
        if (/database .* does not exist/i.test(info.message)) {
          console.error("Firestore DB 미생성:", info.message);
          return { status: "error", data: null };
        }
        return { status: "not_found", data: null };
      }
      if (!res.ok) {
        const info = await parseFirestoreError(res);
        console.warn(`Firestore 조회 실패 (HTTP ${info.code} ${info.status}):`, info.message);
        return { status: "error", data: null };
      }
      const docJson = await res.json();
      return { status: "found", data: fromFirestoreDoc(docJson, nickname) };
    } catch (err) {
      const isAbort = err && err.name === "AbortError";
      console.warn(
        isAbort ? "Firestore 조회 타임아웃(로컬 캐시 유지):" : "Firestore 조회 실패(로컬 캐시 유지):",
        err
      );
      return { status: "error", data: null };
    }
  }

  async function saveToFirestore(record) {
    if (!isFirestoreEnabled) return "unconfigured";
    try {
      const res = await fetchWithTimeout(getFirestoreDocUrl(record.nickname), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toFirestorePayload(record))
      });
      if (!res.ok) {
        const info = await parseFirestoreError(res);
        console.warn(`Firestore 저장 실패 (HTTP ${info.code} ${info.status}):`, info.message);
        return "error";
      }
      return "cloud";
    } catch (err) {
      const isAbort = err && err.name === "AbortError";
      console.warn(
        isAbort ? "Firestore 저장 타임아웃(로컬 캐시에만 반영됨):" : "Firestore 저장 실패(로컬 캐시에만 반영됨):",
        err
      );
      return "error";
    }
  }

  function buildRecord(nickname, usedIdsSet) {
    const trimmed = nickname.trim();
    const key = normalizeKey(trimmed);
    return {
      key,
      nickname: trimmed,
      usedIds: sanitizeUsedIds(Array.from(usedIdsSet)),
      lastUpdated: new Date().toISOString()
    };
  }

  async function saveLocalRecord(record) {
    await saveLocalCache(record);
  }

  return {
    getLocalRecord,
    fetchFromFirestore,
    saveToFirestore,
    saveLocalCache,
    saveLocalRecord,
    buildRecord,
    sanitizeUsedIds
  };
})();

/* ==========================================================================
 * 3. 애플리케이션 상태 & 공통 유틸
 * ========================================================================== */
const state = {
  nickname: "123이루",
  usedIds: new Set(),
  filter: "all",        // 'all' | 'used' | 'unused'
  viewMode: "grid",     // 'grid' | 'list'
  searchQuery: "",
  winnerId: null,
  isRolling: false,
  lastUpdated: null,
  syncStatus: "local"   // 'cloud' | 'syncing' | 'local' | 'error'
};

// 재렌더링·필터·보기 전환 시 이미 로드된 이미지 URL을 유지해 재요청·깜빡임 방지
const loadedImageUrlCache = new Map(); // { [charId]: { src, idx } }

// 비동기 응답 역전(레이스 컨디션) 방지용 시퀀스
let dbRequestSeq = 0;
const mutationSeqByKey = new Map();

function hideWinnerBanner() {
  const banner = document.getElementById("winner-banner");
  banner.classList.add("hidden");
  banner.classList.remove("inline-flex");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");

  const palette = {
    info: "bg-[#131a2a]/95 border-cyan-500/50 text-cyan-100",
    success: "bg-[#131a2a]/95 border-emerald-500/60 text-emerald-100",
    warning: "bg-[#131a2a]/95 border-amber-500/60 text-amber-100",
    random: "bg-[#131a2a]/95 border-purple-500/70 text-white"
  };

  const dot = {
    info: "bg-cyan-400",
    success: "bg-emerald-400",
    warning: "bg-amber-400",
    random: "bg-pink-400"
  };

  el.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-2xl text-xs sm:text-sm font-semibold ${palette[type] || palette.info}`;
  el.innerHTML = `<span class="w-2 h-2 rounded-full ${dot[type] || dot.info} shrink-0"></span><span>${message}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(-8px)";
    el.style.transition = "all 0.22s ease";
    setTimeout(() => el.remove(), 240);
  }, 3000);
}

/**
 * 1) 로컬 캐시/played_list.json을 먼저 즉시 반영하고 renderAll() 호출
 * 2) Firestore REST API는 백그라운드로 조회 (waitForCloud=true면 완료까지 대기)
 */
async function loadFromDatabase(nickname, { waitForCloud = false } = {}) {
  const trimmed = nickname.trim();
  const key = normalizeKey(trimmed);
  const reqSeq = ++dbRequestSeq;
  const startMutationSeq = mutationSeqByKey.get(key) || 0;

  // 1) 로컬 데이터 즉시 표시
  const { record: localRecord } = await RankDB.getLocalRecord(trimmed);
  if (reqSeq !== dbRequestSeq) return;

  if ((mutationSeqByKey.get(key) || 0) === startMutationSeq) {
    state.nickname = localRecord.nickname || trimmed;
    state.usedIds = new Set(Array.isArray(localRecord.usedIds) ? localRecord.usedIds : []);
    state.lastUpdated = localRecord.lastUpdated ? new Date(localRecord.lastUpdated) : null;
    state.syncStatus = isFirestoreEnabled ? "syncing" : "local";
    renderAll();
  }

  if (!isFirestoreEnabled) return;

  // 2) Firestore 백그라운드 동기화
  const syncTask = (async () => {
    const remote = await RankDB.fetchFromFirestore(trimmed);
    if (reqSeq !== dbRequestSeq) return;
    if ((mutationSeqByKey.get(key) || 0) !== startMutationSeq) return;

    if (remote.status === "found" && remote.data) {
      const remoteRecord = remote.data;
      await RankDB.saveLocalCache(remoteRecord);
      if (reqSeq !== dbRequestSeq || (mutationSeqByKey.get(key) || 0) !== startMutationSeq) return;

      const curIds = RankDB.sanitizeUsedIds(Array.from(state.usedIds));
      const sameIds =
        curIds.length === remoteRecord.usedIds.length &&
        curIds.every((id, i) => id === remoteRecord.usedIds[i]);
      const sameNick = state.nickname === remoteRecord.nickname;

      state.nickname = remoteRecord.nickname;
      state.usedIds = new Set(remoteRecord.usedIds);
      state.lastUpdated = remoteRecord.lastUpdated ? new Date(remoteRecord.lastUpdated) : null;
      state.syncStatus = "cloud";

      if (!sameIds || !sameNick) {
        renderAll();
      } else {
        updateSummaryUI();
      }
      return;
    }

    state.syncStatus = remote.status === "error" ? "error" : "local";
    updateSummaryUI();
  })();

  if (waitForCloud) {
    await syncTask;
  }
}

async function persistToDatabase() {
  const record = RankDB.buildRecord(state.nickname, state.usedIds);
  const key = record.key;
  const saveSeq = (mutationSeqByKey.get(key) || 0) + 1;
  mutationSeqByKey.set(key, saveSeq);

  state.lastUpdated = new Date(record.lastUpdated);
  if (isFirestoreEnabled) {
    state.syncStatus = "syncing";
  }

  // 로컬 캐시 즉시 저장
  await RankDB.saveLocalRecord(record);

  // Firestore REST API 저장 시도
  const fbStatus = await RankDB.saveToFirestore(record);
  const finalStatus = fbStatus === "unconfigured" ? "local" : fbStatus;

  if (normalizeKey(state.nickname) === key && mutationSeqByKey.get(key) === saveSeq) {
    state.syncStatus = finalStatus;
  }
  return finalStatus;
}

/* ==========================================================================
 * 4. 핵심 액션 (DB 수동 갱신, 개별 토글, 랜덤 1택 룰렛)
 * ========================================================================== */
async function handleManualDbRefresh() {
  const inputEl = document.getElementById("input-nickname");
  const rawNick = inputEl.value.trim();
  if (!rawNick) {
    showToast("프로필 또는 시즌명을 입력해주세요.", "warning");
    inputEl.focus();
    return;
  }

  const refreshIcon = document.getElementById("refresh-icon");
  refreshIcon.classList.add("animate-spin");

  if (rawNick !== state.nickname) {
    state.winnerId = null;
    hideWinnerBanner();
    await loadFromDatabase(rawNick, { waitForCloud: true });
    renderAll();
  } else {
    await persistToDatabase();
    updateSummaryUI();
  }

  setTimeout(() => refreshIcon.classList.remove("animate-spin"), 350);

  if (state.syncStatus === "error") {
    showToast(`'${state.nickname}' 로컬 DB 갱신 완료 (Firebase 동기화 실패)`, "warning");
  } else if (state.syncStatus === "cloud") {
    showToast(`'${state.nickname}' Firebase & 로컬 DB 동기화 완료! (사용함 ${state.usedIds.size}명 / 미사용 ${CHARACTERS.length - state.usedIds.size}명)`, "success");
  } else {
    showToast(`'${state.nickname}' DB 수동 갱신 및 저장 완료! (사용함 ${state.usedIds.size}명 / 미사용 ${CHARACTERS.length - state.usedIds.size}명)`, "success");
  }
}

async function toggleCharacter(charId) {
  if (state.isRolling) return;
  const char = CHARACTERS.find(c => c.id === charId);
  if (!char) return;

  const willUse = !state.usedIds.has(charId);
  if (willUse) {
    state.usedIds.add(charId);
  } else {
    state.usedIds.delete(charId);
  }

  renderAll();
  const syncStatus = await persistToDatabase();
  updateSummaryUI();

  const statusText = willUse ? "사용함" : "미사용";
  if (syncStatus === "error") {
    showToast(`#${char.code} ${char.name} → '${statusText}' (로컬만 저장됨 · Firebase 실패)`, "warning");
  } else if (syncStatus === "cloud") {
    showToast(`#${char.code} ${char.name} → '${statusText}' (Firebase 동기화됨)`, willUse ? "success" : "info");
  } else {
    showToast(`#${char.code} ${char.name} → '${statusText}' (로컬 DB 저장됨)`, willUse ? "success" : "info");
  }
}

function pickRandomUnusedCharacter() {
  if (state.isRolling) return;

  const unusedPool = CHARACTERS.filter(c => !state.usedIds.has(c.id));
  if (unusedPool.length === 0) {
    showToast("모든 실험체를 이미 사용했습니다! 초기화 후 다시 시도해주세요.", "warning");
    return;
  }

  if (state.filter === "used") {
    state.filter = "all";
    updateFilterTabsUI();
    renderAll();
  }

  state.isRolling = true;
  const pickBtn = document.getElementById("btn-random-pick");
  pickBtn.classList.add("opacity-75", "pointer-events-none");

  const winner = unusedPool[Math.floor(Math.random() * unusedPool.length)];
  const totalSteps = Math.min(18, Math.max(8, unusedPool.length * 2));
  let step = 0;
  let prevEl = null;

  const interval = setInterval(() => {
    if (prevEl) prevEl.classList.remove("roulette-scanning");

    const sample = unusedPool[Math.floor(Math.random() * unusedPool.length)];
    const el = document.getElementById(
      state.viewMode === "grid" ? `grid-card-${sample.id}` : `list-row-${sample.id}`
    );
    if (el) {
      el.classList.add("roulette-scanning");
      prevEl = el;
    }

    step++;
    if (step >= totalSteps) {
      clearInterval(interval);
      if (prevEl) prevEl.classList.remove("roulette-scanning");

      state.winnerId = winner.id;
      state.isRolling = false;
      pickBtn.classList.remove("opacity-75", "pointer-events-none");

      const banner = document.getElementById("winner-banner");
      const bannerText = document.getElementById("winner-banner-text");
      bannerText.textContent = `#${winner.code} ${winner.name} (${winner.en})`;
      banner.classList.remove("hidden");
      banner.classList.add("inline-flex");

      renderAll();

      const winnerEl = document.getElementById(
        state.viewMode === "grid" ? `grid-card-${winner.id}` : `list-row-${winner.id}`
      );
      if (winnerEl) winnerEl.scrollIntoView({ behavior: "smooth", block: "center" });

      showToast(`🎲 오늘의 미사용 랜덤 1택: #${winner.code} ${winner.name}!`, "random");
    }
  }, 65);
}

/* ==========================================================================
 * 5. UI 렌더링 (KPI, 그리드 표, 리스트 표, 탭 상태)
 * ========================================================================== */
function updateSummaryUI() {
  const total = CHARACTERS.length;
  const usedCount = state.usedIds.size;
  const unusedCount = total - usedCount;
  const pct = ((usedCount / total) * 100).toFixed(1);

  document.getElementById("kpi-nickname").textContent = state.nickname;

  const syncBadge = document.getElementById("kpi-sync-badge");
  if (state.syncStatus === "error") {
    syncBadge.textContent = "동기화 실패";
    syncBadge.className = "shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35";
  } else if (state.syncStatus === "cloud") {
    syncBadge.textContent = "FB 연결됨";
    syncBadge.className = "shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35";
  } else if (state.syncStatus === "syncing") {
    syncBadge.textContent = "FB 확인 중";
    syncBadge.className = "shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35";
  } else if (state.lastUpdated) {
    syncBadge.textContent = "로컬 저장됨";
    syncBadge.className = "shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35";
  } else {
    syncBadge.textContent = "신규 DB";
    syncBadge.className = "shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35";
  }

  document.getElementById("kpi-total").textContent = total;
  document.getElementById("kpi-used").textContent = usedCount;
  document.getElementById("kpi-unused").textContent = unusedCount;
  document.getElementById("kpi-percent").textContent = `${pct}%`;
  document.getElementById("kpi-progress").style.width = `${pct}%`;

  document.getElementById("count-all").textContent = total;
  document.getElementById("count-used").textContent = usedCount;
  document.getElementById("count-unused").textContent = unusedCount;

  if (state.lastUpdated) {
    const d = state.lastUpdated;
    const timeStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    document.getElementById("kpi-updated").textContent = timeStr;
  } else {
    document.getElementById("kpi-updated").textContent = "미저장";
  }
}

function getFilteredCharacters() {
  const q = state.searchQuery.trim().toLowerCase();
  return CHARACTERS.filter(char => {
    const isUsed = state.usedIds.has(char.id);
    if (state.filter === "used" && !isUsed) return false;
    if (state.filter === "unused" && isUsed) return false;

    if (q) {
      const matchCode = char.code.includes(q) || `#${char.id}`.includes(q) || `#${char.code}`.includes(q);
      const matchName = char.name.toLowerCase().includes(q) || char.en.toLowerCase().includes(q);
      if (!matchCode && !matchName) return false;
    }
    return true;
  });
}

function snapshotLoadedImages() {
  document
    .querySelectorAll("#grid-container [data-char-id] img, #list-tbody [data-char-id] img")
    .forEach(img => {
      const holder = img.closest("[data-char-id]");
      const src = img.currentSrc || img.src || "";
      if (holder && img.complete && img.naturalWidth > 0 && src && !src.startsWith("data:")) {
        loadedImageUrlCache.set(Number(holder.dataset.charId), {
          src,
          idx: img.dataset.idx || "0"
        });
      }
    });
}

function renderAll() {
  updateSummaryUI();
  snapshotLoadedImages();

  const filtered = getFilteredCharacters();
  const gridEl = document.getElementById("grid-container");
  const listEl = document.getElementById("list-container");
  const tbodyEl = document.getElementById("list-tbody");
  const emptyEl = document.getElementById("empty-state");

  if (filtered.length === 0) {
    gridEl.classList.add("hidden");
    listEl.classList.add("hidden");
    emptyEl.classList.remove("hidden");
    return;
  }

  emptyEl.classList.add("hidden");

  if (state.viewMode === "grid") {
    gridEl.classList.remove("hidden");
    listEl.classList.add("hidden");

    gridEl.innerHTML = filtered.map(char => {
      const isUsed = state.usedIds.has(char.id);
      const isWinner = state.winnerId === char.id;
      const cached = loadedImageUrlCache.get(char.id);
      const primarySrc = cached ? cached.src : getPrimaryImageSrc(char);
      const primaryIdx = cached ? cached.idx : "0";

      let cardClass = "group relative rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer select-none flex flex-col ";
      if (isWinner) {
        cardClass += "random-winner-card bg-[#131a2a] ";
      } else if (isUsed) {
        cardClass += "bg-[#131a2a] border border-emerald-500/45 hover:border-cyan-400 shadow-md shadow-emerald-950/20 hover:-translate-y-0.5 ";
      } else {
        cardClass += "bg-[#131a2a]/55 border border-slate-800 hover:border-slate-600 opacity-80 hover:opacity-100 ";
      }

      const imgFilter = (isUsed || isWinner)
        ? "grayscale-0 brightness-100 group-hover:scale-105"
        : "grayscale brightness-75 contrast-95 group-hover:grayscale-0 group-hover:brightness-95";

      return `
        <article
          id="grid-card-${char.id}"
          data-char-id="${char.id}"
          role="button"
          tabindex="0"
          class="${cardClass}"
        >
          <span class="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
            isWinner
              ? "bg-gradient-to-r from-[#00bbf9] to-[#f15bb5] text-white shadow"
              : isUsed
                ? "bg-slate-950/85 text-cyan-300 border border-cyan-500/30"
                : "bg-slate-950/80 text-slate-400 border border-slate-800"
          }">#${char.code}</span>

          ${
            isWinner
              ? `<span class="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r from-[#00f5d4] via-[#9b5de5] to-[#f15bb5] text-slate-950 shadow-lg animate-bounce">PICK!</span>`
              : isUsed
                ? `<span class="absolute top-2 right-2 z-10 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"></span>`
                : ``
          }

          <div class="relative aspect-[16/17] w-full overflow-hidden bg-slate-950">
            <img
              src="${primarySrc}"
              data-idx="${primaryIdx}"
              alt="${char.name}"
              loading="lazy"
              onerror="handleCharacterImgError(this, ${char.id})"
              class="w-full h-full object-cover object-top transition-all duration-300 ${imgFilter}"
            />
            <div class="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19]/60 to-transparent"></div>
          </div>

          <div class="px-2 py-2 text-center bg-[#0b0f19]/75 flex-1 flex flex-col justify-center">
            <h3 class="text-xs sm:text-[13px] font-bold truncate ${
              isWinner ? "text-white" : isUsed ? "text-slate-100" : "text-slate-400"
            }">${char.name}</h3>
            <div class="mt-1 flex justify-center">
              ${
                isUsed
                  ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">사용함</span>`
                  : `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-800/80 text-slate-400">미사용</span>`
              }
            </div>
          </div>
        </article>
      `;
    }).join("");
  } else {
    gridEl.classList.add("hidden");
    listEl.classList.remove("hidden");

    tbodyEl.innerHTML = filtered.map(char => {
      const isUsed = state.usedIds.has(char.id);
      const isWinner = state.winnerId === char.id;
      const cached = loadedImageUrlCache.get(char.id);
      const primarySrc = cached ? cached.src : getPrimaryImageSrc(char);
      const primaryIdx = cached ? cached.idx : "0";

      return `
        <tr
          id="list-row-${char.id}"
          data-char-id="${char.id}"
          class="transition-colors cursor-pointer ${
            isWinner
              ? "random-winner-card bg-purple-950/30"
              : isUsed
                ? "bg-emerald-950/10 hover:bg-slate-800/60"
                : "hover:bg-slate-800/40 opacity-80 hover:opacity-100"
          }"
        >
          <td class="py-2.5 px-4 font-mono text-xs font-bold ${isUsed ? "text-cyan-400" : "text-slate-500"}">
            #${char.code}
          </td>
          <td class="py-2.5 px-4">
            <div class="flex items-center gap-3">
              <img
                src="${primarySrc}"
                data-idx="${primaryIdx}"
                alt="${char.name}"
                loading="lazy"
                onerror="handleCharacterImgError(this, ${char.id})"
                class="w-9 h-9 rounded-xl object-cover object-top bg-slate-900 border ${isUsed ? "border-emerald-500/50" : "border-slate-700 grayscale"}"
              />
              <span class="font-bold ${isUsed ? "text-white" : "text-slate-300"}">${char.name}</span>
              ${isWinner ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r from-[#00f5d4] via-[#9b5de5] to-[#f15bb5] text-slate-950">PICK!</span>` : ""}
            </div>
          </td>
          <td class="py-2.5 px-4 font-mono text-xs text-slate-400">${char.en}</td>
          <td class="py-2.5 px-4 text-center">
            ${
              isUsed
                ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">사용함</span>`
                : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-400">미사용</span>`
            }
          </td>
          <td class="py-2.5 px-4 text-right">
            <button type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700">
              상태 전환
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }
}

function updateFilterTabsUI() {
  document.querySelectorAll(".filter-tab").forEach(btn => {
    const active = btn.dataset.filter === state.filter;
    btn.className = active
      ? "filter-tab px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white shadow transition-all cursor-pointer"
      : "filter-tab px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 transition-all cursor-pointer";
  });
}

function updateViewToggleUI() {
  document.querySelectorAll(".view-toggle").forEach(btn => {
    const active = btn.dataset.view === state.viewMode;
    btn.className = active
      ? "view-toggle px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-cyan-300 transition-all cursor-pointer"
      : "view-toggle px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 transition-all cursor-pointer";
  });
}

/* ==========================================================================
 * 6. 이벤트 등록 & 앱 초기화
 * ========================================================================== */
function bindEvents() {
  // 1) 좌측 최상단 'DB 수동 갱신'
  document.getElementById("btn-refresh").addEventListener("click", handleManualDbRefresh);

  // 2) '미사용 실험체 랜덤 1택'
  document.getElementById("btn-random-pick").addEventListener("click", pickRandomUnusedCharacter);

  // 3) 프로필/시즌명 엔터키로 DB 전환
  const nickInput = document.getElementById("input-nickname");
  nickInput.addEventListener("keydown", async (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = nickInput.value.trim();
      if (!val) return;
      state.winnerId = null;
      hideWinnerBanner();
      await loadFromDatabase(val, { waitForCloud: true });
      const srcLabel = state.syncStatus === "cloud" ? "Firebase" : "로컬 DB";
      showToast(`'${state.nickname}' ${srcLabel} 프로필을 불러왔습니다. (사용함 ${state.usedIds.size}명)`, "info");
    }
  });

  // 4) dak.gg 수동 붙여넣기 모달 연결 (data_paste.js)
  initDataPasteModal({
    getNickname: () => state.nickname,
    onToast: showToast,
    onApply: async ({ ids, mode, inputNickname }) => {
      if (inputNickname && inputNickname !== state.nickname) {
        await loadFromDatabase(inputNickname, { waitForCloud: true });
      }

      if (mode === "merge") {
        ids.forEach(id => state.usedIds.add(id));
      } else {
        state.usedIds = new Set(ids);
      }

      state.winnerId = null;
      hideWinnerBanner();
      renderAll();
      const syncStatus = await persistToDatabase();
      updateSummaryUI();

      if (syncStatus === "error") {
        showToast(`붙여넣기 ${ids.length}명 반영 (로컬 저장 · Firebase 실패)`, "warning");
      } else {
        showToast(
          mode === "merge"
            ? `${ids.length}명 추가 반영 완료! (현재 사용함 ${state.usedIds.size}명)`
            : `dak.gg 붙여넣기 반영 완료! (사용함 ${state.usedIds.size}명)`,
          "success"
        );
      }
    }
  });

  // 5) 그리드 및 리스트 클릭 토글 (이벤트 위임)
  document.getElementById("grid-container").addEventListener("click", (e) => {
    const card = e.target.closest("[data-char-id]");
    if (card) toggleCharacter(Number(card.dataset.charId));
  });
  document.getElementById("list-tbody").addEventListener("click", (e) => {
    const row = e.target.closest("[data-char-id]");
    if (row) toggleCharacter(Number(row.dataset.charId));
  });

  // 6) 필터 탭
  document.querySelectorAll(".filter-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter;
      updateFilterTabsUI();
      renderAll();
    });
  });

  // 7) 보기 모드 전환
  document.querySelectorAll(".view-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      state.viewMode = btn.dataset.view;
      updateViewToggleUI();
      renderAll();
    });
  });

  // 8) 검색 입력
  const searchInput = document.getElementById("input-search");
  const clearSearchBtn = document.getElementById("btn-clear-search");

  searchInput.addEventListener("input", () => {
    state.searchQuery = searchInput.value;
    clearSearchBtn.classList.toggle("hidden", state.searchQuery.length === 0);
    renderAll();
  });

  clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    renderAll();
  });

  document.getElementById("btn-reset-filter").addEventListener("click", () => {
    state.filter = "all";
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    updateFilterTabsUI();
    renderAll();
  });
}

async function init() {
  buildDirectRawFallbacks("master");
  bindEvents();
  renderAll();

  // 이미지 트리 조회와 로컬/클라우드 DB 조회를 대기 없이 병렬 실행
  initGitHubImages(() => renderAll());
  await loadFromDatabase(state.nickname, { waitForCloud: false });
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
