'use strict';

const token = location.pathname.split('/').pop();
const endpoint = '/api/receive/' + encodeURIComponent(token);
const form = document.querySelector('#receive-form');
const status = document.querySelector('#receive-status');
const error = document.querySelector('#receive-error');
const submit = document.querySelector('#receive-submit');
const selection = document.querySelector('#receive-list');
const filesInput = document.querySelector('#receive-files');
const keepOriginal = document.querySelector('#receive-original');
let selected = [];

async function request(data) {
  const response = await fetch(endpoint, data ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Billroom-Request': '1' },
    body: JSON.stringify(data),
  } : {});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The upload could not be completed.');
  return result;
}

function showSelection() {
  selection.replaceChildren(...selected.map((file, index) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = file.name;
    const remove = document.createElement('button');
    remove.className = 'button';
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + file.name);
    remove.addEventListener('click', () => {
      selected.splice(index, 1);
      showSelection();
    });
    row.append(name, remove);
    return row;
  }));
  submit.disabled = !selected.length;
}

function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name, type: file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : ''),
      data: reader.result.split(',')[1],
    });
    reader.onerror = () => reject(new Error('A file could not be read.'));
    reader.readAsDataURL(file);
  });
}

function addFiles(event) {
  const incoming = Array.from(event.target.files);
  event.target.value = '';
  if (!incoming.length) return;
  const next = [...selected, ...incoming];
  error.hidden = false;
  if (next.length > 5) error.textContent = 'Choose up to 5 files.';
  else if (next.some((file) => !file.size)) error.textContent = 'Empty files cannot be sent.';
  else {
    error.hidden = true;
    selected = next;
    showSelection();
  }
}

filesInput.addEventListener('change', addFiles);
document.querySelector('#receive-camera').addEventListener('change', addFiles);
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!selected.length) return;
  const keep = keepOriginal.checked;
  const controls = form.querySelectorAll('input, button');
  controls.forEach((control) => { control.disabled = true; });
  status.textContent = 'Sending your files…';
  error.hidden = true;
  try {
    const prepared = await BillroomImages.prepare(selected, keep);
    if (prepared.some((file) => file.size > 8 * 1024 * 1024)) {
      throw new Error('Each file must be 8 MB or smaller after any photo optimization.');
    }
    if (prepared.reduce((sum, file) => sum + file.size, 0) > 24 * 1024 * 1024) {
      throw new Error('A batch can contain up to 24 MB of files after any photo optimization.');
    }
    const { received } = await request({ files: await Promise.all(prepared.map(encode)) });
    status.textContent = received === 1
      ? 'File sent. You can return to the device that displayed the QR code.'
      : received + ' files sent. You can return to the device that displayed the QR code.';
    form.hidden = true;
  } catch (err) {
    status.textContent = 'Your files could not be sent.';
    error.textContent = err.message;
    error.hidden = false;
  } finally {
    controls.forEach((control) => { control.disabled = false; });
  }
});

(async () => {
  try {
    const { label, imagesOnly } = await request();
    document.querySelector('#receive-label').textContent = label;
    filesInput.accept = imagesOnly ? 'image/*' : 'image/*,application/pdf';
    status.textContent = 'Take a photo or choose up to 5 files to send to the device that displayed the QR code.';
    form.hidden = false;
  } catch (err) {
    status.textContent = err.message === 'Failed to fetch' ? 'Could not reach Billroom. Check your connection and try again.' : err.message;
  }
})();
