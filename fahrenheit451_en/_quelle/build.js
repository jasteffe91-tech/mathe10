// Fahrenheit 451 – Teaching Materials for English Classes (EFL)
// Builds from inhalt/*.md: Word (word/), PDF (pdf/), complete edition, ZIPs and index.html.
// Run: node build.js   (needs: npm package "docx", LibreOffice, pdfunite, zip)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = require('docx');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(__dirname, 'inhalt');
const W_DIR = path.join(ROOT, 'word');
const P_DIR = path.join(ROOT, 'pdf');

const KAT = [
  { key: 'L', nr: 0, name: "Teacher's Guide", ordner: '0_Teacher', art: "Teacher's guide" },
  { key: 'K', nr: 1, name: 'Reading Sections', ordner: '1_Reading_Sections', art: 'Worksheet' },
  { key: 'F', nr: 2, name: 'Characters', ordner: '2_Characters', art: 'Worksheet' },
  { key: 'T', nr: 3, name: 'Themes & Motifs', ordner: '3_Themes_Motifs', art: 'Worksheet' },
  { key: 'S', nr: 4, name: 'Genre, Language & Context', ordner: '4_Genre_Language_Context', art: 'Worksheet' },
  { key: 'M', nr: 5, name: 'Methods & Projects', ordner: '5_Methods_Projects', art: 'Worksheet' },
  { key: 'P', nr: 6, name: 'Assessment', ordner: '6_Assessment', art: 'Test' },
];
const katOf = id => KAT.find(k => k.key === id[0]);

// ---------- Farben & Maße ----------
const C = { ember: 'B3261E', ink: '231F1C', grey: '6B6560', line: 'BFB8B2', head: 'F7E1DD' };
const BOX = {
  info: { fill: 'EDF2F6', bar: '3C6E91', label: 'Info' },
  tipp: { fill: 'EAF3EA', bar: '2E7D32', label: 'Tip' },
  merke: { fill: 'FFF5D9', bar: 'C9A227', label: 'Remember' },
  achtung: { fill: 'FCEBE8', bar: 'B3261E', label: 'Note' },
  material: { fill: 'F3F1EE', bar: '6B6560', label: 'Material' },
  erwartung: { fill: 'F1EEF8', bar: '5B4B8A', label: 'Expectation horizon' },
  hilfe: { fill: 'EEF6F6', bar: '2F7F7A', label: 'Language support' },
};
const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1134;
const CW = PAGE_W - 2 * MARGIN; // 9638 DXA Inhaltsbreite
const FONT = 'Calibri';

// ---------- Parser ----------
function parseFile(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  const m = txt.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Kein Kopf in ' + file);
  const meta = {};
  for (const l of m[1].split('\n')) {
    const k = l.match(/^(\w+):\s*(.*)$/);
    if (k) meta[k[1]] = k[2].trim();
  }
  const parts = m[2].split(/^=== (?:LÖSUNG|KEY) ===\s*$/m);
  return { meta, ab: parseBlocks(parts[0]), loes: parts[1] ? parseBlocks(parts[1]) : null };
}

