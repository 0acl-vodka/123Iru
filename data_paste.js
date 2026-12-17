/* ==========================================================================
 * [data_paste.js] dak.gg 복사 텍스트 정밀 파서 & 수동 붙여넣기 모달 제어
 * ========================================================================== */
import { CHARACTERS } from "./image_loader.js";

const WEAPON_LABEL_REGEX = /^(?:글러브|톤파|방망이|망치|채찍|투척|암기|활|석궁|권총|돌격\s*소총|저격총|도끼|단검|양손검|쌍검|창|쌍절곤|레이피어|기타|카메라|아르카나|VF\s*의수)$/i;
const STAT_KEYWORD_REGEX = /(?:승률|TOP\s*3|평균\s*순위|평균\s*딜량|평균\s*피해|평균\s*킬|평균\s*어시|게임\s*수|게임|플레이\s*수|판수|딜량|피해량|KDA|\bRP\b|\bMMR\b|win\s*rate|avg|games?)/i;
const FOOTER_CUTOFF_REGEX = /^(?:이용약관|개인정보\s*처리방침|사업자\s*등록번호|광고\s*문의|회사\s*소개|고객센터|자주\s*묻는\s*질문|이메일\s*무단|copyright|©|all\s*rights\s*reserved|dak\.gg\s*desktop)/i;
const EXPLICIT_GAMES_REGEX = /(\d{1,5}(?:,\d{3})*)\s*(?:게임|판|회|전|games?|matches?)/i;

