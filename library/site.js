// 쇼케이스 공통: 위쪽 메뉴, 숫자 표기, JSON 불러오기, 정렬 표, 툴팁, Plot 공통 설정.
const PAGES = [
  ["/", "현황"],
  ["/s/unique", "광주의 유일한 책"],
  ["/s/common", "흔한 책 · 드문 책"],
  ["/s/loans", "대출"],
  ["/s/network", "관계망 · 취향"],
  ["/s/catalog", "분류 · 기록"],
  ["/s/books", "대표 책"],
  ["/lab", "실험실"],
];

// 정적 묶음(아티팩트 등, <html data-static>)에서는 파일 이름으로 잇고 데이터는 data/에서 읽는다
const STATIC = document.documentElement.hasAttribute("data-static");
// 가벼운 묶음(<html data-pages="index unique">)은 실린 페이지만 메뉴에 보인다
export const ONLY = document.documentElement.dataset.pages?.split(" ");
// 실험실 페이지는 /lab/<이름>(정적 묶음에서는 lab-<이름>.html)
export const href = (h) => !STATIC ? h : h === "/" ? "index.html" : h === "/lab" ? "lab.html"
  : h.startsWith("/lab/") ? `lab-${h.slice(5)}.html` : h.slice(3) + ".html";
const file = () => location.pathname.split("/").pop() || "index.html";
const here = (h) => h === "/lab" ? (STATIC ? file().startsWith("lab") : location.pathname.startsWith("/lab"))
  : STATIC ? file() === href(h) : h === location.pathname;

export function shell() {
  const bar = document.createElement("div");
  bar.className = "topbar";
  bar.innerHTML = `<div class="in"><a class="logo" href="${href("/")}">도서관 장서 지도</a><nav>${PAGES.filter(([h]) => !ONLY || ONLY.includes(href(h).replace(".html", ""))).map(([h, t]) =>
    `<a href="${href(h)}"${here(h) ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav></div>`;
  document.body.prepend(bar);
  const tip = document.createElement("div");
  if (el("tip")) return;
  tip.id = "tip";
  document.body.append(tip);
}

export const el = (id) => document.getElementById(id);
export const num = (n) => (n ?? 0).toLocaleString("ko-KR");
export const pct = (v, d = 1) => (v == null ? "" : (v * 100).toFixed(v > 0 && v < 0.01 ? 2 : d) + "%");
export const man = (n) => (n >= 1e8 ? (n / 1e8).toFixed(n >= 1e9 ? 0 : 1) + "억" : n >= 1e4 ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1) + "만" : num(n));
export const short = (n) => (n || "").replace(/^전남광주통합특별시(교육청)?\s*/, "$1").replace(/^광주광역시립/, "시립 ")
  .replace(/^광산구립/, "광산 ").replace(/^광주\s?(서구|남구)\s?/, "$1 ").replace(/(.{3,})도서관$/, "$1");
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export async function load(name) {
  const r = await fetch(STATIC ? `data/${name}.json` : `/${name}.json`, { cache: "no-store" });
  if (!r.ok) throw new Error(`${name}.json 없음(분석을 먼저 만드세요)`);
  return r.json();
}

// 역할 이름(--series-1 등)을 실제 색으로: SVG 속성은 var()를 못 쓰므로 계산값을 넘긴다.
export function color(role) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${role}`).trim();
}
export const series = (i) => color(`series-${i}`);

// 분류별 고정 색(개체를 따르고 순위를 따르지 않는다)
export const CLASS = ["일반", "만화", "외국", "비도서"];
export const classColor = (c) => series(CLASS.indexOf(c) + 1 || 8);

export function stats(id, items) {
  el(id).innerHTML = items.map(([v, label]) => `<div class="stat"><b>${v}</b><span>${label}</span></div>`).join("");
}

export function legend(id, items) {
  el(id).innerHTML = items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join("");
}

