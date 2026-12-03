import { createQuoteTerms, defaultChanges, defaultRevision, demoMealRates, estimatePrice, makeQuoteDocument, quoteAssets, shooterRates } from './quote-document.js';

const brief = document.getElementById('intake');
const editor = document.getElementById('quote-edit');
const quotation = document.getElementById('quotation');
const title = document.getElementById('draft-title');
const hero = document.querySelector('.hero');
const gopro = brief.querySelector('[value="GoPro"]');
const currency = new Intl.NumberFormat('id-ID');
const dateAtBeast = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });
const dateFromField = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });
const storageKey = 'beast-owner-quotation-v1';
const quickBriefKey = 'beast-owner-quick-brief-v1';
const baseTerms = {
  pic: '', number: '', validUntil: '', specifications: '', included: '', excluded: '', schedule: '',
  revisionTerms: defaultRevision, changeTerms: defaultChanges, amount: '',
  shooterLow: shooterRates.low, shooterHigh: shooterRates.high, otherLow: '', otherHigh: '', markup: '',
};
const paper = document.getElementById('quote-paper');
const exportButton = document.getElementById('print-quote');
const exportStatus = document.getElementById('quote-export-status');
let activeEstimate;
let previousBrief;

function readStorage(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function refreshOptions() {
  const beastMeals = brief.elements.meal.value === 'Beast yang mengurus';
  document.getElementById('gopro-row').hidden = !gopro.checked;
  document.getElementById('meal-row').hidden = !beastMeals;
  brief.elements.goproDays.disabled = !gopro.checked;
  brief.elements.mealsPerDay.disabled = !beastMeals;
  brief.elements.mealsPerDay.required = beastMeals;
}

function readBrief() {
  const entries = new FormData(brief);
  return { ...Object.fromEntries(entries), gear: entries.getAll('gear') };
}

function setFields(form, fields) {
  for (const [name, value] of Object.entries(fields)) {
    if (name !== 'gear' && form.elements.namedItem(name)) form.elements[name].value = value;
  }
}

function fillBrief(fields) {
  setFields(brief, fields);
  for (const checkbox of brief.querySelectorAll('[name="gear"]')) {
    checkbox.checked = (fields.gear ?? []).includes(checkbox.value);
  }
  refreshOptions();
}

function saveSession() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      brief: readBrief(),
      previousBrief,
      terms: Object.fromEntries(new FormData(editor)),
      showQuote: !quotation.hidden,
    }));
  } catch {
    document.getElementById('save-note').textContent = 'Draf tersedia selama halaman ini terbuka.';
  }
}

const money = value => 'Rp ' + currency.format(value);
const displayRange = values => values.map(money).join(' – ');
const displayDate = value => value ? dateFromField.format(new Date(value + 'T00:00:00Z')) : '';

function quoteElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function contentFor(values) {
  return makeQuoteDocument({
    ...values,
    client: previousBrief.client.trim(),
    issued: dateAtBeast.format(new Date()),
    valid: displayDate(values.validUntil),
    schedule: values.schedule.trim() || (previousBrief.deadline ? 'Target penyerahan ' + displayDate(previousBrief.deadline) + '.' : ''),
    total: editor.elements.amount.validity.valid ? money(Number(values.amount)) : '',
  });
}

function renderDocument(documentContent) {
  const pages = documentContent.pages.map(content => {
    const page = quoteElement('section', 'quote-page');
    const art = quoteElement('img', 'quote-art');
    art.src = quoteAssets.background;
    art.alt = '';
    const layout = quoteElement('div', 'quote-body-content');
    const brand = quoteElement('div', 'quote-mark');
    const logo = quoteElement('img');
    logo.src = quoteAssets.logo;
    logo.alt = '';
    brand.append(logo, quoteElement('span', null, 'Studio'));
    layout.append(brand, quoteElement('p', 'quote-label', content.label), quoteElement('h2', null, content.title));

    function renderEntries(items, className) {
      const entries = quoteElement('div', className);
      for (const item of items) {
        const cell = quoteElement('div', 'quote-entry');
        if (item.label) cell.append(quoteElement('strong', 'quote-key', item.label));
        cell.append(quoteElement('p', 'quote-text', item.body));
        entries.append(cell);
      }
      return entries;
    }
    layout.append(renderEntries(content.metadata, 'quote-meta'));
    for (const group of content.sections.filter(group => group.entries.length)) {
      layout.append(quoteElement('h3', null, group.heading));
      layout.append(renderEntries(group.entries, 'quote-entries quote-' + group.layout));
    }
    if (content.total) {
      const total = quoteElement('div', 'quote-total');
      total.append(quoteElement('span', null, 'Total penawaran'), quoteElement('strong', null, content.total));
      layout.append(total);
    }
    layout.append(quoteElement('p', 'quote-footer', 'Beast Studio · Demo'));
    page.append(art, layout);
    return page;
  });
  paper.replaceChildren(...pages);
}