function normalizeCharKey(str) {
  return String(str || "")
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

// 실험체 한글/영문/별칭 정밀 매칭용 딕셔너리 (부분 문자열 오탐 방지)
const CHAR_LOOKUP_MAP = new Map();
CHARACTERS.forEach(char => {
  [char.name, char.en, ...(char.aliases || [])].forEach(alias => {
    const key = normalizeCharKey(alias);
    if (key && !CHAR_LOOKUP_MAP.has(key)) {
      CHAR_LOOKUP_MAP.set(key, char);
    }
  });
});

function matchExactCharLine(rawLine) {
  let cleaned = String(rawLine || "")
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, " ")
    .trim();
  if (!cleaned) return null;

  // 선행 순위/출시 번호 제거 (예: "#01 재키", "1. 재키", "1\t재키")
  cleaned = cleaned.replace(/^(?:#?\d{1,3}[.)]?\s+|\d{1,3}\t+)/, "").trim();
  if (!cleaned) return null;

  const fullKey = normalizeCharKey(cleaned);
  if (CHAR_LOOKUP_MAP.has(fullKey)) {
    return { char: CHAR_LOOKUP_MAP.get(fullKey), remainder: "" };
  }

  // 줄 시작이 정확한 실험체 이름이고 바로 구분자/숫자/괄호/무기명이 이어지는 경우
  const prefixMatch = cleaned.match(
    /^([가-힣&]+(?:\s+[가-힣&]+){0,2}|[a-zA-Z&]+(?:\s+[a-zA-Z&]+){0,2})(?=\t|\s{2,}|\s*[(\-·:,|/]\s*|\s+\d|\s+(?:글러브|톤파|방망이|망치|채찍|투척|암기|활|석궁|권총|돌격\s*소총|저격총|도끼|단검|양손검|쌍검|창|쌍절곤|레이피어|기타|카메라|아르카나|VF\s*의수)(?:\s|$))/i
  );
  if (prefixMatch) {
    const prefixKey = normalizeCharKey(prefixMatch[1]);
    if (CHAR_LOOKUP_MAP.has(prefixKey)) {
      return {
        char: CHAR_LOOKUP_MAP.get(prefixKey),
        remainder: cleaned.slice(prefixMatch[1].length).trim()
      };
    }
  }

  return null;
}

function extractGamesCount(remainder, lines, startIndex, hasTableContext) {
  if (remainder) {
    const explicitSame = remainder.match(EXPLICIT_GAMES_REGEX);
    if (explicitSame) {
      return parseInt(explicitSame[1].replace(/,/g, ""), 10);
    }
    const cols = remainder.split(/[\t\s]+/).map(t => t.trim()).filter(Boolean);
    for (const col of cols) {
      if (col.includes("%")) break;
      if (/^\d{1,4}(?:,\d{3})*$/.test(col)) {
        return parseInt(col.replace(/,/g, ""), 10);
      }
    }
  }

  const lookahead = [];
  let sawPercent = false;
  for (let j = startIndex + 1; j < Math.min(lines.length, startIndex + 5); j++) {
    const nextLine = lines[j];
    if (!nextLine) continue;
    if (matchExactCharLine(nextLine) || FOOTER_CUTOFF_REGEX.test(nextLine)) break;
    if (nextLine.includes("%")) sawPercent = true;
    lookahead.push(nextLine);
  }

  for (const nextLine of lookahead) {
    const explicitNext = nextLine.match(EXPLICIT_GAMES_REGEX);
    if (explicitNext) {
      return parseInt(explicitNext[1].replace(/,/g, ""), 10);
    }
  }

  if (hasTableContext || sawPercent) {
    for (const nextLine of lookahead) {
      if (WEAPON_LABEL_REGEX.test(nextLine)) continue;
      if (nextLine.includes("%")) break;
      if (/^\d{1,4}(?:,\d{3})*$/.test(nextLine)) {
        return parseInt(nextLine.replace(/,/g, ""), 10);
      }
    }
  }

  return null;
}

export function extractCharactersFromDakggText(rawText) {
  const normalized = String(rawText || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n");

  let lines = normalized.split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    return { matchedMap: new Map(), excludedZero: 0 };
  }

  // 하단 푸터 영역 제거
  const footerIdx = lines.findIndex((line, idx) => idx > 0 && FOOTER_CUTOFF_REGEX.test(line));
  if (footerIdx !== -1) {
    lines = lines.slice(0, footerIdx);
  }

  // 전체 복사(Ctrl+A) 시 통계 표 헤더 이후 영역만 스캔
  let hasTableContext = false;
  let tableStartIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (/실험체|character|champion/i.test(lines[i])) {
      const windowText = lines.slice(i, Math.min(lines.length, i + 12)).join(" ");
      const hits = new Set(
        (windowText.match(new RegExp(STAT_KEYWORD_REGEX.source, "gi")) || []).map(h => h.toLowerCase().replace(/\s+/g, ""))
      );
      if (hits.size >= 2) {
        hasTableContext = true;
        tableStartIdx = i + 1;
      }
    }
  }
  if (hasTableContext) {
    lines = lines.slice(tableStartIdx);
  }

  const matchedMap = new Map();
  let excludedZero = 0;

  const recordCandidate = (char, games) => {
    if (games === 0) {
      if (!matchedMap.has(char.id)) excludedZero++;
      return;
    }
    const prev = matchedMap.get(char.id);
    if (!prev) {
      matchedMap.set(char.id, { char, games });
    } else if (games !== null) {
      matchedMap.set(char.id, {
        char,
        games: prev.games === null ? games : Math.max(prev.games, games)
      });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 한 줄에 여러 실험체가 쉼표/슬래시/파이프/세미콜론으로 나열된 경우 우선 처리
    if (/[,/|;]/.test(line)) {
      const tokens = line.split(/[,/|;]+/).map(t => t.trim()).filter(Boolean);
      const tokenMatches = tokens.map(tok => matchExactCharLine(tok)).filter(Boolean);
      if (tokenMatches.length >= 2) {
        for (const m of tokenMatches) {
          const games = extractGamesCount(m.remainder, [], 0, false);
          recordCandidate(m.char, games);
        }
        continue;
      }
    }

    const exact = matchExactCharLine(line);
    if (exact) {
      const games = extractGamesCount(exact.remainder, lines, i, hasTableContext);
      recordCandidate(exact.char, games);
    }
  }

  // 공백 구분 단순 목록("재키 아야 리 다이린") 폴백
  if (matchedMap.size === 0) {
    const words = normalized.split(/\s+/).map(w => w.replace(/^#?\d+[.)]?/, "").trim()).filter(Boolean);
    let idx = 0;
    while (idx < words.length) {
      let found = false;
      for (let span = 3; span >= 1; span--) {
        if (idx + span > words.length) continue;
        const phraseKey = normalizeCharKey(words.slice(idx, idx + span).join(""));
        if (CHAR_LOOKUP_MAP.has(phraseKey)) {
          recordCandidate(CHAR_LOOKUP_MAP.get(phraseKey), null);
          idx += span;
          found = true;
          break;
        }
      }
      if (!found) idx++;
    }
  }

  return { matchedMap, excludedZero };
}

/**
 * 붙여넣기 모달 초기화 및 이벤트 바인딩
 * @param {Object} options
 * @param {() => string} options.getNickname 현재 프로필 닉네임 반환 함수
 * @param {(payload: { ids: number[], mode: "replace"|"merge", inputNickname: string }) => Promise<void>} options.onApply DB 반영 콜백
 * @param {(message: string, type?: string) => void} options.onToast 토스트 알림 콜백
 */
export function initDataPasteModal({ getNickname, onApply, onToast }) {
  let pasteParsedMap = new Map();
  let pasteExcludedZeroCount = 0;

  const modal = document.getElementById("paste-modal");
  const textarea = document.getElementById("textarea-paste");
  const countEl = document.getElementById("paste-detected-count");
  const chipsEl = document.getElementById("paste-preview-chips");
  const excludedEl = document.getElementById("paste-excluded-note");
  const applyBtn = document.getElementById("btn-apply-paste");
  const dakggLink = document.getElementById("link-open-dakgg");
  const nickInput = document.getElementById("input-nickname");

  function renderPastePreview() {
    const entries = Array.from(pasteParsedMap.values()).sort((a, b) => a.char.id - b.char.id);
    countEl.textContent = String(entries.length);

    if (pasteExcludedZeroCount > 0) {
      excludedEl.textContent = `0게임 제외: ${pasteExcludedZeroCount}명`;
      excludedEl.classList.remove("hidden");
    } else {
      excludedEl.classList.add("hidden");
    }

    applyBtn.disabled = entries.length === 0;
    applyBtn.textContent = entries.length > 0
      ? `감지된 ${entries.length}명 반영하기`
      : "감지된 실험체 반영하기";

    if (entries.length === 0) {
      chipsEl.innerHTML = `<span class="text-xs text-slate-500">텍스트를 붙여넣으면 감지된 실험체 목록이 여기에 표시됩니다.</span>`;
      return;
    }

    chipsEl.innerHTML = entries.map(({ char, games }) => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-200">
        <span class="font-mono text-[10px] text-cyan-300">#${char.code}</span>
        <span>${char.name}</span>
        ${games !== null ? `<span class="font-mono text-[10px] text-emerald-300/80">(${games}게임)</span>` : ""}
        <button
          type="button"
          data-remove-char-id="${char.id}"
          aria-label="${char.name} 제외"
          class="ml-0.5 text-slate-400 hover:text-rose-300 cursor-pointer leading-none"
        >✕</button>
      </span>
    `).join("");
  }

  function updateParsed(text) {
    const parsed = extractCharactersFromDakggText(text);
    pasteParsedMap = parsed.matchedMap;
    pasteExcludedZeroCount = parsed.excludedZero;
    renderPastePreview();
  }

  function openModal() {
    const nick = nickInput.value.trim() || getNickname();
    dakggLink.href = `https://dak.gg/er/players/${encodeURIComponent(nick)}/character?gameMode=RANK`;

    modal.classList.remove("hidden");
    modal.classList.add("flex");
    updateParsed(textarea.value);
    setTimeout(() => textarea.focus(), 50);
  }

  function closeModal() {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }

  document.getElementById("btn-open-paste-modal").addEventListener("click", openModal);
  document.getElementById("btn-close-paste-modal").addEventListener("click", closeModal);
  document.getElementById("btn-cancel-paste").addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  textarea.addEventListener("input", () => updateParsed(textarea.value));

  chipsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-char-id]");
    if (!btn) return;
    pasteParsedMap.delete(Number(btn.dataset.removeCharId));
    renderPastePreview();
  });

  document.getElementById("btn-read-clipboard").addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        throw new Error("clipboard unavailable");
      }
      const clipText = await navigator.clipboard.readText();
      textarea.value = clipText;
      updateParsed(clipText);
      onToast?.(`클립보드에서 ${pasteParsedMap.size}명을 감지했습니다.`, "info");
    } catch (err) {
      onToast?.("브라우저 보안 정책으로 자동 붙여넣기가 차단되었습니다. 입력창에서 Ctrl+V로 붙여넣어 주세요.", "warning");
      textarea.focus();
    }
  });

  document.getElementById("btn-clear-paste").addEventListener("click", () => {
    textarea.value = "";
    pasteParsedMap = new Map();
    pasteExcludedZeroCount = 0;
    renderPastePreview();
    textarea.focus();
  });

  applyBtn.addEventListener("click", async () => {
    const ids = Array.from(pasteParsedMap.keys());
    if (ids.length === 0) return;

    const modeEl = document.querySelector('input[name="paste-mode"]:checked');
    const mode = modeEl ? modeEl.value : "replace";
    const inputNickname = nickInput.value.trim();

    applyBtn.disabled = true;
    try {
      await onApply({ ids, mode, inputNickname });
      closeModal();
    } finally {
      applyBtn.disabled = pasteParsedMap.size === 0;
    }
  });
}