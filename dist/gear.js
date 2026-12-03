import { catalog, categories } from './gear-catalog.js';

const form = document.getElementById('gear-form');
const groups = document.getElementById('gear-categories');
const search = document.getElementById('gear-search');
const download = document.getElementById('gear-download');
const status = document.getElementById('gear-status');
const selectAll = document.getElementById('gear-select-all');
const clear = document.getElementById('gear-clear');
const count = document.getElementById('gear-count');
const metadataKeys = ['project', 'shoot', 'pic', 'notes'];
const storageKey = 'beast-production-checklist-v1';
const rows = new Map();
const groupViews = new Map();
const selected = new Map();
let exporting = false;
let filtered = catalog;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function normalized(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ø/g, 'o').replace(/[^a-z0-9]+/g, ' ').trim();
}

function projectDetails() {
  return Object.fromEntries(metadataKeys.map(key => [key, form.elements[key].value.trim()]));
}

function remember() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ details: projectDetails(), selected: [...selected] }));
  } catch {
    // Keep working in this tab when browser storage is unavailable.
  }
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved) return;
    for (const key of metadataKeys) form.elements[key].value = saved.details?.[key] || '';
    const previous = new Map(saved.selected || []);
    for (const { id } of catalog) {
      const value = previous.get(id);
      if (Number.isInteger(value) && value >= 1 && value <= 999) selected.set(id, value);
    }
  } catch {
    // An old or unavailable draft can be ignored.
  }
}

function updateSummary() {
  count.value = selected.size + ' jenis dipilih';
  download.disabled = exporting || selected.size === 0;
  clear.disabled = selected.size === 0;
  selectAll.disabled = filtered.every(item => selected.has(item.id));
  selectAll.textContent = search.value.trim() ? 'Centang semua hasil' : 'Centang semua';
  for (const { label, button, items } of groupViews.values()) {
    const visible = items.filter(item => !rows.get(item.id).row.hidden);
    label.textContent = items.filter(item => selected.has(item.id)).length + ' dipilih';
    button.disabled = visible.every(item => selected.has(item.id));
  }
}

function setSelected(id, isSelected) {
  const { choice, quantity } = rows.get(id);
  if (isSelected) selected.set(id, selected.get(id) ?? 1);
  else selected.delete(id);
  choice.checked = isSelected;
  quantity.disabled = !isSelected;
  quantity.hidden = !isSelected;
  quantity.value = selected.get(id) ?? 1;
}

function saveSelection(items) {
  for (const { id } of items) if (!selected.has(id)) setSelected(id, true);
  status.textContent = '';
  updateSummary();
  remember();
}

function makeRow(item) {
  const row = element('div', 'gear-row');
  const label = element('label', 'gear-choice');
  const choice = element('input');
  choice.type = 'checkbox';
  const name = element('span', null, item.name);
  if (item.note) {
    const note = element('small', null, item.note);
    note.id = 'gear-note-' + rows.size;
    choice.setAttribute('aria-describedby', note.id);
    name.append(note);
  }
  choice.setAttribute('aria-label', item.name);
  label.append(choice, name);
  const quantity = element('input', 'gear-quantity');
  quantity.type = 'number';
  quantity.min = 1;
  quantity.max = 999;
  quantity.step = 1;
  quantity.required = true;
  quantity.inputMode = 'numeric';
  quantity.setAttribute('aria-label', 'Jumlah ' + item.name + (item.unit ? ' (' + item.unit + ')' : ''));
  row.append(label, quantity);
  rows.set(item.id, { row, choice, quantity, terms: normalized([item.id, item.name, item.category].join(' ')) });
  setSelected(item.id, selected.has(item.id));
  choice.addEventListener('change', () => {
    setSelected(item.id, choice.checked);
    status.textContent = '';
    updateSummary();
    remember();
  });
  quantity.addEventListener('input', () => {
    if (quantity.validity.valid) selected.set(item.id, quantity.valueAsNumber);
    remember();
  });
  quantity.addEventListener('blur', () => {
    if (!quantity.validity.valid) quantity.value = selected.get(item.id) ?? 1;
  });
  return row;
}

function buildCatalog() {
  for (const [index, category] of categories.entries()) {
    const items = catalog.filter(item => item.category === category);
    const group = element('details', 'gear-category');
    group.open = index < 3 || items.some(item => selected.has(item.id));
    const summary = element('summary');
    const label = element('span', 'category-status');
    summary.append(element('span', null, category), label);
    const body = element('div', 'category-items');
    const actions = element('div', 'gear-actions');
    const button = element('button', 'button secondary', 'Centang kategori');
    button.type = 'button';
    button.setAttribute('aria-label', 'Centang kategori ' + category);
    button.addEventListener('click', () => saveSelection(items.filter(item => !rows.get(item.id).row.hidden)));
    actions.append(button);
    body.append(actions, ...items.map(makeRow));
    group.append(summary, body);
    groups.append(group);
    groupViews.set(category, { group, label, button, items });
  }
}

function filterCatalog() {
  const words = normalized(search.value).split(' ').filter(Boolean);
  filtered = catalog.filter(item => {
    const entry = rows.get(item.id);
    const matches = words.every(word => entry.terms.includes(word));
    entry.row.hidden = !matches;
    return matches;
  });
  for (const { group, items } of groupViews.values()) {
    group.hidden = items.every(item => rows.get(item.id).row.hidden);
    if (words.length && !group.hidden) group.open = true;
  }
  document.getElementById('gear-empty').hidden = filtered.length !== 0;
  updateSummary();
}

search.addEventListener('input', filterCatalog);
search.addEventListener('keydown', event => {
  if (event.key === 'Enter') event.preventDefault();
});
selectAll.addEventListener('click', () => saveSelection(filtered));
clear.addEventListener('click', () => {
  for (const id of selected.keys()) setSelected(id, false);
  status.textContent = '';
  updateSummary();
  remember();
});
for (const key of metadataKeys) form.elements[key].addEventListener('input', remember);
form.elements.project.addEventListener('input', () => form.elements.project.setCustomValidity(''));

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!selected.size || exporting) return;
  const details = projectDetails();
  if (!details.project) {
    form.elements.project.setCustomValidity('Isi nama proyek.');
    form.elements.project.reportValidity();
    return;
  }
  const items = catalog.filter(item => selected.has(item.id)).map(item => ({ ...item, quantity: selected.get(item.id) }));
  if (details.shoot) {
    details.shoot = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(details.shoot + 'T00:00:00Z'));
  }
  exporting = true;
  updateSummary();
  status.textContent = 'Menyiapkan PDF…';
  try {
    const [{ buildChecklistPdf }, logo] = await Promise.all([
      import('./gear-pdf.js'),
      fetch('./assets/beast.png').then(response => response.ok ? response.arrayBuffer() : null).catch(() => null),
    ]);
    const pdf = await buildChecklistPdf(details, items, logo);
    const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    const link = element('a');
    const filename = details.project.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-');
    link.download = 'Beast Studio - Checklist Alat - ' + filename + '.pdf';
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = 'PDF siap. Kamu bisa membagikan file ke tim produksi.';
  } catch {
    status.textContent = 'PDF belum berhasil dibuat. Pilihanmu masih ada, coba unduh kembali.';
  } finally {
    exporting = false;
    updateSummary();
  }
});

restore();
buildCatalog();
filterCatalog();
