'use strict';

const form = document.getElementById('brief-form');
const status = document.getElementById('form-status');
const projectNames = {
  Aftermovie: 'Event / Aftermovie',
  'Campaign Video': 'Campaign / Iklan',
  'Video Reels': 'Reels / TikTok',
  'Video TikTok': 'Reels / TikTok',
  Storytelling: 'Brand Film / Storytelling',
  'Digital Ads': 'Digital Ads / TV Commercial',
  'Creative Video Event': 'Event / Aftermovie',
  'Editing atau subtitle': 'Editing / Subtitle',
  'Belum yakin': 'Lainnya',
};

document.querySelectorAll('[data-fill-example]').forEach((button) => {
  button.addEventListener('click', () => {
    form.elements.service.value = 'Company Profile';
    form.elements.client.value = 'Contoh Perusahaan';
    form.elements.quantity.value = '1';
    form.elements.details.value = 'Butuh 1 video company profile berdurasi 2–3 menit untuk website dan presentasi. Lokasi syuting di Surabaya.';
    form.elements.target.value = '';
    document.getElementById('brief').scrollIntoView();
    form.elements.service.focus({ preventScroll: true });
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = form.elements;
  const service = fields.service.value;
  const client = fields.client.value.trim();
  const notes = fields.details.value.trim();
  if (!client || !notes) {
    status.textContent = 'Isi nama klien dan catatan proyek untuk membuat draf.';
    (!client ? fields.client : fields.details).focus();
    return;
  }
  try {
    sessionStorage.setItem('beast-owner-quick-brief-v1', JSON.stringify({
      project: Object.hasOwn(projectNames, service) ? projectNames[service] : service,
      client,
      notes,
      outputs: fields.quantity.value,
      deadline: fields.target.value,
    }));
    location.assign('brief-klien.html#draf');
  } catch {
    status.textContent = 'Tab ini tidak bisa meneruskan brief. Buka form lengkap untuk membuat draf.';
  }
});