function renderQuote() {
  const values = Object.fromEntries(new FormData(editor));
  const data = previousBrief;
  renderDocument(contentFor(values));
  document.getElementById('quote-guidance').textContent = 'Angka di kalkulator adalah data simulasi.';
  const meals = data.meal === 'Beast yang mengurus' ? Number(data.crew) * Number(values.estimateDays) * Number(data.mealsPerDay) : 0;
  const mealCount = Number.isFinite(meals) && meals > 0 ? meals : 0;
  const mealEstimate = document.getElementById('meal-estimate');
  mealEstimate.hidden = !mealCount;
  if (mealCount) mealEstimate.textContent = 'Estimasi makan kru · ' + mealCount + ' porsi · ' + displayRange(demoMealRates.map(rate => mealCount * rate)) + '.';
  const estimate = estimatePrice(values, mealCount);
  activeEstimate = estimate.offer;
  document.getElementById('shooter-estimate').textContent = estimate.shooter
    ? 'Perkiraan biaya shooter ' + displayRange(estimate.shooter) + '.'
    : 'Isi jumlah shooter, hari syuting, dan rentang tarif yang valid.';
  document.getElementById('offer-estimate').textContent = activeEstimate
    ? 'Acuan harga penawaran ' + displayRange(activeEstimate) + '.'
    : 'Isi kedua batas biaya lain dan markup untuk menghitung acuan penawaran.';
  document.getElementById('estimate-actions').hidden = !activeEstimate;
}

function showQuote({ focus = true } = {}) {
  renderQuote();
  brief.hidden = true;
  hero.hidden = true;
  quotation.hidden = false;
  if (focus) title.focus();
}

function prepareQuote(data) {
  const newTerms = createQuoteTerms(data);
  if (previousBrief && previousBrief.client === data.client && previousBrief.project === data.project) {
    const previousTerms = createQuoteTerms(previousBrief);
    for (const key of Object.keys(newTerms)) {
      if (editor.elements[key].value !== previousTerms[key]) newTerms[key] = editor.elements[key].value;
    }
  } else {
    setFields(editor, baseTerms);
  }
  setFields(editor, newTerms);
  previousBrief = data;
  showQuote();
  saveSession();
}

brief.addEventListener('input', () => {
  refreshOptions();
  saveSession();
});
brief.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!brief.elements.client.value.trim()) {
    brief.elements.client.setCustomValidity('Isi nama klien atau perusahaan.');
    brief.elements.client.reportValidity();
    return;
  }
  prepareQuote(readBrief());
});
brief.elements.client.addEventListener('input', () => brief.elements.client.setCustomValidity(''));
document.getElementById('example').addEventListener('click', () => {
  fillBrief({
    project: 'Event / Aftermovie', purpose: 'Dokumentasi event', duration: '1–3 menit', outputs: '1',
    days: '2', locations: '2', venue: 'Surabaya', crew: '5', meal: 'Beast yang mengurus', mealsPerDay: '2',
    client: 'Contoh Klien', email: '', notes: 'Video rangkuman acara dua hari.', deadline: '',
    setup: 'Two cam', gear: ['GoPro'], goproDays: '1',
  });
  saveSession();
  brief.elements.project.focus();
});
function showBrief() {
  quotation.hidden = true;
  hero.hidden = false;
  brief.hidden = false;
  brief.elements.project.focus();
  saveSession();
}
document.getElementById('edit-brief').addEventListener('click', showBrief);
document.getElementById('new-brief').addEventListener('click', () => {
  brief.reset();
  editor.reset();
  previousBrief = undefined;
  refreshOptions();
  showBrief();
});
editor.addEventListener('input', () => {
  for (const name of ['title', 'deliverables']) editor.elements[name].setCustomValidity('');
  exportStatus.hidden = true;
  renderQuote();
  saveSession();
});
for (const [index, id] of ['use-estimate-low','use-estimate-high'].entries()) {
  document.getElementById(id).addEventListener('click', () => {
    if (!activeEstimate) return;
    editor.elements.amount.value = activeEstimate[index];
    editor.elements.amount.focus();
    renderQuote();
    saveSession();
  });
}
editor.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (exportButton.disabled) return;
  for (const name of ['title', 'deliverables']) {
    const field = editor.elements[name];
    if (!field.value.trim()) {
      field.setCustomValidity('Lengkapi bagian ini sebelum mengunduh PDF.');
      field.reportValidity();
      return;
    }
  }
  if (!editor.elements.amount.reportValidity()) return;
  const content = contentFor(Object.fromEntries(new FormData(editor)));
  exportStatus.hidden = false;
  exportStatus.textContent = 'Menyiapkan PDF…';
  exportButton.disabled = true;
  try {
    const [module, background, logo] = await Promise.all([
      import('./quote-pdf.js'),
      loadAsset(quoteAssets.background),
      loadAsset(quoteAssets.logo),
    ]);
    const pdf = await module.buildQuotationPdf(content, {background, logo});
    const url = URL.createObjectURL(new Blob([pdf], {type:'application/pdf'}));
    const link = quoteElement('a');
    const filename = content.title.replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim() || 'Penawaran';
    link.download = 'Beast Studio - Penawaran - ' + filename + '.pdf';
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    exportStatus.textContent = 'PDF dua halaman berhasil dibuat.';
  } catch (error) {
    exportStatus.textContent = error.message.startsWith('Ringkas isi halaman')
      ? error.message : 'PDF belum berhasil dibuat. Coba unduh kembali.';
  } finally {
    exportButton.disabled = false;
  }
});

async function loadAsset(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Artwork tidak tersedia');
  return response.arrayBuffer();
}

const saved = readStorage(storageKey);
if (saved?.brief) {
  fillBrief(saved.brief);
  previousBrief = saved.previousBrief;
  if (saved.terms) {
    setFields(editor, {...baseTerms, ...(previousBrief ? createQuoteTerms(previousBrief) : {}), ...saved.terms});
  }
}
if (location.hash === '#draf') {
  const incoming = readStorage(quickBriefKey);
  if (incoming) {
    brief.reset();
    fillBrief(incoming);
    previousBrief = undefined;
    prepareQuote(readBrief());
    try {
      sessionStorage.removeItem(quickBriefKey);
    } catch {}
  }
}
if (quotation.hidden && saved?.showQuote && previousBrief) showQuote({ focus: false });