function parseBlocks(src) {
  const L = src.split('\n');
  const out = [];
  let i = 0;
  const isStart = l => /^(#{1,3}\s|\?\?|:::|\[\[|\||\s*[-*]\s|\d+\.\s|>\s?)/.test(l);
  while (i < L.length) {
    const line = L[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if ((m = line.match(/^:::(\w+)\s*(.*)$/))) {
      const inner = []; i++;
      let depth = 0;
      while (i < L.length) {
        if (/^:::\w/.test(L[i])) depth++;
        else if (/^:::\s*$/.test(L[i])) { if (depth === 0) break; depth--; }
        inner.push(L[i]); i++;
      }
      i++;
      out.push({ t: 'box', kind: m[1], title: m[2], blocks: parseBlocks(inner.join('\n')) });
      continue;
    }
    if ((m = line.match(/^(#{2,3})\s+(.*)$/))) { out.push({ t: 'h', lvl: m[1].length, text: m[2] }); i++; continue; }
    if ((m = line.match(/^\?\?(\*?)\s*(?:\[([^\]]+)\])?\s*(.*)$/))) {
      out.push({ t: 'task', star: !!m[1], afb: m[2] || '', text: m[3] }); i++; continue;
    }
    if ((m = line.match(/^\[\[linien (\d+)\]\]/))) { out.push({ t: 'lines', n: +m[1] }); i++; continue; }
    if ((m = line.match(/^\[\[kasten (\d+)(?:\s+(.*))?\]\]/))) { out.push({ t: 'frame', n: +m[1], label: (m[2] || '').trim() }); i++; continue; }
    if (/^\[\[umbruch\]\]/.test(line)) { out.push({ t: 'pb' }); i++; continue; }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < L.length && L[i].startsWith('|')) {
        if (!(/^\|[\s:|-]+\|\s*$/.test(L[i]) && L[i].includes('-'))) {
          rows.push(L[i].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()));
        }
        i++;
      }
      const noHead = rows.length > 1 && rows[0].every(c => !c);
      out.push({ t: 'table', rows: noHead ? rows.slice(1) : rows, noHead });
      continue;
    }
    if (/^\s*[-*]\s/.test(line)) {
      const items = [];
      while (i < L.length && /^\s*[-*]\s/.test(L[i])) {
        const mm = L[i].match(/^(\s*)[-*]\s+(.*)$/);
        items.push({ lvl: mm[1].length >= 2 ? 1 : 0, text: mm[2] }); i++;
      }
      out.push({ t: 'ul', items });
      continue;
    }
    if (/^\d+\.\s/.test(line)) {
      const items = [];
      while (i < L.length && /^\d+\.\s/.test(L[i])) { items.push(L[i].replace(/^\d+\.\s+/, '')); i++; }
      out.push({ t: 'ol', items });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const q = [];
      while (i < L.length && /^>\s?/.test(L[i])) { q.push(L[i].replace(/^>\s?/, '')); i++; }
      out.push({ t: 'quote', paras: q.join('\n').split(/\n\s*\n/).map(s => s.replace(/\n/g, ' ')) });
      continue;
    }
    const p = [];
    while (i < L.length && L[i].trim() && !(p.length && isStart(L[i]))) { p.push(L[i].trim()); i++; }
    out.push({ t: 'p', text: p.join(' ') });
  }
  return out;
}

// Inline: **fett**, *kursiv*
function inl(text) {
  const out = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ s: text.slice(last, m.index) });
    if (m[2] !== undefined) out.push({ s: m[2], b: true });
    else out.push({ s: m[3], i: true });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ s: text.slice(last) });
  return out;
}

// ---------- DOCX ----------
const run = (o, extra = {}) => new D.TextRun({ text: o.s, bold: o.b || extra.bold, italics: o.i || extra.italics, color: extra.color, size: extra.size, font: FONT });
const runs = (text, extra) => inl(text).map(o => run(o, extra));
const NONE = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };

