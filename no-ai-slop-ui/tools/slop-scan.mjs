#!/usr/bin/env node
// AI スロップの癖のうち、ツールで検出しやすいものを行番号つきで出す。
// 使い方: node slop-scan.mjs <ファイルかフォルダ> [...]
// 見つかったものは「直すべき候補」で、すべてが誤りではない。
// 終了コード: 候補が無ければ 0、あれば 1、引数の誤りは 2。

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";

const EXTENSIONS = new Set([
  ".html", ".htm", ".css", ".scss", ".js", ".mjs", ".cjs", ".jsx",
  ".ts", ".tsx", ".vue", ".svelte", ".astro",
]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "out", "coverage", "vendor"]);

const rules = [
  {
    id: "old-rgba",
    message: "古い色の書き方。rgb(0 0 0 / 50%) の形にする",
    test: (line) => /\b(rgba|hsla)\(\s*[\d.]+%?\s*,/i.test(line) || /\b(rgb|hsl)\(\s*[\d.]+%?\s*,/i.test(line),
  },
  {
    id: "media-1px-gap",
    message: "max-width / min-width のメディアクエリー。(width <= 600px) / (width > 600px) の範囲の書き方にする（1pxずらしは隙間ができる）",
    test: (line) => /@media[^{]*\((max|min)-width\s*:/i.test(line),
  },
  {
    id: "div-dialog",
    message: "role=\"dialog\" の自作モーダル。<dialog> と command / commandfor を使う",
    test: (line) => /role\s*=\s*["']?(alert)?dialog/i.test(line),
  },
  {
    id: "aria-modal",
    message: "aria-modal。<dialog> を showModal で開けば要らない",
    test: (line) => /aria-modal/i.test(line),
  },
  {
    id: "nav-aria-label",
    message: "nav に aria-label。ページに nav が1つなら要らない（読み上げが重なる）",
    test: (line) => /<nav\b[^>]*aria-label/i.test(line),
  },
  {
    id: "role-group",
    message: "role=\"group\"。<fieldset> と <legend> で書けないか",
    test: (line) => /role\s*=\s*["']?group\b/i.test(line),
  },
  {
    id: "role-button",
    message: "role=\"button\"。<button> を使う",
    test: (line) => /role\s*=\s*["']?button\b/i.test(line),
  },
  {
    id: "typeof-css",
    message: "typeof CSS の確認。CSS.supports(...) だけでよい",
    test: (line) => /typeof\s+CSS\b/.test(line),
  },
  {
    id: "feature-check",
    message: "現在のブラウザに必ずある機能の存在チェック。チェックせずにそのまま使う",
    test: (line) =>
      /["'](ResizeObserver|IntersectionObserver|MutationObserver|fetch|Promise|requestAnimationFrame|matchMedia)["']\s+in\s+window/.test(line) ||
      /typeof\s+(window\.)?(ResizeObserver|IntersectionObserver|MutationObserver|fetch|Promise|requestAnimationFrame)\s*[!=]==?\s*["']undefined["']/.test(line),
  },
  {
    id: "scroll-listener",
    message: "scroll イベントの JS。スクロール連動のアニメーションなら animation-timeline: scroll() / view() で書けないか",
    test: (line) => /addEventListener\(\s*["']scroll["']/.test(line) || /\bonscroll\s*=/.test(line),
  },
  {
    id: "purple-gradient",
    message: "紫系のグラデーション。題材から決めた色か",
    test: (line) => {
      if (!/gradient\(/i.test(line)) return false;
      if (/\b(purple|violet|indigo|blueviolet|mediumpurple|rebeccapurple)\b/i.test(line)) return true;
      // よく出る紫・藍の色の値
      return /#(667eea|764ba2|8b5cf6|7c3aed|6d28d9|a855f7|9333ea|6366f1|4f46e5|c084fc|a78bfa|818cf8)\b/i.test(line);
    },
  },
  {
    id: "backdrop-blur",
    message: "すりガラス（backdrop-filter: blur）。理由のある使い方か",
    test: (line) => /backdrop-filter\s*:\s*blur/i.test(line),
  },
  {
    id: "one-side-border",
    message: "片側だけの太い枠線。角丸と組み合わせていないか、状態を表しているか",
    test: (line) => /border-(left|right|inline-start|inline-end)\s*:\s*([3-9]|\d{2,})px\s+solid/i.test(line),
  },
  {
    id: "wide-letter-spacing",
    message: "広い字間。日本語の本文は 0、見出しでも 0.05em 程度まで",
    test: (line) => {
      const m = line.match(/letter-spacing\s*:\s*([\d.]+)(em|rem|px)/i);
      if (!m) return false;
      const v = parseFloat(m[1]);
      return m[2].toLowerCase() === "px" ? v >= 2 : v > 0.05;
    },
  },
  {
    id: "uppercase",
    message: "text-transform: uppercase。英字の大文字のラベルを見出しの上に付けていないか",
    test: (line) => /text-transform\s*:\s*uppercase/i.test(line),
  },
  {
    id: "fine-number",
    message: "細かすぎる数値。体感に差が無ければ丸める（0.31s → 0.3s、scale(1.078) → 1.1）",
    test: (line) =>
      /(?<![\w.])\d*\.\d{2,}s\b/.test(line.replace(/(?<![\w.])\d*\.\d5s\b/g, "")) ||
      /scale\(\s*\d*\.\d{3,}/.test(line),
  },
  {
    id: "emoji",
    message: "絵文字。見出し・一覧・ボタンに付けていないか",
    test: (line) => /\p{Extended_Pictographic}/u.test(line) && !/^\s*(\/\/|\/\*|\*|<!--)/.test(line),
  },
  {
    id: "poem-copy",
    message: "「〜を、〜。」のような読点で間を作るコピー。言い切る普通の文にできないか",
    test: (line) => />\s*[^<>]{1,20}[をにへ]、[^<>、。]{1,20}[をに]?。\s*</.test(line),
  },
];

function collect(path, out) {
  let st;
  try {
    st = statSync(path);
  } catch {
    console.error(`読めません: ${path}`);
    return;
  }
  if (st.isDirectory()) {
    for (const name of readdirSync(path)) {
      if (SKIP_DIRS.has(name)) continue;
      collect(join(path, name), out);
    }
  } else if (EXTENSIONS.has(extname(path).toLowerCase())) {
    out.push(path);
  }
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
  console.log("使い方: node slop-scan.mjs <ファイルかフォルダ> [...]");
  process.exit(args.length === 0 ? 2 : 0);
}

const files = [];
for (const a of args) collect(a, files);

let total = 0;
const counts = new Map();
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const rule of rules) {
      if (rule.test(line)) {
        total++;
        counts.set(rule.id, (counts.get(rule.id) ?? 0) + 1);
        const snippet = line.trim().slice(0, 100);
        console.log(`${relative(process.cwd(), file) || file}:${i + 1}  [${rule.id}] ${rule.message}\n    ${snippet}`);
      }
    }
  });
}

console.log("");
if (total === 0) {
  console.log(`${files.length} 個のファイルで、ツールで検出できる癖は見つかりませんでした（見た目と文章は点検表で確かめてください）。`);
  process.exit(0);
}
console.log(`${files.length} 個のファイルで ${total} 件の候補:`);
for (const [id, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${n}`);
process.exit(1);
