import { PDFDocument, StandardFonts, rgb } from './vendor/pdf-lib.mjs';

const W = 595.28;
const H = 841.89;
const margin = 43;
const fullWidth = W - margin * 2;
const pageLimit = H - 67;
const colors = {
  ink: rgb(1, .968, .906), muted: rgb(.82, .875, .936),
  orange: rgb(1, .586, .338), panel: rgb(.084, .169, .294), rule: rgb(.32, .39, .50),
};

export async function buildQuotationPdf(quote, assets) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const chars = new Set(regular.getCharacterSet());
  const art = await doc.embedJpg(assets.background);
  const logo = await doc.embedPng(assets.logo);
  const clean = text => Array.from(text, char =>
    char === '\t' ? ' ' : chars.has(char.codePointAt(0)) ? char : '?',
  ).join('');

  function wrap(text, width, size, font) {
    return text.split(/\n+/).map(x => x.trim()).filter(Boolean).flatMap(part => {
      const lines = [];
      let line = '';
      for (const word of clean(part).split(/\s+/)) {
        const candidate = line ? line + ' ' + word : word;
        if (line && font.widthOfTextAtSize(candidate, size) > width) {
          lines.push(line);
          line = '';
        }
        if (font.widthOfTextAtSize(word, size) > width) {
          for (const char of word) {
            if (font.widthOfTextAtSize(line + char, size) > width) {
              lines.push(line);
              line = '';
            }
            line += char;
          }
        } else {
          line = line ? line + ' ' + word : word;
        }
      }
      return line ? [...lines, line] : lines;
    });
  }

  function layout(content, size, page) {
    const text = (body, x, top, width, fontSize, font = regular, color = colors.ink) => {
      const leading = fontSize * 1.30;
      const lines = wrap(body, width, fontSize, font);
      lines.forEach((line, i) => page?.drawText(line, {x, y: H - top - fontSize - i * leading, size: fontSize, font, color}));
      return top + lines.length * leading;
    };
    const rectangle = (x, top, width, height) =>
      page?.drawRectangle({x, y: H - top - height, width, height, color: colors.panel, opacity: .95});
    const rule = (y, color = colors.rule) =>
      page?.drawLine({start:{x:margin,y:H-y},end:{x:W-margin,y:H-y},color,thickness:.65});
    const drawEntry = (item, left, top, width, itemSize = size) => {
      let cursor = top;
      if (item.label) cursor = text(item.label, left, cursor, width, itemSize - .55, bold, colors.orange) + 2;
      return text(item.body, left, cursor, width, itemSize, regular, colors.ink);
    };

    page?.drawImage(art, {x:0,y:0,width:W,height:H});
    page?.drawImage(logo, {x:margin,y:H-60,width:91,height:91*logo.height/logo.width});
    text('STUDIO', margin + 102, 44, fullWidth - 102, 11, bold);
    rule(72);
    let y = text(content.label.toUpperCase(),margin,82,fullWidth,9.5,bold,colors.orange) + 4;
    y = text(content.title,margin,y,fullWidth,size * 2.20,bold) + 14;

    const gap = 12;
    const half = (fullWidth - gap) / 2;
    const metaTop = y;
    let metaEnd = y;
    for (let i = 0; i < content.metadata.length; i += 2) {
      const pair = content.metadata.slice(i, i + 2);
      metaEnd = Math.max(...pair.map(item => measureEntry(item, metaEnd + 8, half - 24, size - .4)));
    }
    if (content.metadata.length) {
      rectangle(margin, metaTop, fullWidth, metaEnd - metaTop + 10);
      let rowTop = metaTop;
      for (let i = 0; i < content.metadata.length; i += 2) {
        rowTop = Math.max(...content.metadata.slice(i, i + 2).map((item, index) =>
          drawEntry(item, margin + 12 + index * (half + gap), rowTop + 8, half - 24, size - .4),
        ));
      }
      y = metaEnd + 15;
    }

    for (const group of content.sections.filter(section => section.entries.length)) {
      y = text(group.heading,margin,y+9,fullWidth,size*1.21,bold,colors.orange) + 5;
      if (group.layout === 'columns' || group.layout === 'highlight') {
        const colWidth = group.layout === 'columns' && group.entries.length > 1 ? half : fullWidth;
        const flow = target => {
          if (group.layout === 'columns') {
            return Math.max(...group.entries.map((item,index)=>target(item,margin + 11 + index * (colWidth + gap), y + 10,colWidth - 22)));
          }
          return group.entries.reduce((previous,item)=>target(item,margin + 11,previous + 6,fullWidth - 22),y + 4);
        };
        const end = flow((item,left,top,width)=>measureEntry(item,top,width,size));
        rectangle(margin,y,fullWidth,end - y + 9);
        flow(drawEntry);
        y = end + 13;
      } else {
        rule(y);
        y += 6;
        for (const item of group.entries) y = drawEntry(item,margin,y,fullWidth) + 6;
      }
    }

    if (content.total) {
      y = Math.max(y + 15, 632);
      rectangle(margin,y,fullWidth,58);
      rule(y, colors.orange);
      text('TOTAL PENAWARAN',margin+12,y+9,fullWidth-24,9.5,bold,colors.orange);
      y = text(content.total,margin+12,y+25,fullWidth-24,17,bold) + 16;
    }
    text('Beast Studio · Demo',margin,H-57,fullWidth,8.5,regular,colors.muted);
    return y;
  }

  function measureEntry(item, top, width, size) {
    const labelSize = size - .55;
    const labelHeight = item.label ? wrap(item.label,width,labelSize,bold).length * labelSize * 1.30 + 2 : 0;
    return top + labelHeight + wrap(item.body,width,size,regular).length * size * 1.30;
  }

  for (const [index, page] of quote.pages.entries()) {
    const fontSize = [11.2, 10.7, 10.2, 9.7].find(size => layout(page, size) <= pageLimit);
    if (!fontSize) throw new Error('Ringkas isi halaman ' + (index + 1) + ' supaya penawaran tetap dua halaman.');
    layout(page, fontSize, doc.addPage([W,H]));
  }
  doc.setTitle('Penawaran produksi - ' + clean(quote.title));
  doc.setAuthor('Beast Studio');
  return doc.save();
}