let olCounter = 0;
function docxBlocks(blocks, ctx, width = CW) {
  const out = [];
  for (const b of blocks) {
    switch (b.t) {
      case 'h':
        out.push(new D.Paragraph({ heading: b.lvl === 2 ? D.HeadingLevel.HEADING_2 : D.HeadingLevel.HEADING_3, children: runs(b.text) }));
        break;
      case 'p': {
        const kids = [];
        b.text.split(/<br>/).forEach((seg, k) => { if (k) kids.push(new D.TextRun({ break: 1 })); kids.push(...runs(seg)); });
        out.push(new D.Paragraph({ children: kids }));
        break;
      }
      case 'task': {
        const label = b.star ? 'Extra' : `Task ${++ctx.task}`;
        const kids = [new D.TextRun({ text: label, bold: true, color: C.ember, font: FONT }), new D.TextRun({ children: [new D.Tab()] }), ...runs(b.text)];
        if (b.afb) kids.push(new D.TextRun({ text: `  [${b.afb.startsWith('AFB') ? b.afb : 'AFB ' + b.afb}]`, color: C.grey, size: 18, font: FONT }));
        out.push(new D.Paragraph({
          spacing: { before: 200, after: 80 }, keepNext: true,
          indent: { left: 1100, hanging: 1100 }, tabStops: [{ type: D.TabStopType.LEFT, position: 1100 }],
          children: kids,
        }));
        break;
      }
      case 'ul':
        for (const it of b.items) out.push(new D.Paragraph({ numbering: { reference: 'bul', level: it.lvl }, spacing: { after: 40 }, children: runs(it.text) }));
        break;
      case 'ol': {
        const inst = ++olCounter;
        for (const it of b.items) out.push(new D.Paragraph({ numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 40 }, children: runs(it) }));
        break;
      }
      case 'quote':
        for (const q of b.paras) out.push(new D.Paragraph({
          indent: { left: 400 }, spacing: { before: 60, after: 60 },
          border: { left: { style: D.BorderStyle.SINGLE, size: 12, color: C.line, space: 10 } },
          children: runs(q, { italics: true, color: '3D3833' }),
        }));
        break;
      case 'lines': {
        const rows = [];
        for (let k = 0; k < b.n; k++) rows.push(new D.TableRow({
          height: { value: 450, rule: D.HeightRule.EXACT },
          children: [new D.TableCell({ width: { size: width, type: D.WidthType.DXA }, borders: { top: NONE, left: NONE, right: NONE, bottom: { style: D.BorderStyle.DOTTED, size: 6, color: '9E968F' } }, children: [new D.Paragraph('')] })],
        }));
        out.push(new D.Table({ width: { size: width, type: D.WidthType.DXA }, columnWidths: [width], borders: NOB, rows }));
        out.push(new D.Paragraph({ spacing: { after: 60 }, children: [] }));
        break;
      }
      case 'frame':
        out.push(new D.Table({
          width: { size: width, type: D.WidthType.DXA }, columnWidths: [width],
          rows: [new D.TableRow({
            height: { value: b.n * 450, rule: D.HeightRule.ATLEAST },
            children: [new D.TableCell({
              width: { size: width, type: D.WidthType.DXA },
              borders: { top: { style: D.BorderStyle.SINGLE, size: 6, color: C.line }, bottom: { style: D.BorderStyle.SINGLE, size: 6, color: C.line }, left: { style: D.BorderStyle.SINGLE, size: 6, color: C.line }, right: { style: D.BorderStyle.SINGLE, size: 6, color: C.line } },
              children: [new D.Paragraph({ children: b.label ? [new D.TextRun({ text: b.label, color: C.grey, size: 18, italics: true, font: FONT })] : [] })],
            })],
          })],
        }));
        out.push(new D.Paragraph({ spacing: { after: 60 }, children: [] }));
        break;
      case 'pb':
        out.push(new D.Paragraph({ children: [new D.PageBreak()] }));
        break;
      case 'table':
        out.push(docxTable(b.rows, width, b.noHead));
        out.push(new D.Paragraph({ spacing: { after: 60 }, children: [] }));
        break;
      case 'box': {
        const st = BOX[b.kind] || BOX.info;
        const inner = width - 400;
        const kids = [];
        const title = b.title || st.label;
        kids.push(new D.Paragraph({ spacing: { after: 60 }, keepNext: true, children: [new D.TextRun({ text: title, bold: true, color: st.bar, font: FONT })] }));
        kids.push(...docxBlocks(b.blocks, ctx, inner));
        out.push(new D.Table({
          width: { size: width, type: D.WidthType.DXA }, columnWidths: [width],
          rows: [new D.TableRow({
            cantSplit: false,
            children: [new D.TableCell({
              width: { size: width, type: D.WidthType.DXA },
              shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: st.fill },
              margins: { top: 120, bottom: 120, left: 200, right: 200 },
              borders: { top: NONE, bottom: NONE, right: NONE, left: { style: D.BorderStyle.SINGLE, size: 24, color: st.bar } },
              children: kids,
            })],
          })],
        }));
        out.push(new D.Paragraph({ spacing: { after: 80 }, children: [] }));
        break;
      }
    }
  }
  return out;
}

function colWeights(rows) {
  const n = Math.max(...rows.map(r => r.length));
  const w = [];
  for (let c = 0; c < n; c++) {
    let mx = 0, sum = 0, cnt = 0;
    for (const r of rows) { const l = (r[c] || '').replace(/\*/g, '').length; mx = Math.max(mx, l); sum += l; cnt++; }
    const avg = sum / cnt;
    w.push(mx <= 5 ? mx + 3 : Math.min(60, Math.max(9, (avg * 0.6 + Math.min(mx, 40) * 0.4)) + 4));
  }
  return w;
}

