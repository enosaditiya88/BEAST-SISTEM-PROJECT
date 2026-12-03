import { PDFDocument, StandardFonts, rgb } from './vendor/pdf-lib.mjs';

const width = 595.28;
const height = 841.89;
const left = 42;
const right = width - left;
const ink = rgb(.105, .141, .196);
const muted = rgb(.31, .36, .43);
const orange = rgb(.68, .22, .12);
const border = rgb(.82, .85, .89);
const pale = rgb(.96, .97, .98);

export async function buildChecklistPdf(details, items, logoBytes) {
  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const characters = new Set(regular.getCharacterSet());
  const logo = logoBytes ? await document.embedPng(logoBytes) : null;
  const form = document.getForm();
  let page;
  let y;

  function clean(text) {
    return Array.from(String(text).replace(/\s/g, ' ')).map(ch => characters.has(ch.codePointAt(0)) ? ch : '?').join('');
  }

  function line(text, x, at, size = 10.5, font = regular, color = ink) {
    page.drawText(clean(text), { x, y: at, size, font, color });
  }

  function wrap(text, maxWidth, size, font = regular) {
    const lines = [];
    let row = '';
    for (const word of clean(text).split(/\s+/).filter(Boolean)) {
      const candidate = row ? row + ' ' + word : word;
      if (row && font.widthOfTextAtSize(candidate, size) > maxWidth) {
        lines.push(row);
        row = '';
      }
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        for (const ch of word) {
          if (font.widthOfTextAtSize(row + ch, size) > maxWidth) {
            lines.push(row);
            row = '';
          }
          row += ch;
        }
      } else {
        row = row ? row + ' ' + word : word;
      }
    }
    if (row) lines.push(row);
    return lines;
  }

  function rule(at) {
    page.drawLine({ start: { x: left, y: at }, end: { x: right, y: at }, thickness: .55, color: border });
  }

  function startPage(first) {
    page = document.addPage([width, height]);
    page.drawRectangle({ x: left, y: height - 43, width: 27, height: 3, color: orange });
    if (logo) {
      page.drawImage(logo, { x: right - 91, y: height - 76, width: 91, height: 91 * logo.height / logo.width });
    } else {
      line('BEAST STUDIO', right - 88, height - 72, 10, bold, orange);
    }
    line('Checklist alat produksi', left, height - 74, 25, bold);
    y = height - 99;
    for (const name of wrap(details.project, 405, 13, bold)) {
      line(name, left, y, 13, bold);
      y -= 17;
    }
    if (first) {
      const facts = [details.shoot && 'Produksi  ' + details.shoot, details.pic && 'PIC alat  ' + details.pic].filter(Boolean);
      for (const fact of wrap(facts.join('   /   '), right - left, 10)) {
        line(fact, left, y, 10, regular, muted);
        y -= 15;
      }
      if (details.notes) {
        for (const note of wrap('Catatan  ' + details.notes, right - left, 10)) {
          line(note, left, y, 10, regular, muted);
          y -= 14;
        }
      }
      y -= 3;
    }
    y -= 7;
    page.drawRectangle({ x: left, y: y - 22, width: right - left, height: 23, color: ink });
    const light = rgb(1, 1, 1);
    line('Alat', left + 8, y - 14, 10, bold, light);
    line('Jumlah', right - 175, y - 14, 10, bold, light);
    line('Keluar', right - 112, y - 14, 10, bold, light);
    line('Kembali', right - 55, y - 14, 10, bold, light);
    y -= 22;
  }

  function category(name) {
    page.drawRectangle({ x: left, y: y - 20, width: right - left, height: 20, color: pale });
    line(name, left + 8, y - 14, 10.5, bold, orange);
    y -= 20;
  }

  startPage(true);
  let previousCategory;
  for (const [index, item] of items.entries()) {
    const nameLines = wrap(item.name, 308, 10.5, bold);
    const notes = wrap(item.note || '', 308, 8.4);
    const rowHeight = Math.max(28, 10 + nameLines.length * 14 + notes.length * 11);
    if (y - rowHeight - (previousCategory === item.category ? 0 : 20) < 54) {
      startPage(false);
      previousCategory = undefined;
    }
    if (previousCategory !== item.category) category(item.category);
    previousCategory = item.category;

    let lineY = y - 14;
    for (const name of nameLines) {
      line(name, left + 8, lineY, 10.5, bold);
      lineY -= 14;
    }
    for (const note of notes) {
      line(note, left + 8, lineY, 8.4, regular, muted);
      lineY -= 11;
    }
    line(String(item.quantity) + (item.unit ? ' ' + item.unit : ''), right - 170, y - 15);
    for (const [label, x] of [['Keluar', right - 101], ['Kembali', right - 41]]) {
      form.createCheckBox(label + '-' + (index + 1)).addToPage(page, {
        x, y: y - 19, width: 12, height: 12, borderWidth: .8, borderColor: muted, backgroundColor: rgb(1, 1, 1),
      });
    }
    y -= rowHeight;
    rule(y);
  }

  document.getPages().forEach((pdfPage, index, pages) => {
    page = pdfPage;
    rule(39);
    line('BEAST STUDIO', left, 25, 8.5, bold, muted);
    line(String(index + 1) + ' / ' + String(pages.length), right - 28, 25, 8.5, regular, muted);
  });
  document.setTitle('Checklist alat - ' + details.project);
  document.setAuthor('Beast Studio');
  return document.save();
}
