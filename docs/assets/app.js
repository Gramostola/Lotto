const STORAGE_KEY = "lotto.history.v1";
const HISTORY_LIMIT = 30;

function $(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: #${id}`);
  return el;
}

function cryptoInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error("maxExclusive must be a positive integer");
  }

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    return Math.floor(Math.random() * maxExclusive);
  }

  const maxUint32 = 0xffffffff;
  const bucketSize = Math.floor((maxUint32 + 1) / maxExclusive);
  const limit = bucketSize * maxExclusive;

  const buf = new Uint32Array(1);
  while (true) {
    cryptoObj.getRandomValues(buf);
    const x = buf[0];
    if (x < limit) return Math.floor(x / bucketSize);
  }
}

function sampleUnique(min, max, count) {
  const range = max - min + 1;
  if (count > range) throw new Error("count exceeds range");

  const picked = new Set();
  while (picked.size < count) {
    const n = min + cryptoInt(range);
    picked.add(n);
  }
  return Array.from(picked);
}

function formatCombo(mainNums, bonusNum) {
  const main = mainNums.join(", ");
  if (bonusNum == null) return main;
  return `${main} + ${bonusNum}`;
}

function nowStamp() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x === "object")
      .map((x) => ({
        main: Array.isArray(x.main) ? x.main.filter(Number.isInteger) : [],
        bonus: Number.isInteger(x.bonus) ? x.bonus : null,
        stamp: typeof x.stamp === "string" ? x.stamp : "",
      }))
      .filter((x) => x.main.length === 6);
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)));
}

function renderBalls(container, mainNums, bonusNum) {
  container.innerHTML = "";

  const addBall = (n, isBonus) => {
    const el = document.createElement("div");
    el.className = `ball${isBonus ? " ball--bonus" : ""}`;
    el.setAttribute("role", "listitem");
    el.setAttribute("aria-label", isBonus ? `보너스 ${n}` : `번호 ${n}`);

    const span = document.createElement("span");
    span.className = "ball__num";
    span.textContent = String(n);
    el.appendChild(span);
    container.appendChild(el);
  };

  mainNums.forEach((n) => addBall(n, false));
  if (bonusNum != null) addBall(bonusNum, true);
}

function renderHistory(listEl, emptyEl, countEl, history) {
  listEl.innerHTML = "";
  countEl.textContent = String(history.length);
  emptyEl.style.display = history.length ? "none" : "block";

  for (const item of history) {
    const li = document.createElement("li");
    li.className = "history__item";

    const left = document.createElement("div");
    left.className = "history__nums";

    const nums = document.createElement("span");
    nums.textContent = formatCombo(item.main, item.bonus);
    nums.style.fontFamily = "var(--mono)";
    nums.style.fontSize = "13px";
    left.appendChild(nums);

    const right = document.createElement("div");
    right.className = "history__stamp";
    right.textContent = item.stamp || "";

    li.appendChild(left);
    li.appendChild(right);
    listEl.appendChild(li);
  }
}

async function copyText(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) return false;

  try {
    await navigator.clipboard.writeText(trimmed);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = trimmed;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function main() {
  const includeBonusEl = $("includeBonus");
  const sortAscEl = $("sortAsc");
  const generateBtn = $("generateBtn");
  const copyBtn = $("copyBtn");
  const clearBtn = $("clearBtn");
  const ballsEl = $("balls");
  const hintEl = $("hint");

  const historyListEl = $("historyList");
  const emptyHistoryEl = $("emptyHistory");
  const historyCountEl = $("historyCount");

  let history = loadHistory();
  let lastComboText = "";

  const sync = () => {
    renderHistory(historyListEl, emptyHistoryEl, historyCountEl, history);
    copyBtn.disabled = !lastComboText;
    hintEl.style.display = lastComboText ? "none" : "block";
  };

  const generate = () => {
    const wantBonus = includeBonusEl.checked;
    const wantSort = sortAscEl.checked;

    const mainNums = sampleUnique(1, 45, 6);
    if (wantSort) mainNums.sort((a, b) => a - b);

    let bonusNum = null;
    if (wantBonus) {
      const [b] = sampleUnique(1, 45, 1).filter((n) => !mainNums.includes(n));
      bonusNum = b ?? null;
      if (bonusNum == null) {
        // fallback: rare, but keep correct if filter removed value
        const pool = Array.from({ length: 45 }, (_, i) => i + 1).filter(
          (n) => !mainNums.includes(n),
        );
        bonusNum = pool[cryptoInt(pool.length)];
      }
    }

    renderBalls(ballsEl, mainNums, bonusNum);
    lastComboText = formatCombo(mainNums, bonusNum);

    history = [{ main: mainNums, bonus: bonusNum, stamp: nowStamp() }, ...history].slice(
      0,
      HISTORY_LIMIT,
    );
    saveHistory(history);
    sync();
  };

  generateBtn.addEventListener("click", generate);

  copyBtn.addEventListener("click", async () => {
    if (!lastComboText) return;
    const ok = await copyText(lastComboText);
    copyBtn.textContent = ok ? "복사됨" : "복사 실패";
    setTimeout(() => {
      copyBtn.textContent = "복사";
    }, 900);
  });

  clearBtn.addEventListener("click", () => {
    history = [];
    lastComboText = "";
    ballsEl.innerHTML = "";
    saveHistory(history);
    sync();
  });

  sync();
}

document.addEventListener("DOMContentLoaded", main);