function docxTable(rows, width, noHead) {
  const n = Math.max(...rows.map(r => r.length));
  const wts = colWeights(rows);
  const tot = wts.reduce((a, b) => a + b, 0);
  const cols = wts.map(x => Math.floor(width * x / tot));
  cols[cols.length - 1] += width - cols.reduce((a, b) => a + b, 0);
  // Mindestbreite: das längste Wort einer Spalte darf nicht umbrechen
  const minW = [];
  for (let c = 0; c < cols.length; c++) {
    let lw = 0;
    for (const r of rows) for (const w of (r[c] || '').replace(/[*_]/g, '').split(/\s+/)) lw = Math.max(lw, w.length);
    minW.push(Math.min(Math.floor(width / cols.length), lw * 115 + 260));
  }
  for (let c = 0; c < cols.length; c++) {
    while (cols[c] < minW[c]) {
      let donor = -1;
      for (let d = 0; d < cols.length; d++) if (d !== c && cols[d] - 40 >= minW[d] && (donor < 0 || cols[d] > cols[donor])) donor = d;
      if (donor < 0) break;
      const t = Math.min(40, minW[c] - cols[c]); cols[c] += t; cols[donor] -= t;
    }
  }
  const bd = { style: D.BorderStyle.SINGLE, size: 4, color: C.line };
  const borders = { top: bd, bottom: bd, left: bd, right: bd };
  const trs = rows.map((r, ri) => {
    const head = ri === 0 && !noHead;
    const hasEmpty = !head && r.some((c, ci) => ci > 0 && !c) || (!head && r.every(c => !c));
    return new D.TableRow({
      tableHeader: head,
      height: hasEmpty ? { value: 1000, rule: D.HeightRule.ATLEAST } : undefined,
      children: Array.from({ length: n }, (_, ci) => new D.TableCell({
        width: { size: cols[ci], type: D.WidthType.DXA },
        borders,
        shading: head ? { type: D.ShadingType.CLEAR, color: 'auto', fill: C.head } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: (r[ci] || '').split(/<br>/).map(seg => new D.Paragraph({ spacing: { after: 20 }, children: runs(seg, head ? { bold: true } : {}) })),
      })),
    });
  });
  return new D.Table({ width: { size: width, type: D.WidthType.DXA }, columnWidths: cols, rows: trs });
}

