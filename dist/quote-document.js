export const defaultRevision = 'Termasuk maksimal 2 putaran revisi minor per video. Masukan disampaikan dalam 7 hari kerja sejak draf dikirim.';
export const defaultChanges = 'Tambahan hari, lokasi, atau output dan perubahan di luar lingkup disepakati sebelum dikerjakan.';
export const quoteAssets = { background: 'assets/quotation-navy.jpg', logo: 'assets/beast.png' };
export const shooterRates = { low: '400000', high: '1200000' };
export const demoMealRates = [25000, 45000];

export function createQuoteTerms(data) {
  const notes = [];
  if (data.notes?.trim()) notes.push(data.notes.trim());
  if (data.purpose && data.purpose !== 'Lainnya / Belum tahu') notes.push('Penggunaan video: ' + data.purpose + '.');
  const shooting = [];
  if (Number(data.days) > 0) shooting.push(data.days + ' hari syuting');
  if (Number(data.locations) > 0) shooting.push(data.locations + ' lokasi');
  if (data.venue?.trim()) shooting.push(data.venue.trim());
  const equipment = [];
  if (data.days !== '0') {
    const setups = {'Single cam': '1 kamera utama', 'Two cam': '2 kamera utama', 'Multi-camera': 'Setup multi-kamera'};
    if (setups[data.setup]) equipment.push(setups[data.setup]);
    for (const gear of data.gear ?? []) {
      equipment.push(gear === 'GoPro' && data.goproDays ? 'GoPro (' + data.goproDays + ' hari)' : gear);
    }
  }
  const output = [data.outputs ? data.outputs + ' video final' : 'Jumlah video disepakati bersama'];
  if (data.duration && data.duration !== 'Butuh rekomendasi') output.push(data.duration + ' per video');
  return {
    title: data.project,
    scope: notes.join('\n'),
    preproduction: '',
    production: data.days === '0' ? '' : shooting.join(' · '),
    postproduction: data.days === '0' ? 'Pascaproduksi berdasarkan materi yang disediakan klien.' : '',
    deliverables: output.join(' · '),
    specifications: '',
    crewSummary: data.days !== '0' && Number(data.crew) > 0 ? data.crew + ' kru produksi' : '',
    equipment: equipment.join(' · '),
    estimateDays: /^[0-9]+$/.test(data.days) ? data.days : '',
    shooters: data.days === '0' ? '0' : ({'Single cam':'1','Two cam':'2'})[data.setup] || '',
  };
}

export function estimatePrice(quote, mealCount) {
  const number = name => quote[name] === '' || quote[name] == null ? NaN : Number(quote[name]);
  const shooters = number('shooters');
  const days = number('estimateDays');
  const low = number('shooterLow');
  const high = number('shooterHigh');
  const otherLow = number('otherLow');
  const otherHigh = number('otherHigh');
  const markup = number('markup');
  const valid = (...values) => values.every(value => Number.isFinite(value) && value >= 0);
  if (!valid(shooters, days) || !Number.isInteger(shooters) || !Number.isInteger(days) || shooters > 150 || days > 45) return {};
  if (shooters > 0 && (!valid(low, high) || low > high || high > 1000000000 || days === 0)) return {};
  const shooter = shooters === 0 ? [0, 0] : [shooters * days * low, shooters * days * high];
  if (!valid(otherLow, otherHigh, markup) || otherLow > otherHigh || otherHigh > 9999999999 || markup > 500) return { shooter };
  const meals = Number.isFinite(mealCount) && mealCount > 0 ? mealCount : 0;
  const lowTotal = Math.round((shooter[0] + otherLow + meals * demoMealRates[0]) * (1 + markup / 100));
  const highTotal = Math.round((shooter[1] + otherHigh + meals * demoMealRates[1]) * (1 + markup / 100));
  return { shooter, offer: lowTotal > 0 && highTotal <= 999999999999 ? [lowTotal, highTotal] : null };
}

const entry = (label, body) => ({label, body: body?.trim() || ''});
const section = (heading, entries, layout = 'stack') => ({
  heading, entries: entries.filter(item => item.body), layout,
});

export function makeQuoteDocument(quote) {
  const title = quote.title?.trim() || 'Penawaran video';
  const first = {
    label: 'Penawaran produksi',
    title,
    metadata: [
      entry('Klien', quote.client), entry('PIC', quote.pic),
      entry('Nomor penawaran', quote.number), entry('Tanggal terbit', quote.issued),
    ].filter(item => item.body),
    sections: [
      section('Output yang diterima', [entry('', quote.deliverables), entry('Spesifikasi', quote.specifications)], 'highlight'),
      section('Rincian layanan', [
        entry('Ringkasan', quote.scope), entry('Pra-produksi', quote.preproduction),
        entry('Produksi', quote.production), entry('Pascaproduksi', quote.postproduction),
      ]),
      section('Kru & peralatan', [entry('Kru produksi', quote.crewSummary), entry('Peralatan utama', quote.equipment)], 'columns'),
    ],
  };
  const second = {
    label: 'Penawaran produksi',
    title: 'Ketentuan penawaran',
    metadata: [entry('Proyek', title), entry('Nomor penawaran', quote.number)].filter(item => item.body),
    sections: [
      section('Yang termasuk / di luar paket', [
        entry('Termasuk', quote.included?.trim() || 'Output dan layanan yang dirinci pada halaman pertama.'),
        entry('Di luar paket', quote.excluded),
      ], 'columns'),
      section('Jadwal dan revisi', [
        entry('Jadwal', quote.schedule), entry('Revisi', quote.revisionTerms?.trim() || defaultRevision),
      ]),
      section('Perubahan lingkup', [entry('', quote.changeTerms?.trim() || defaultChanges)]),
      section('Masa berlaku & persetujuan', [
        entry('Berlaku sampai', quote.valid),
        entry('', 'Lingkup dan jadwal dikonfirmasi setelah persetujuan tertulis.'),
      ]),
    ],
    total: quote.total?.trim() || 'Belum diisi',
  };
  return { title, pages: [first, second] };
}
