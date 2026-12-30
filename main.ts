// Boost-x entry validator, boost-x-daily-20261229-2000.
// Window 2026-12-29T20:00Z .. 2026-12-30T20:00Z (03:00 WIB both ends).
import { readFileSync } from "node:fs";

export const OPENS = Date.parse("2026-12-29T20:00:00.000Z");
export const CLOSES = Date.parse("2026-12-30T20:00:00.000Z");
export const FLOOR = 2134386836470653401n;
export const MAX_POSTS = 4;
export const PLAY_CODE = /makefun-[a-z]+-[a-z]+-[a-z]+/;

export interface Reply {
  url: string;
  targetId: string;
  postedAtUtc: string;
  text: string;
  likedTarget: boolean;
}

export function parseStatusId(url: string): bigint | null {
  const m = url.match(/^https:\/\/x\.com\/skiwmp\/status\/(\d+)$/);
  return m ? BigInt(m[1]) : null;
}

export function validateReplies(replies: Reply[]): string[] {
  const problems: string[] = [];
  if (replies.length > MAX_POSTS) problems.push("too many replies");
  const targets = new Set<string>();
  for (const r of replies) {
    const id = parseStatusId(r.url);
    if (id === null) problems.push(`bad url ${r.url}`);
    else if (id <= FLOOR) problems.push(`reply ${id} at or below floor`);
    const t = BigInt(r.targetId);
    if (t <= FLOOR) problems.push(`target ${r.targetId} at or below floor`);
    if (targets.has(r.targetId)) problems.push(`duplicate target ${r.targetId}`);
    targets.add(r.targetId);
    const at = Date.parse(r.postedAtUtc);
    if (!(at > OPENS && at < CLOSES)) problems.push(`posted outside window ${r.postedAtUtc}`);
    if (!/make\.fun|@makefunai/.test(r.text)) problems.push("reply missing make.fun mention");
    if (!PLAY_CODE.test(r.text)) problems.push("reply missing play code");
    if (!r.likedTarget) problems.push(`target ${r.targetId} not liked`);
  }
  return problems;
}

function readJson(name: string): any {
  const base = process.env.MAKEFUN_BOT_DIR;
  const path = base ? `${base}/${name}` : new URL(`./${name}`, import.meta.url);
  return JSON.parse(readFileSync(path as any, "utf8"));
}

export function report(): string {
  const posts = readJson("POSTS.json");
  const entry = readJson("ENTRY.json");
  const problems = validateReplies(entry.replies ?? []);
  const urls = new Set((entry.replies ?? []).map((r: Reply) => r.url));
  for (const p of posts.posts ?? []) if (!urls.has(p)) problems.push(`POSTS entry missing detail ${p}`);
  return problems.length
    ? `INVALID: ${problems.join("; ")}`
    : `OK: ${posts.posts.length}/${MAX_POSTS} replies verified in window, targets unique, likes recorded`;
}

export function playCodes(replies: Reply[]): string[] {
  const found = new Set<string>();
  for (const r of replies) {
    const m = r.text.match(PLAY_CODE);
    if (m) found.add(m[0]);
  }
  return [...found].sort();
}

export function engagementReport(): string {
  const entry = readJson("ENTRY.json");
  const replies: Reply[] = entry.replies ?? [];
  const liked = replies.filter((r) => r.likedTarget).length;
  const lines = replies.map(
    (r) => `${r.url} -> target ${r.targetId} at ${r.postedAtUtc} liked=${r.likedTarget}`,
  );
  return [
    `engagement: ${replies.length} replies, ${liked} targets liked`,
    `likes user-confirmed, independently verified: ${entry.likesIndependentlyVerified === true}`,
    `play codes: ${playCodes(replies).join(", ")}`,
    ...lines,
  ].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(report());
  console.log(engagementReport());
}