function nameRow() {
  const cells = [['Name:', 900, 0], ['', 4300, 1], ['Class/Course:', 1300, 0], ['', 1100, 1], ['Date:', 900, 0], ['', 1138, 1]];
  return new D.Table({
    width: { size: CW, type: D.WidthType.DXA }, columnWidths: cells.map(c => c[1]), borders: NOB,
    rows: [new D.TableRow({
      height: { value: 440, rule: D.HeightRule.ATLEAST },
      children: cells.map(([t, w, line]) => new D.TableCell({
        width: { size: w, type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.BOTTOM,
        borders: { top: NONE, left: NONE, right: NONE, bottom: line ? { style: D.BorderStyle.SINGLE, size: 4, color: '7A726B' } : NONE },
        children: [new D.Paragraph({ spacing: { after: 0 }, children: [new D.TextRun({ text: t, size: 19, color: C.grey, font: FONT })] })],
      })),
    })],
  });
}

function makeDocx(meta, blocks, variant) {
  // variant: 'ab' (Schülerblatt), 'loes' (Lösung), 'lk' (Lehrkraft-Text)
  const kat = katOf(meta.id);
  const ctx = { task: 0 };
  const kids = [];
  let kicker;
  if (variant === 'loes') kicker = `Answer key & expectation horizon · ${meta.id} · for teachers only`;
  else if (variant === 'lk') kicker = `Teacher's guide · ${meta.id}`;
  else kicker = `${kat.art} · ${kat.name} · ${meta.id}`;
  if (variant === 'ab') kids.push(nameRow(), new D.Paragraph({ spacing: { after: 120 }, children: [] }));
  if (variant === 'loes') {
    kids.push(new D.Paragraph({
      shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: '5B4B8A' }, spacing: { after: 160 },
      children: [new D.TextRun({ text: '  ' + kicker, bold: true, color: 'FFFFFF', size: 19, font: FONT })],
    }));
  } else {
    kids.push(new D.Paragraph({ spacing: { after: 40 }, children: [new D.TextRun({ text: kicker, bold: true, color: C.ember, size: 18, font: FONT })] }));
  }
  kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: runs(meta.titel) }));
  const metaBits = [];
  if (meta.niveau) metaBits.push(`Level: ${meta.niveau}`);
  if (meta.zeit) metaBits.push(`Time: ${meta.zeit}`);
  if (meta.text) metaBits.push(`Text: ${meta.text}`);
  if (metaBits.length) kids.push(new D.Paragraph({
    spacing: { after: 200 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: C.ember, space: 6 } },
    children: [new D.TextRun({ text: metaBits.join('   |   '), size: 18, color: C.grey, font: FONT })],
  }));
  kids.push(...docxBlocks(blocks, ctx));

  const header = new D.Header({
    children: [new D.Paragraph({
      style: 'Header', tabStops: [{ type: D.TabStopType.RIGHT, position: CW }],
      border: { bottom: { style: D.BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } },
      children: [
        new D.TextRun({ text: 'Fahrenheit 451 · Teaching Materials (English)', size: 16, color: C.grey, font: FONT }),
        new D.TextRun({ children: [new D.Tab(), `${meta.id} · ${variant === 'loes' ? 'Answer key' : kat.name}`], size: 16, color: C.grey, font: FONT }),
      ],
    })],
  });
  const footer = new D.Footer({
    children: [new D.Paragraph({
      style: 'Footer', alignment: D.AlignmentType.CENTER,
      children: [new D.TextRun({ text: 'Page ', size: 16, color: C.grey, font: FONT }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 16, color: C.grey, font: FONT }), new D.TextRun({ text: ' of ', size: 16, color: C.grey, font: FONT }), new D.TextRun({ children: [D.PageNumber.TOTAL_PAGES], size: 16, color: C.grey, font: FONT })],
    })],
  });

  return new D.Document({
    creator: 'Fahrenheit 451 Teaching Materials',
    title: `${meta.id} ${meta.titel}${variant === 'loes' ? ' – Answer key' : ''}`,
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: C.ink, language: { value: 'en-GB' } }, paragraph: { spacing: { after: 100, line: 276, lineRule: D.LineRuleType.AUTO } } } },
      paragraphStyles: [
        { id: 'Footer', name: 'footer', basedOn: 'Normal', run: { font: FONT, size: 16, color: C.grey }, paragraph: { spacing: { after: 0 } } },
        { id: 'Header', name: 'header', basedOn: 'Normal', run: { font: FONT, size: 16, color: C.grey }, paragraph: { spacing: { after: 0 } } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 38, bold: true, color: C.ink }, paragraph: { spacing: { before: 0, after: 80 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 27, bold: true, color: C.ember }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: C.ink }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: {
      config: [
        { reference: 'bul', levels: [
          { level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } },
          { level: 1, format: D.LevelFormat.BULLET, text: '–', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } },
        ] },
        { reference: 'num', levels: [
          { level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 440, hanging: 340 } } } },
        ] },
      ],
    },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN, header: 560, footer: 560 } } },
      headers: { default: header }, footers: { default: footer },
      children: kids,
    }],
  });
}

// ---------- HTML-Rendering der Blätter ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hInl = t => inl(t).map(o => o.b ? `<strong>${esc(o.s)}</strong>` : o.i ? `<em>${esc(o.s)}</em>` : esc(o.s)).join('');
function htmlBlocks(blocks, ctx) {
  let h = '';
  for (const b of blocks) {
    switch (b.t) {
      case 'h': h += `<h${b.lvl + 1}>${hInl(b.text)}</h${b.lvl + 1}>`; break;
      case 'p': h += `<p>${b.text.split('<br>').map(hInl).join('<br>')}</p>`; break;
      case 'task': {
        const label = b.star ? 'Extra' : `Task ${++ctx.task}`;
        h += `<p class="task"><b>${label}</b><span>${hInl(b.text)}${b.afb ? ` <i class="afb">${esc(b.afb.startsWith('AFB') ? b.afb : 'AFB ' + b.afb)}</i>` : ''}</span></p>`;
        break;
      }
      case 'ul': {
        h += '<ul>';
        let open = false;
        b.items.forEach((it, k) => {
          if (it.lvl === 1 && !open) { h += '<ul>'; open = true; }
          if (it.lvl === 0 && open) { h += '</ul>'; open = false; }
          h += `<li>${hInl(it.text)}</li>`;
          if (k === b.items.length - 1 && open) h += '</ul>';
        });
        h += '</ul>';
        break;
      }
      case 'ol': h += '<ol>' + b.items.map(x => `<li>${hInl(x)}</li>`).join('') + '</ol>'; break;
      case 'quote': h += '<blockquote>' + b.paras.map(p => `<p>${hInl(p)}</p>`).join('') + '</blockquote>'; break;
      case 'lines': h += `<div class="lines" style="--n:${b.n}"></div>`; break;
      case 'frame': h += `<div class="frame" style="--n:${b.n}">${b.label ? `<span>${esc(b.label)}</span>` : ''}</div>`; break;
      case 'pb': h += '<hr class="pb">'; break;
      case 'table':
        h += '<div class="tw"><table>' + b.rows.map((r, ri) => '<tr>' + r.map(c => ri === 0 && !b.noHead ? `<th>${c.split('<br>').map(hInl).join('<br>')}</th>` : `<td${c ? '' : ' class="blank"'}>${c.split('<br>').map(hInl).join('<br>')}</td>`).join('') + '</tr>').join('') + '</table></div>';
        break;
      case 'box': {
        const st = BOX[b.kind] || BOX.info;
        h += `<aside class="box ${esc(b.kind)}"><b class="bt">${esc(b.title || st.label)}</b>${htmlBlocks(b.blocks, ctx)}</aside>`;
        break;
      }
    }
  }
  return h;
}