// 툴팁: 마우스를 올린 요소의 data-tip 또는 주어진 글
export function hover(node, text) {
  const tip = el("tip");
  node.addEventListener("mousemove", (e) => {
    tip.textContent = typeof text === "function" ? text() : text;
    tip.style.display = "block";
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + "px";
    tip.style.top = e.clientY + 14 + "px";
  });
  node.addEventListener("mouseleave", () => (tip.style.display = "none"));
}

// table(id, [[머리글, 값함수, 숫자?]], 행들): 머리글 클릭으로 정렬
export function table(id, cols, data) {
  const t = el(id);
  let key = -1, dir = 1;
  const draw = () => {
    const rows = key < 0 ? data : [...data].sort((a, b) => {
      const x = cols[key][1](a), y = cols[key][1](b);
      return (typeof x === "number" ? x - y : String(x).localeCompare(String(y), "ko")) * dir;
    });
    t.innerHTML = `<thead><tr>${cols.map((c, i) => `<th data-i="${i}">${c[0]}${i === key ? (dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${cols.map((c) => {
        const v = c[1](r);
        return c[2] ? `<td class="n">${typeof v === "number" ? (c[3] ? c[3](v) : num(v)) : esc(v)}</td>` : `<td>${c[3] ? c[3](v, r) : esc(v)}</td>`;
      }).join("")}</tr>`).join("")}</tbody>`;
    t.querySelectorAll("th").forEach((th) => th.onclick = () => {
      const i = +th.dataset.i;
      dir = key === i ? -dir : cols[i][2] ? -1 : 1;
      key = i;
      draw();
    });
  };
  draw();
}

// Plot 공통: 축·격자는 물러나게, 글자는 본문 잉크로
export function plot(options) {
  const P = window.Plot;
  return P.plot({
    style: { fontFamily: "inherit", fontSize: "12px", color: color("text-secondary"), background: "transparent", overflow: "visible" },
    marginLeft: 50,
    ...options,
  });
}

export function mount(id, node) {
  const c = el(id);
  c.replaceChildren(node);
}

// 차트 다시 그리기: 창 크기·색 모드가 바뀌면
export function responsive(draw) {
  let w = 0;
  const go = () => {
    if (Math.abs(innerWidth - w) < 40) return;
    w = innerWidth;
    draw();
  };
  addEventListener("resize", () => requestAnimationFrame(go));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { w = 0; go(); });
  // 보는 쪽이 <html data-theme>로 밝기를 바꾸면 색을 다시 읽어 그린다
  const themeWatch = new MutationObserver(() => { w = 0; go(); });
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  go();
}

export const width = (id) => Math.max(320, el(id).clientWidth);

// 책 한 권 카드: pills는 [글] 목록
export function bookCard(title, author, pills = []) {
  return `<div class="book"><div class="ti">${esc(title)}</div><div class="au">${esc(author)}</div>
    <div class="meta">${pills.filter(Boolean).map((p) => `<span class="pill">${esc(p)}</span>`).join("")}</div></div>`;
}

// 단추 묶음(.seg): 고른 값을 onPick으로
export function seg(id, items, value, onPick) {
  const box = el(id);
  box.innerHTML = items.map(([k, t]) => `<button data-k="${esc(k)}" aria-pressed="${k === value}">${esc(t)}</button>`).join("");
  box.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    onPick(b.dataset.k);
  };
}

export const KDC = { 0: "총류", 1: "철학", 2: "종교", 3: "사회과학", 4: "자연과학", 5: "기술과학", 6: "예술", 7: "언어", 8: "문학", 9: "역사" };
// 배율(1이 평균) 색: 파랑(적음) — 회색 — 빨강(많음), 로그 대칭
export const ratioColor = () => ({ type: "log", domain: [0.5, 1, 2], range: [color("div-neg"), color("div-mid"), color("div-pos")], clamp: true });
export const seqColor = (max) => ({ type: "linear", domain: [0, max], range: [color("seq-1"), color("seq-9")] });
