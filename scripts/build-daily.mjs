// Upptime が残すコミット（🟥 ○○ is down / 🟩 ○○ is up）から、日ごとの停止時間（分）を集計して
// data/daily.json に書き出す。status.shudoseitokai.com の90日バーが読む。
// 使い方: node scripts/build-daily.mjs  （git の全履歴が必要）
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const DAYS = 90;
// サイト名を変えたとき、古い名前の履歴を新しい名前に引き継ぐ（古い名前: 新しい名前）
const ALIASES = { "生徒会公式ホームページ": "生徒会公式サイト" };
const JST_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const log = execFileSync("git", ["log", "--reverse", "--format=%cI%x09%s"], { encoding: "utf8", maxBuffer: 1 << 28 });
const events = [];
for (const line of log.split("\n")) {
  const [iso, ...rest] = line.split("\t");
  const subject = rest.join("\t");
  const down = subject.match(/^🟥 (.+?) is down/);
  const up = subject.match(/^🟩 (.+?) is (?:back )?up/);
  if (down) events.push({ site: ALIASES[down[1]] ?? down[1], at: Date.parse(iso), type: "down" });
  else if (up) events.push({ site: ALIASES[up[1]] ?? up[1], at: Date.parse(iso), type: "up" });
}

const names = [...readFileSync(".upptimerc.yml", "utf8").matchAll(/^\s*-\s*name:\s*(.+?)\s*$/gm)].map((m) => m[1]);
const now = Date.now();
const startOfJstDay = (ms) => Math.floor((ms + JST_MS) / DAY_MS) * DAY_MS - JST_MS;
const today = startOfJstDay(now);
const dayLabel = (ms) => new Date(ms + JST_MS).toISOString().slice(0, 10);

const sites = {};
for (const name of names) {
  const mine = events.filter((e) => e.site === name);
  if (!mine.length) continue;
  const dataStart = mine[0].at;
  const intervals = [];
  let downStart = null;
  for (const e of mine) {
    if (e.type === "down" && downStart === null) downStart = e.at;
    if (e.type === "up" && downStart !== null) {
      intervals.push([downStart, e.at]);
      downStart = null;
    }
  }
  if (downStart !== null) intervals.push([downStart, now]);

  const days = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const from = today - i * DAY_MS;
    const to = from + DAY_MS;
    if (to <= dataStart) {
      days.push({ d: dayLabel(from), down: null });
      continue;
    }
    let ms = 0;
    for (const [a, b] of intervals) ms += Math.max(0, Math.min(b, to) - Math.max(a, from));
    days.push({ d: dayLabel(from), down: Math.round(ms / 60000) });
  }
  sites[name] = days;
}

mkdirSync("data", { recursive: true });
writeFileSync("data/daily.json", JSON.stringify({ days: DAYS, sites }, null, 1) + "\n");
console.log(`data/daily.json: ${Object.keys(sites).length} site(s)`);