// ---------- Hauptlauf ----------
function slug(s) {
  return s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function main() {
  const files = fs.readdirSync(SRC).filter(f => f.endsWith('.md')).sort((a, b) => {
    const ka = katOf(a).nr, kb = katOf(b).nr;
    return ka - kb || a.localeCompare(b);
  });
  for (const d of [W_DIR, P_DIR]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
  const items = [];
  for (const f of files) {
    const { meta, ab, loes } = parseFile(path.join(SRC, f));
    const kat = katOf(meta.id);
    const base = `${meta.id}_${slug(meta.datei || meta.titel)}`;
    const sub = kat.ordner;
    fs.mkdirSync(path.join(W_DIR, sub), { recursive: true });
    fs.mkdirSync(path.join(P_DIR, sub), { recursive: true });
    const variantA = kat.key === 'L' ? 'lk' : 'ab';
    const nameA = variantA === 'lk' ? base : `${base}_Worksheet`;
    const it = { id: meta.id, kat: kat.key, titel: meta.titel, kurz: meta.kurz || '', niveau: meta.niveau || '', zeit: meta.zeit || '', text: meta.text || '' };
    const bufA = await D.Packer.toBuffer(makeDocx(meta, ab, variantA));
    fs.writeFileSync(path.join(W_DIR, sub, nameA + '.docx'), bufA);
    it.a = { docx: `word/${sub}/${nameA}.docx`, pdf: `pdf/${sub}/${nameA}.pdf`, html: htmlBlocks(ab, { task: 0 }) };
    if (loes) {
      const nameL = `${base}_Key`;
      const bufL = await D.Packer.toBuffer(makeDocx(meta, loes, 'loes'));
      fs.writeFileSync(path.join(W_DIR, sub, nameL + '.docx'), bufL);
      it.l = { docx: `word/${sub}/${nameL}.docx`, pdf: `pdf/${sub}/${nameL}.pdf`, html: htmlBlocks(loes, { task: 0 }) };
    }
    items.push(it);
    process.stdout.write('.');
  }
  console.log(`\n${items.length} Materialien als Word erzeugt.`);

  // Inhaltsverzeichnis für den Gesamtband
  await makeToc(items);

  // Ordner-Einträge aus den DOCX-Archiven entfernen (Word über Cloud-Dienste lehnt sie teils ab)
  const allDocx = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.docx')) allDocx.push(p); } })(W_DIR);
  for (const f of allDocx) { try { execFileSync('zip', ['-dq', f, '*/'], { stdio: 'ignore' }); } catch (e) { /* nichts zu löschen */ } }

  if (!process.argv.includes('--nopdf')) {
    for (const k of KAT) {
      const dir = path.join(W_DIR, k.ordner);
      if (!fs.existsSync(dir)) continue;
      const docs = fs.readdirSync(dir).filter(f => f.endsWith('.docx')).map(f => path.join(dir, f));
      execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', path.join(P_DIR, k.ordner), ...docs], { stdio: 'ignore' });
      console.log('PDF:', k.ordner, docs.length);
    }
    execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', P_DIR, path.join(W_DIR, '00_Contents.docx')], { stdio: 'ignore' });
    // Gesamtband: Verzeichnis + alle Blätter (Arbeitsblatt, dann Lösung)
    const order = [path.join(P_DIR, '00_Contents.pdf')];
    for (const it of items) { order.push(path.join(ROOT, it.a.pdf)); if (it.l) order.push(path.join(ROOT, it.l.pdf)); }
    const schueler = items.filter(it => it.kat !== 'L').map(it => path.join(ROOT, it.a.pdf));
    execFileSync('pdfunite', [...order, path.join(ROOT, 'Fahrenheit451_EN_Complete_Teacher_Edition.pdf')]);
    execFileSync('pdfunite', [...schueler, path.join(ROOT, 'Fahrenheit451_EN_All_Worksheets.pdf')]);
    for (const z of ['Fahrenheit451_EN_Word_all.zip', 'Fahrenheit451_EN_PDF_all.zip']) fs.rmSync(path.join(ROOT, z), { force: true });
    execFileSync('zip', ['-qr', 'Fahrenheit451_EN_Word_all.zip', 'word'], { cwd: ROOT });
    execFileSync('zip', ['-qr', 'Fahrenheit451_EN_PDF_all.zip', 'pdf'], { cwd: ROOT });
    fs.rmSync(path.join(P_DIR, '00_Contents.pdf'), { force: true });
  }

  const tpl = fs.readFileSync(path.join(__dirname, 'vorlage.html'), 'utf8');
  const data = JSON.stringify({ kat: KAT.map(k => ({ key: k.key, name: k.name })), items }).replace(/</g, '\\u003c');
  fs.writeFileSync(path.join(ROOT, 'index.html'), tpl.replace('/*__DATA__*/null', () => data).replace('/*__ASSETS__*/null', 'null'));
  console.log('index.html geschrieben.');
}

async function makeToc(items) {
  const kids = [];
  kids.push(new D.Paragraph({ spacing: { before: 1800, after: 120 }, children: [new D.TextRun({ text: 'Fahrenheit 451', bold: true, size: 72, color: C.ember, font: FONT })] }));
  kids.push(new D.Paragraph({ spacing: { after: 120 }, children: [new D.TextRun({ text: 'Ray Bradbury', size: 32, color: C.ink, font: FONT })] }));
  kids.push(new D.Paragraph({ spacing: { after: 600 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: C.ember, space: 8 } }, children: [new D.TextRun({ text: 'Teaching materials for English classes · Sek I (Year 10) and Sek II · worksheets, answer keys, expectation horizons, tests and exams', size: 24, color: C.grey, font: FONT })] }));
  kids.push(new D.Paragraph({ children: [new D.TextRun({ text: 'Every item is also available separately as an editable Word file and as a PDF. Worksheets and answer keys are separate files; in this complete edition each answer key follows its worksheet. Page references to the novel are deliberately avoided because they differ from edition to edition: the sheets refer to part and scene. Quotations from the novel are kept short and follow the original American text.', size: 21, color: C.ink, font: FONT })] }));
  kids.push(new D.Paragraph({ children: [new D.PageBreak()] }));
  kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun({ text: 'Contents', font: FONT })] }));
  for (const k of KAT) {
    const its = items.filter(i => i.kat === k.key);
    if (!its.length) continue;
    kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [new D.TextRun({ text: `${k.nr}  ${k.name}`, font: FONT })] }));
    for (const it of its) kids.push(new D.Paragraph({
      spacing: { after: 40 }, indent: { left: 700, hanging: 700 }, tabStops: [{ type: D.TabStopType.LEFT, position: 700 }],
      children: [new D.TextRun({ text: it.id, bold: true, color: C.ember, font: FONT }), new D.TextRun({ children: [new D.Tab(), it.titel + (it.l ? '  (with answer key)' : '')], font: FONT }),
        new D.TextRun({ text: it.niveau ? `  · ${it.niveau}` : '', color: C.grey, size: 18, font: FONT })],
    }));
  }
  const doc = new D.Document({
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: C.ink, language: { value: 'en-GB' } }, paragraph: { spacing: { after: 100, line: 276, lineRule: D.LineRuleType.AUTO } } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 38, bold: true }, paragraph: { spacing: { before: 0, after: 160 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 26, bold: true, color: C.ember }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 1 } },
      ],
    },
    sections: [{ properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, children: kids }],
  });
  fs.writeFileSync(path.join(W_DIR, '00_Contents.docx'), await D.Packer.toBuffer(doc));
}

main().catch(e => { console.error(e); process.exit(1); });
