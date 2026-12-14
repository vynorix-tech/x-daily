#!/usr/bin/env node
// Build a mobile page for the day's X queue.
// Usage: node build.mjs /downloads/x-queue-2026-12-15.md [out.html]
import fs from 'node:fs';
import path from 'node:path';

const [, , inPath, outArg] = process.argv;
if (!inPath) {
  console.error('usage: node build.mjs <queue.md> [out.html]');
  process.exit(1);
}
const raw = fs.readFileSync(inPath, 'utf8').replace(/\r\n/g, '\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stripFences = (s) => s.replace(/^\s*```[a-z]*\s*$/gim, '').trim();

const lines = raw.split('\n');
let title = '';
let rule = '';
for (const line of lines) {
  if (!title && /^#\s+/.test(line)) title = line.replace(/^#\s+/, '').trim();
  if (!rule && /^RULE:/i.test(line)) rule = line.replace(/^RULE:\s*/i, '').trim();
}

const blocks = raw.split(/^##\s+/m).slice(1).map((chunk) => {
  const [head, ...rest] = chunk.split('\n');
  const body = rest.join('\n');
  const m = head.match(/^(POST|REPLY)\s*(\d+)\s*[—\-–]\s*(.+)$/i);
  if (!m) return null;
  const kind = m[1].toUpperCase();
  const n = m[2];
  const label = m[3].trim();
  let topic = '', url = '';
  const kept = [];
  for (const line of body.split('\n')) {
    const t = line.match(/^TOPIC:\s*(.*)$/i);
    const u = line.match(/^URL:\s*(.*)$/i);
    if (t) { topic = t[1].trim(); continue; }
    if (u) { url = u[1].trim(); continue; }
    if (/^SOURCE:/i.test(line)) continue;
    kept.push(line);
  }
  return { kind, n, label, topic, url, text: stripFences(kept.join('\n')) };
}).filter(Boolean);

const dateFromName = (p) => {
  const m = path.basename(p).match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : 'today';
};
const outPath = outArg || path.join(path.dirname(inPath) === '/downloads' ? '/downloads/x-daily' : path.dirname(inPath), `index-${dateFromName(inPath)}.html`);

const posts = blocks.filter((b) => b.kind === 'POST');
const replies = blocks.filter((b) => b.kind === 'REPLY');

const postHtml = posts.map((p, i) => {
  const id = `post-${i + 1}`;
  return `<div class="item">
  <p class="label"><b>Post ${p.n}</b> · ${esc(p.label)}</p>
  <p class="text" id="${id}">${esc(p.text)}</p>
  <button class="copy" data-for="${id}">Copy post</button>
</div>`;
}).join('\n');

const replyHtml = replies.map((r, i) => {
  const id = `reply-${i + 1}`;
  const handle = r.label.startsWith('@') ? r.label : `@${r.label}`;
  const hasUrl = r.url && !/^(none|unknown|n\/a|-)$/i.test(r.url);
  const link = hasUrl
    ? `<p class="meta"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a></p>`
    : `<p class="meta"><span class="unknown"><b>Post to find at paste time</b> — open ${esc(handle)} and use the newest post on this topic.</span></p>`;
  const topic = r.topic ? `<p class="label"><b>Reply ${r.n}</b> · ${esc(handle)} · ${esc(r.topic)}</p>`
                        : `<p class="label"><b>Reply ${r.n}</b> · ${esc(handle)}</p>`;
  return `<div class="item">
  ${topic}
  ${link}
  <p class="text" id="${id}">${esc(r.text)}</p>
  <button class="copy" data-for="${id}">Copy reply</button>
</div>`;
}).join('\n');

const body = [
  posts.length ? `<h2 class="section">Posts (${posts.length})</h2>\n${postHtml}` : '',
  replies.length ? `<h2 class="section">Replies (${replies.length})</h2>\n${replyHtml}` : '',
].filter(Boolean).join('\n');

const tpl = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'template.html'), 'utf8');
const cleanTitle = (title || '').replace(/^x\s*queue\s*[\u2014\u2013-]\s*/i, '').trim() || title || 'X queue';
const html = tpl
  .replace(/\{\{DATE\}\}/g, esc(cleanTitle))
  .replace(/\{\{RULE\}\}/g, esc(rule || 'One specific line. No pitch, no link.'))
  .replace(/\{\{BODY\}\}/g, body);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`wrote ${outPath} — ${posts.length} posts, ${replies.length} replies`);
