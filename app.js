'use strict';

const iconPaths = {
  receipt: '<path d="M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2zM9 9h6M9 13h6M9 17h3"/>',
  home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  box: '<path d="m12 3 9 5v8l-9 5-9-5V8l9-5zm-9 5 9 5 9-5m-9 5v8M7.5 5.5l9 5"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12h18m-11 0v2h4v-2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  scan: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m2-3h12"/>',
  sparkle: '<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  rupee: '<path d="M6 4h12M6 8h12M6 4h4a4 4 0 1 1 0 8H6l9 8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h8"/>',
  download: '<path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  qr: '<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h-3zm7 0v3m-7 4h3m4-1v1"/>',
};

const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
const esc = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const button = (label, action, glyph, style = '') => `<button type="button" class="button ${style}" data-action="${action}">${glyph ? icon(glyph) : ''}${esc(label)}</button>`;
const cross = (label, action, glyph = 'close') => `<button type="button" class="button icon-button" aria-label="${esc(label)}" data-action="${action}">${icon(glyph)}</button>`;
const tile = (glyph, color = '') => `<span class="tile ${color}">${icon(glyph)}</span>`;
const moneyFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const money = (value) => value === '' || value == null ? '—' : moneyFormat.format(Number(value));
const formatDate = (value, empty = '—') => value ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)) : empty;
const today = () => new Date().toLocaleDateString('en-CA');
const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

const starterPurchases = [
  { id: 'sample-1', shop: 'Croma', date: '2026-05-24', reference: 'INV-1042', total: '12490', addedBy: 'Manish Kumar', items: [{ name: 'Wireless headphones', quantity: '1' }, { name: 'USB-C charger', quantity: '1' }, { name: 'Charging cable', quantity: '2' }], payments: [{ amount: '12490', date: '2026-05-24', method: 'Card' }], color: '' },
  { id: 'sample-2', shop: 'IKEA', date: '2026-05-22', reference: 'INV-1038', total: '7850', addedBy: 'Priya Shah', items: [{ name: 'Storage box', quantity: '2' }, { name: 'Desk lamp', quantity: '1' }], payments: [{ amount: '5000', date: '2026-05-22', method: 'UPI' }], color: 'purple' },
  { id: 'sample-3', shop: 'Reliance Digital', date: '2026-05-20', reference: 'INV-1034', total: '4299', addedBy: 'Manish Kumar', items: [{ name: 'Wi-Fi router', quantity: '1' }], payments: [{ amount: '4299', date: '2026-05-20', method: 'UPI' }], color: 'green' },
  { id: 'sample-4', shop: 'Local Hardware Co.', date: '2026-05-17', reference: 'INV-1029', total: '2350', addedBy: 'Priya Shah', items: [{ name: 'Grout', quantity: '2', unit: 'bags' }, { name: 'Tile spacers', quantity: '1', unit: 'pack' }], payments: [], color: 'amber' },
];
const nav = {
  overview: { label: 'Overview', icon: 'home' },
  purchases: { label: 'Purchases', icon: 'receipt' },
  products: { label: 'Products', icon: 'box' },
  payments: { label: 'Payments', icon: 'card' },
};
const main = document.querySelector('#main');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
let state = { purchases: starterPurchases, drafts: [], profile: 'Manish Kumar' };
let database;
let view = 'overview';
let search = '';
let statusFilter = '';
const pageSize = 10;
const listPages = { purchases: 1, products: 1, payments: 1 };
let editor;
let editorTab = 'details';
let billBatch;
let pendingDeletion;
const selectedPurchases = new Set();
let exporting = false;
let toastTimer;
let previewUrl;
let convertedPreviewUrl;
let previewReturn;
const serverMode = location.protocol !== 'file:';
let session;
let workspaceId = '';
let workspaces = [];
let emailConfigured = false;
let recoveringWorkspace = false;
let pendingInvite = '';
function readInviteFragment() {
  const match = location.hash.match(/^#invite=([a-zA-Z0-9_-]{1,100})$/);
  if (!match) return false;
  pendingInvite = match[1];
  history.replaceState(null, '', '#overview');
  return true;
}
readInviteFragment();
let scanner = false;
let authFirst = false;
let setupRequired = false;
let transfer;
const defaultPurchaseDates = new WeakSet();
const confirmedPayments = new WeakSet();
const rejectedBillFiles = new WeakMap();
const keepOriginalImages = new WeakSet();

function workspaceHeaders(id = workspaceId) {
  return id ? { 'X-Billroom-Workspace': id } : {};
}

async function api(path, payload, id = workspaceId) {
  const headers = workspaceHeaders(id);
  const options = payload === undefined ? { headers } : {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json', 'X-Billroom-Request': '1' },
    body: JSON.stringify(payload),
  };
  const response = await fetch('/api/' + path, options);
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && session) {
      session = null;
      workspaceId = '';
      dialog.close();
      renderAuth();
    }
    if (data.code === 'workspace_unavailable' && session && id === workspaceId) {
      await recoverWorkspace();
    }
    throw new Error(data.error || 'The request could not be completed.');
  }
  return data;
}

function useServerState(data) {
  if (data.workspace !== workspaceId || data.user?.email !== session?.email) {
    selectedPurchases.clear();
    search = '';
    statusFilter = '';
    for (const list of Object.keys(listPages)) listPages[list] = 1;
  }
  session = data.user;
  workspaceId = data.workspace || '';
  workspaces = data.workspaces || [];
  emailConfigured = Boolean(data.emailConfigured);
  authFirst = data.first;
  setupRequired = Boolean(data.setupRequired);
  scanner = Boolean(data.scanner);
  state = { purchases: data.purchases || [], drafts: data.drafts || [], profile: session?.name || '' };
  const available = new Set(state.purchases.map((purchase) => purchase.id));
  for (const id of selectedPurchases) if (!available.has(id)) selectedPurchases.delete(id);
  if (session && workspaceId) {
    try { sessionStorage.setItem(`billroom-workspace:${session.email}`, workspaceId); } catch { /* optional persistence */ }
  }
}

async function loadWorkspaceState(preferred = '') {
  const data = await api('state', undefined, preferred);
  if (!preferred && data.user) {
    let remembered;
    try { remembered = sessionStorage.getItem(`billroom-workspace:${data.user.email}`); } catch { /* optional persistence */ }
    if (remembered !== data.workspace && data.workspaces.some((item) => item.id === remembered)) {
      return api('state', undefined, remembered);
    }
  }
  return data;
}

async function recoverWorkspace() {
  if (recoveringWorkspace) return;
  recoveringWorkspace = true;
  try {
    useServerState(await api('state', undefined, ''));
    if (dialog.open) dialog.close();
    render();
    notify('This workspace is no longer available. Switched to an available workspace.');
  } catch (error) {
    main.replaceChildren();
    if (dialog.open) dialog.close();
    notify(error.message);
  } finally {
    recoveringWorkspace = false;
  }
}

const currentWorkspace = () => workspaces.find((item) => item.id === workspaceId);
const activeWorkspace = () => !currentWorkspace()?.purgeAfter;
const trashDeadline = (workspace) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short',
}).format(new Date(workspace.purgeAfter * 1000));

function renderAuth(join = authFirst, message = '', email = '') {
  sidebar.hidden = true;
  topbar.hidden = true;
  main.classList.add('auth-main');
  const title = join ? 'Create your Billroom account' : 'Sign in to Billroom';
  main.innerHTML = `<section class="auth-card">
    <div class="brand auth-brand"><span class="brand-mark">${icon('receipt')}</span>Billroom</div>
    <h1>${title}</h1>
    ${pendingInvite ? '<p class="section-note">Use the email address that received your workspace invite.</p>' : ''}
    <form id="auth-form" data-join="${join}" class="stack">
      ${join ? field('Display name', 'name', '', 'required maxlength="80" autocomplete="name"') : ''}
      ${field('Email', 'email', email, 'required type="email" maxlength="160" autocomplete="email"')}
      ${field('Password', 'password', '', `required type="password" maxlength="160" autocomplete="${join ? 'new-password' : 'current-password'}" ${join ? 'minlength="12"' : ''}`)}
      ${join && setupRequired ? field('Workspace setup code', 'setupToken', '', 'required maxlength="160" autocomplete="off"') : ''}
      ${join && !authFirst ? field('Workspace invite code (optional)', 'invite', pendingInvite, 'maxlength="100"') : ''}
      ${join ? `<div>${emailConfigured ? button('Send email code', 'signup-code') : '<p class="notice">Email sign-up will open when a verification sender is configured.</p>'}</div>
        <div data-email-code hidden>${field('Email verification code', 'otp', '', 'required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"')}</div>` : ''}
      <p class="notice" role="alert" id="auth-message" ${message ? '' : 'hidden'}>${esc(message)}</p>
      <button type="submit" class="button primary" ${join ? 'disabled' : ''}>${join ? 'Create account' : 'Sign in'}</button>
    </form>
    ${authFirst ? '' : `<div class="evidence-actions">${button(join ? 'Back to sign in' : 'Create account', join ? 'sign-in' : 'join', null, 'text-button')}
      ${join ? '' : button('Forgot password?', 'forgot-password', null, 'text-button')}</div>`}
    </section>`;
}

function renderPasswordReset(email) {
  main.innerHTML = `<section class="auth-card">
    <div class="brand auth-brand"><span class="brand-mark">${icon('receipt')}</span>Billroom</div>
    <h1>Reset your password</h1>
    <p class="section-note">Use the verified email address on your Billroom account.</p>
    <form id="password-reset-form" class="stack">
      ${field('Email', 'email', email, 'type="email" required maxlength="160" autocomplete="email"')}
      <div>${emailConfigured ? button('Send reset code', 'reset-code') : '<p class="notice">Password reset is unavailable until an email sender is configured.</p>'}</div>
      <div class="stack" data-email-code hidden>
        ${emailCodeField('Password reset code')}
        ${field('New password', 'password', '', 'type="password" required minlength="12" maxlength="160" autocomplete="new-password"')}
        ${field('Confirm new password', 'confirmPassword', '', 'type="password" required minlength="12" maxlength="160" autocomplete="new-password"')}
      </div>
      <p class="notice" id="auth-message" role="status" hidden></p>
      <button type="submit" class="button primary" disabled>Reset password</button>
    </form>
    ${button('Back to sign in', 'sign-in', null, 'text-button')}
  </section>`;
  main.querySelector('[name="email"]').focus();
}

function emailCodeField(label) {
  return field(label, 'otp', '', 'required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"');
}

function encodeFile(file) {
  if (file.id) return Promise.resolve(file);
  if (!(file instanceof Blob)) return Promise.resolve(file);
  if (file.size > 8 * 1024 * 1024) return Promise.reject(new Error('Each attachment must be 8 MB or smaller.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      type: file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : ''),
      data: reader.result.split(',')[1],
    });
    reader.onerror = () => reject(new Error('An attachment could not be read.'));
    reader.readAsDataURL(file);
  });
}

async function encodeRecord(record) {
  const files = (list) => Promise.all((list || []).map(encodeFile));
  const [bills, items, payments] = await Promise.all([
    files(record.bills),
    Promise.all(record.items.map(async (item) => ({ ...item, photos: await files(item.photos) }))),
    Promise.all(record.payments.map(async (payment) => ({ ...payment, receipts: await files(payment.receipts) }))),
  ]);
  return { ...record, bills, items, payments };
}

async function saveServerRecord(record, draft, revision = record.revision || 0, id = workspaceId) {
  const email = session?.email;
  const encoded = await encodeRecord(record);
  if (session?.email !== email) throw new Error('Sign in again before saving this purchase.');
  const data = await api('save', { id: record.id, revision, draft, record: encoded }, id);
  if (workspaceId === id && session?.email === email) useServerState(data);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('billroom', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspace');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readState() {
  return new Promise((resolve, reject) => {
    const request = database.transaction('workspace').objectStore('workspace').get('data');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveState(next) {
  if (!database) throw new Error('Browser storage is unavailable.');
  await new Promise((resolve, reject) => {
    const transaction = database.transaction('workspace', 'readwrite');
    transaction.objectStore('workspace').put(next, 'data');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
  state = next;
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

const paidOn = (purchase) => Math.round((purchase.payments || []).reduce((sum, payment) =>
  sum + (payment.reviewRequired ? 0 : Number(payment.amount || 0)), 0) * 100) / 100;
const defaultPaid = (purchase, paid = paidOn(purchase)) => purchase.paymentOverride === 'paid_default' && !paid;
const hasUnreviewedPayment = (purchase) => (purchase.payments || []).some((payment) =>
  payment.reviewRequired || (payment.receipts?.length && !payment.amount));
const reimbursementOptions = { not_reimbursed: 'Not reimbursed', reimbursed: 'Reimbursed' };
const reimbursementStatus = (purchase) => purchase.reimbursementStatus === 'reimbursed' ? 'reimbursed' : 'not_reimbursed';
const reimbursementLabel = (purchase) => reimbursementOptions[reimbursementStatus(purchase)];
const balance = (purchase) => {
  const paid = paidOn(purchase);
  if (purchase.paymentOverride === 'paid' || defaultPaid(purchase, paid)) return 0;
  return purchase.total ? Math.max(0, Math.round((Number(purchase.total) - paid) * 100) / 100) : '';
};
const recordedAmount = (purchase) => {
  const paid = paidOn(purchase);
  return money(!paid && (purchase.paymentOverride === 'paid' || defaultPaid(purchase, paid) || hasUnreviewedPayment(purchase)) ? '' : paid);
};
const pill = (status) => `<span class="pill ${status.toLowerCase().replaceAll(' ', '-')}">${esc(status)}</span>`;

function renderChrome() {
  const current = currentWorkspace();
  sidebar.innerHTML = `
    <a class="brand" href="#overview"><span class="brand-mark">${icon('receipt')}</span>Billroom</a>
    ${current ? `<button type="button" class="workspace" data-action="workspaces" aria-label="Switch or manage workspaces"><span class="workspace-icon">${icon('briefcase')}</span><span>${esc(current.name)}</span>${icon('more')}</button>` : '<div class="workspace">My workspace</div>'}
    <p class="nav-caption">Workspace</p>
    <nav class="nav-links">${Object.entries(nav).map(([id, entry]) => `<a class="nav-link" href="#${id}" ${view === id ? 'aria-current="page"' : ''}>${icon(entry.icon)}${entry.label}</a>`).join('')}</nav>
    <div class="sidebar-bottom"><button type="button" class="profile" data-action="profile" aria-label="Account settings"><span class="avatar">${esc(initials(state.profile))}</span><span><strong>${esc(state.profile)}</strong><small>${current?.kind === 'personal' ? 'Personal workspace' : current?.owner ? 'Workspace owner' : session ? 'Workspace member' : 'Local profile'}</small></span>${icon('more')}</button></div>`;
  topbar.innerHTML = `<div class="crumb"><button class="button icon-button mobile-menu" type="button" data-action="menu" aria-label="Toggle navigation" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button><span>Workspace</span>${icon('right')}<strong>${nav[view].label}</strong></div>
    <div class="top-actions"><form class="searchbox" id="global-search" role="search">${icon('search')}<input type="search" name="search" autocomplete="off" placeholder="Search purchases" aria-label="Search purchases" value="${esc(search)}"><kbd aria-hidden="true">/</kbd></form></div>`;
}

function heading(title, description, action = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}

function purchaseRow(purchase, selectable) {
  const { id, shop, reference, date, addedBy, items, total, color } = purchase;
  return `<tr>
    ${selectable ? `<td class="purchase-select"><input type="checkbox" data-select-purchase="${esc(id)}" aria-label="${esc(`Select ${shop || 'purchase'} ${reference || date}`)}" ${selectedPurchases.has(id) ? 'checked' : ''}></td>` : ''}
    <td><div class="name-cell">${tile('receipt', color)}<button type="button" class="row-link" data-action="purchase:${id}"><strong>${esc(shop || 'Unknown merchant')}</strong><small>${esc(reference || 'No bill number')}</small></button></div></td>
    <td>${formatDate(date, 'Unknown')}</td><td>${items.length} ${items.length === 1 ? 'item' : 'items'}</td>
    <td><div class="person-cell"><span class="avatar" aria-hidden="true">${esc(initials(addedBy))}</span>${esc(addedBy)}</div></td>
    <td class="amount">${money(total)}</td><td>${pill(reimbursementLabel(purchase))}</td>
    <td>${cross(`View ${shop || 'purchase'} details`, `purchase:${id}`, 'right')}</td>
  </tr>`;
}

function purchaseTable(purchases, selectable = false) {
  if (!purchases.length) return `<div class="empty">${icon('receipt')}<p>No purchases found.</p>${activeWorkspace() ? button('Add purchase', 'add', 'plus', 'primary') : ''}</div>`;
  return `<div class="table-scroll"><table aria-label="Purchases"><thead><tr>${selectable ? '<th scope="col" class="purchase-select"><input type="checkbox" id="select-visible-purchases" aria-label="Select all visible purchases"></th>' : ''}<th scope="col">Purchase</th><th scope="col">Date</th><th scope="col">Products</th><th scope="col">Added by</th><th scope="col">Total</th><th scope="col">Reimbursement</th><th scope="col"><span aria-label="Details"></span></th></tr></thead><tbody>${purchases.map((purchase) => purchaseRow(purchase, selectable)).join('')}</tbody></table></div>`;
}

function renderOverview() {
  const purchases = state.purchases;
  const pending = purchases.filter((purchase) => Number(balance(purchase)) > 0).length;
  const productCount = new Set(purchases.flatMap((purchase) => purchase.items.map((item) => item.name.trim().toLowerCase()))).size;
  const reimbursementTotals = { reimbursed: 0, not_reimbursed: 0 };
  for (const purchase of purchases) {
    reimbursementTotals[reimbursementStatus(purchase)] += Math.round(Number(purchase.total || 0) * 100);
  }
  const { reimbursed, not_reimbursed: notReimbursed } = reimbursementTotals;
  const metrics = [
    ['receipt', '', 'Total purchases', purchases.length, 'Saved purchase records'],
    ['box', 'purple', 'Products', productCount, 'Unique product names'],
    ['clock', 'amber', 'Payments due', pending, 'Purchases with a balance'],
    ['rupee', '', 'Purchase value', money((reimbursed + notReimbursed) / 100), 'Total bill value'],
    ['check', 'green', 'Reimbursed amount', money(reimbursed / 100)],
    ['rupee', 'amber', 'Not reimbursed amount', money(notReimbursed / 100)],
  ];
  return `${heading('Overview', 'Manage your purchases, products, and payment records.', activeWorkspace() ? button('Add purchase', 'add', 'plus', 'primary') : '')}
    ${activeWorkspace() ? `<section class="hero" aria-labelledby="scan-heading">
      <div class="hero-content"><span class="hero-label">${icon('sparkle')} Receipt scanner</span><h2 id="scan-heading">From receipt to record.</h2><p>Upload a bill and review the details before saving.</p>${button('Scan receipt', 'scan', 'scan', 'dark')}</div>
      <div class="hero-art" aria-hidden="true"><span class="art-orbit"></span><span class="art-card"></span><span class="paper"><b>RECEIPT</b><i class="paper-line"></i><i class="paper-line"></i><i class="paper-line"></i><i class="paper-line"></i><i class="paper-line"></i></span><span class="art-bubble">${icon('check')}</span><span class="art-sparkle">${icon('sparkle')}</span></div>
    </section>` : ''}
    <section class="metrics" aria-label="Workspace totals">${metrics.map(([glyph, color, label, value, note]) => `<article class="metric">${tile(glyph, color)}<div><div class="metric-label">${label}</div><strong class="metric-value">${value}</strong>${note ? `<small>${note}</small>` : ''}</div></article>`).join('')}</section>
    ${state.drafts.length ? `<section class="panel" style="margin-bottom: 16px"><div class="panel-header"><div><h2>Drafts</h2><p>Continue working on an unfinished purchase.</p></div><a class="button" href="#purchases">View drafts ${icon('arrow')}</a></div></section>` : ''}
    <section class="panel"><div class="panel-header"><div><h2>Recent purchases</h2><p>Your latest saved purchase records.</p></div><a class="button" href="#purchases">View all ${icon('arrow')}</a></div>
      ${purchaseTable(purchases.slice(0, 5))}
      <div class="table-footer">${Math.min(purchases.length, 5)} of ${purchases.length} purchases</div>
    </section>`;
}

function filteredPurchases() {
  return state.purchases.filter((purchase) => {
    const text = [purchase.shop, purchase.reference, purchase.addedBy, purchase.notes, ...purchase.items.map((item) => item.name)].join(' ').toLowerCase();
    return text.includes(search.trim().toLowerCase()) && (!statusFilter || reimbursementStatus(purchase) === statusFilter);
  });
}

function paginate(list, rows, label) {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(Math.max(1, listPages[list]), pageCount);
  listPages[list] = page;
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, rows.length);
  const range = end === start + 1 ? end : `${start + 1}–${end}`;
  const footer = rows.length ? `<div class="table-footer pagination">
    <span>Showing ${range} of ${rows.length} ${rows.length === 1 ? label.slice(0, -1) : label}</span>
    ${pageCount > 1 ? `<nav class="pagination-controls" aria-label="${label} pagination">
      <button type="button" class="button" data-action="list-page:-1" ${page === 1 ? 'disabled' : ''}>Previous</button>
      <span role="status">Page ${page} of ${pageCount}</span>
      <button type="button" class="button" data-action="list-page:1" ${page === pageCount ? 'disabled' : ''}>Next</button>
    </nav>` : ''}
  </div>` : '';
  return { entries: rows.slice(start, end), footer };
}

function purchaseResults() {
  const { entries, footer } = paginate('purchases', filteredPurchases(), 'purchases');
  return purchaseTable(entries, serverMode) + footer;
}

function renderPurchases() {
  return `${heading('Purchases', 'Find bills and open the products and payments linked to them.', activeWorkspace() ? button('Add purchase', 'add', 'plus', 'primary') : '')}
    <div class="stack">
      ${state.drafts.length ? `<section class="panel"><div class="panel-header"><h2>Drafts</h2></div><div class="filterbar">${state.drafts.map((draft) => button(draft.shop || 'Untitled draft', `draft:${draft.id}`, 'file')).join('')}</div></section>` : ''}
      <section class="panel"><div class="filterbar"><input type="search" id="purchase-search" placeholder="Filter by shop, product, bill number, or uploader" aria-label="Filter purchases" value="${esc(search)}"><select id="status-filter" aria-label="Filter by reimbursement"><option value="">All reimbursements</option>${Object.entries(reimbursementOptions).map(([value, label]) => `<option value="${value}" ${statusFilter === value ? 'selected' : ''}>${label}</option>`).join('')}</select>${button('Export CSV', 'export', 'download')}</div>
        ${serverMode ? `<div class="purchase-export-bar">
          <span id="purchase-selection-count" role="status"></span>
          ${button('Clear selection', 'clear-purchase-selection', null, 'text-button')}
          ${button('Create Excel', 'download-report:xlsx', 'download')}
          ${button('Create payment PDF', 'download-report:pdf', 'download')}
        </div>` : ''}
        <div id="purchase-results">${purchaseResults()}</div></section>
    </div>`;
}

function renderProducts() {
  const products = state.purchases.flatMap((purchase) => purchase.items.map((item) => ({ purchase, item })));
  const { entries, footer } = paginate('products', products, 'products');
  const rows = entries.map(({ purchase, item }) => `<tr><td><div class="name-cell">${tile('box', 'purple')}<button class="row-link" type="button" data-action="purchase:${purchase.id}"><strong>${esc(item.name)}</strong></button></div></td><td>${esc(item.quantity)} ${esc(item.unit || '')}</td><td>${esc(purchase.shop || '—')}</td><td>${formatDate(purchase.date)}</td><td>${esc(purchase.addedBy)}</td></tr>`).join('');
  return `${heading('Products', 'See what was purchased and open its linked bill.')}<section class="panel"><div class="table-scroll"><table aria-label="Products"><thead><tr><th scope="col">Product</th><th scope="col">Quantity</th><th scope="col">Shop</th><th scope="col">Purchase date</th><th scope="col">Added by</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No products yet.</td></tr>'}</tbody></table></div>${footer}</section>`;
}

function renderPayments() {
  const { entries, footer } = paginate('payments', state.purchases, 'purchases');
  const rows = entries.map((purchase) => `<tr><td><div class="name-cell">${tile('card', 'green')}<button class="row-link" type="button" data-action="purchase:${purchase.id}"><strong>${esc(purchase.shop || 'Untitled purchase')}</strong><small>${esc(purchase.reference || 'No bill number')}</small></button></div></td><td class="amount">${money(purchase.total)}</td><td class="amount">${recordedAmount(purchase)}</td><td class="amount">${money(balance(purchase))}</td><td>${pill(reimbursementLabel(purchase))}</td><td>${(!serverMode || purchase.canEdit) ? button('Edit payments', `payment-edit:${purchase.id}`) : button('View', `purchase:${purchase.id}`)}</td></tr>`).join('');
  return `${heading('Payments', 'Review balances and attach proof of payment.')}<section class="panel"><div class="table-scroll"><table aria-label="Payments"><thead><tr><th scope="col">Purchase</th><th scope="col">Bill total</th><th scope="col">Amount paid</th><th scope="col">Balance</th><th scope="col">Reimbursement</th><th scope="col"><span aria-label="Edit payments"></span></th></tr></thead><tbody>${rows || '<tr><td colspan="6">No payments to show yet.</td></tr>'}</tbody></table></div>${footer}</section>`;
}

function render() {
  if (serverMode && !session) return renderAuth();
  sidebar.hidden = false;
  topbar.hidden = false;
  main.classList.remove('auth-main');
  const hash = location.hash.slice(1);
  view = Object.hasOwn(nav, hash) ? hash : 'overview';
  renderChrome();
  const workspace = currentWorkspace();
  const banner = workspace?.purgeAfter ? `<div class="notice workspace-trash-banner">
    <p><strong>${esc(workspace.name)} is in Trash.</strong> You can view it until ${esc(trashDeadline(workspace))}.</p>
    ${button('Restore workspace', `workspace-restore:${workspace.id}`)}
  </div>` : '';
  main.innerHTML = banner + { overview: renderOverview, purchases: renderPurchases, products: renderProducts, payments: renderPayments }[view]();
  if (view === 'purchases') syncPurchaseSelection();
}

function syncPurchaseSelection() {
  const counter = document.querySelector('#purchase-selection-count');
  if (!counter) return;
  const visible = [...main.querySelectorAll('[data-select-purchase]')];
  for (const checkbox of visible) checkbox.checked = selectedPurchases.has(checkbox.dataset.selectPurchase);
  const count = visible.filter((checkbox) => checkbox.checked).length;
  const all = document.querySelector('#select-visible-purchases');
  if (all) {
    all.checked = count === visible.length && count > 0;
    all.indeterminate = count > 0 && count < visible.length;
  }
  counter.textContent = selectedPurchases.size ? `${selectedPurchases.size} selected${count < selectedPurchases.size ? ` · ${selectedPurchases.size - count} outside this view` : ''}` :
    'Tick purchases to export';
  for (const control of main.querySelectorAll('[data-action^="download-report:"]')) {
    control.disabled = exporting || !selectedPurchases.size;
  }
  main.querySelector('[data-action="clear-purchase-selection"]').hidden = !selectedPurchases.size;
}

function renderPurchaseResults() {
  document.querySelector('#purchase-results').innerHTML = purchaseResults();
  syncPurchaseSelection();
}

function moveListPage(direction) {
  if (!Object.hasOwn(listPages, view)) return;
  listPages[view] += direction;
  if (view === 'purchases') renderPurchaseResults();
  else render();
  const nextControl = main.querySelector(`[data-action="list-page:${direction}"]:enabled`);
  (nextControl || main.querySelector('.pagination-controls button:enabled'))?.focus();
}

async function downloadReport(format) {
  if (exporting || !selectedPurchases.size) return;
  exporting = true;
  syncPurchaseSelection();
  try {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { ...workspaceHeaders(), 'Content-Type': 'application/json', 'X-Billroom-Request': '1' },
      body: JSON.stringify({ ids: [...selectedPurchases], format }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Could not create the export.');
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = format === 'xlsx' ? 'billroom-purchases.xlsx' : 'billroom-payments.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    notify(error.message);
  } finally {
    exporting = false;
    syncPurchaseSelection();
  }
}

function showDialog(title, subtitle, content) {
  dialog.innerHTML = `<div class="dialog-header"><div><h2 id="dialog-title">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>${cross('Close dialog', 'close')}</div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function blankPurchase() {
  const purchase = { id: makeId(), date: today(), shop: '', reference: '', total: '', notes: '', bills: [], items: [{ name: '', quantity: '1', photos: [] }], payments: [] };
  defaultPurchaseDates.add(purchase);
  return purchase;
}

function field(label, name, value = '', options = '') {
  return `<label class="field">${esc(label)}<input name="${name}" value="${esc(value)}" ${options}></label>`;
}

function attachmentList(files, path, editable = false) {
  if (!files?.length) return '';
  return `<div class="file-chips">${files.map((file, index) => `<button type="button" class="file-chip" aria-label="View ${esc(file.name)}" data-action="preview:${path}.${index}">${icon('file')}<span>${esc(file.name)}</span><strong>View</strong></button>${editable ? `<button type="button" class="file-chip remove-file" aria-label="Remove ${esc(file.name)}" data-action="remove-file:${path}.${index}">${icon('close')}</button>` : ''}`).join('')}</div>`;
}

function fileField(label, path, files, accept = 'image/*,application/pdf') {
  const checkable = path === 'bills' && serverMode;
  const paymentIndex = path.match(/^payments\.(\d+)\.receipts$/)?.[1];
  const busy = (checkable && editor.billPending) || editor.payments[paymentIndex]?.scanPending;
  const reading = scanner && (checkable || paymentIndex !== undefined) ? ' · Read with OpenAI' :
    checkable ? ' · Read in this browser' : '';
  return `<label class="field full">${esc(label)} <span class="hint">Optional${reading}</span><input type="file" accept="${accept}" multiple data-attachments="${path}" ${busy ? 'disabled' : ''}></label>
    ${serverMode ? `<div>${button('Receive via QR', `receive:${path}`, 'qr')}</div>` : ''}${attachmentList(files, path, true)}`;
}

function missingProductPhoto(item) {
  return item.kind === 'product' && !item.photos?.length;
}

function evidencePrompt() {
  if (editor.billPending) return '';
  const bills = editor.bills || [];
  const withoutBill = editor.evidencePrompt === 'without-bill' && !bills.length;
  const forProducts = editor.evidencePrompt === 'products' && editor.items.some(missingProductPhoto);
  const needsPhoto = forProducts || (withoutBill && !editor.items.some((item) => item.photos?.length));
  const needsPayment = withoutBill && !editor.payments.some((payment) => payment.receipts?.length);
  if (needsPhoto || needsPayment) {
    const title = withoutBill ? 'Record without a bill' : 'Add product photos?';
    const description = withoutBill
      ? 'A product photo or payment receipt can help document this purchase. Both are optional.'
      : 'You can attach photos to the physical items on this bill.';
    return `<section class="evidence-prompt" id="evidence-prompt" aria-label="${esc(title)}">
      <strong>${esc(title)}</strong><p>${esc(description)}</p>
      <div class="evidence-actions">
        ${needsPhoto ? button('Add product photos', 'evidence-photo', 'plus') : ''}
        ${button('Skip', 'evidence-skip', null, 'text-button')}
      </div>
    </section>`;
  }
  if (!bills.length && !withoutBill) return `<div>${button('No bill available', 'without-bill', null, 'text-button')}</div>`;
  return '';
}

function focusAttachment(path) {
  openEditorTab(path.startsWith('items.') ? 'items' : path.startsWith('payments.') ? 'payments' : 'details');
  const input = dialog.querySelector(`[data-attachments="${path}"]`);
  if (!input) return;
  input.scrollIntoView({ block: 'center' });
  input.focus({ preventScroll: true });
  input.click();
}

function blankPayment() {
  return { amount: '', date: editor.date, method: '', reference: '', receipts: [] };
}

function comparePayment(purchase, payment) {
  if (payment.scanPending) return { message: 'Checking the payment receipt…' };
  if (['failed', 'pending', 'not_payment'].includes(payment.receiptStatus)) {
    return { message: 'Use a receipt for a completed payment to check the match.' };
  }
  if (purchase.total == null || purchase.total === '' || !Number.isFinite(Number(purchase.total))) {
    return { message: 'Enter the bill total to check the payment match.' };
  }
  const amount = Math.round(Number(payment.amount) * 100);
  if (!Number.isFinite(amount) || amount <= 0) return { message: 'Enter the payment amount to check the match.' };

  const otherPayments = paidOn({ payments: purchase.payments.filter((other) => other !== payment) });
  const remaining = Math.max(0, Math.round(Number(purchase.total) * 100) - Math.round(otherPayments * 100));
  const difference = remaining - amount;
  if (difference > 0) return { message: `Partial payment. ${money(difference / 100)} would remain due.` };
  if (difference < 0) return { message: `Payment exceeds the balance due by ${money(-difference / 100)}.`, over: true };
  return { message: 'Payment matches the balance due.' };
}

function paymentMatchLine(payment, index) {
  return `<p class="section-note" data-payment-match="${index}" role="status">${esc(comparePayment(editor, payment).message)}</p>`;
}

function itemFields(item, index) {
  return `<div class="repeat-row" data-item="${index}">
    <div class="repeat-heading"><span>Item ${index + 1}</span>${editor.items.length > 1 ? cross(`Remove item ${index + 1}`, `remove-item:${index}`) : ''}</div>
    <div class="field-grid">
      ${field('Product or service name', 'name', item.name, 'required list="product-names"')}
      ${field('Quantity', 'quantity', item.quantity, 'type="number" min="0.001" step="any" required')}
      ${field('Unit', 'unit', item.unit, 'placeholder="e.g. pieces, boxes"')}
      ${field('Unit price (₹)', 'price', item.price, 'type="number" min="0" step="0.01"')}
      ${item.kind !== 'service' || item.photos?.length ? `<div class="field full">${fileField('Product photos', `items.${index}.photos`, item.photos, 'image/*')}</div>` : ''}
    </div>
  </div>`;
}

function paymentFields(payment, index) {
  const methods = ['', 'UPI', 'PhonePe', 'Google Pay', 'Paytm', 'Card', 'Cash', 'Bank transfer', 'Other'];
  if (payment.method && !methods.includes(payment.method)) methods.push(payment.method);
  const canConfirm = payment.reviewRequired && !['failed', 'pending', 'not_payment'].includes(payment.receiptStatus);
  const blocked = payment.reviewRequired && !canConfirm;
  return `<div class="repeat-row" data-payment="${index}">
    <div class="repeat-heading"><span>Payment ${index + 1}</span>${cross(`Remove payment ${index + 1}`, `remove-payment:${index}`)}</div>
    <div class="field-grid">
      ${field('Amount paid (₹)', 'amount', payment.amount, 'type="number" min="0.01" step="0.01"')}
      ${field('Payment date', 'date', payment.date, 'type="date"')}
      <label class="field">Payment method<select name="method">${methods.map((method) => `<option value="${esc(method)}" ${method === (payment.method || '') ? 'selected' : ''}>${esc(method || 'Select a method')}</option>`).join('')}</select></label>
      ${field('Transaction reference', 'reference', payment.reference)}
      <div class="field full">${fileField('Payment receipt or screenshot', `payments.${index}.receipts`, payment.receipts)}</div>
      <div class="field full">${paymentMatchLine(payment, index)}</div>
      ${payment.scanNote || payment.reviewRequired ? `<div class="notice field full" role="status">${esc(payment.scanNote ||
        (blocked ? 'This proof did not show a completed payment. Add a successful receipt or record a separate payment.' :
          'Check the amount and confirm this payment to update the balance.'))}</div>` : ''}
      <div class="evidence-actions field full">
        ${scanner && payment.receipts?.length && !payment.scanPending ? button('Read payment receipt', `scan-payment:${index}`, 'scan') : ''}
        ${canConfirm && !payment.scanPending ? button('Confirm payment', `confirm-payment:${index}`, 'check', 'primary') : ''}
      </div>
    </div>
  </div>`;
}

function editorTitle() {
  if (state.purchases.some((purchase) => purchase.id === editor.id)) return 'Edit purchase';
  return editor.scan ? 'Review receipt' : 'Add purchase';
}

const editorTabs = { details: 'Details', items: 'Items', payments: 'Payment' };

function openEditorTab(tab) {
  if (!Object.hasOwn(editorTabs, tab)) return;
  editorTab = tab;
  dialog.querySelectorAll('[data-editor-section]').forEach((panel) => {
    panel.hidden = panel.dataset.editorSection !== tab;
  });
  dialog.querySelectorAll('[data-editor-tab]').forEach((control) => {
    control.setAttribute('aria-pressed', String(control.dataset.editorTab === tab));
  });
}

function paymentSummary() {
  return `<p class="section-note">Balance ${money(balance(editor))} · Recorded payments ${recordedAmount(editor)}</p>`;
}

function editorIsReading() {
  return editor.billPending || editor.payments.some((payment) => payment.scanPending);
}

function showEditor() {
  const formTop = dialog.scrollTop;
  const existing = state.purchases.some((purchase) => purchase.id === editor.id);
  const ownDraft = editor.canDelete && state.drafts.some((draft) => draft.id === editor.id);
  const names = new Set(state.purchases.flatMap((purchase) => purchase.items.map((item) => item.name)));
  showDialog(editorTitle(), '', `
    <form id="purchase-form" novalidate>
      <div class="editor-tabs" role="group" aria-label="Purchase sections">
        ${Object.entries(editorTabs).map(([tab, label]) => `<button type="button" class="editor-tab" data-editor-tab="${tab}" data-action="editor-tab:${tab}" aria-controls="editor-${tab}" aria-pressed="${editorTab === tab}">${label}${tab === 'payments' ? ` <span id="editor-payment-pill">${pill(reimbursementLabel(editor))}</span>` : ''}</button>`).join('')}
      </div>
      <div class="dialog-body">
        <label class="attachment-option"><input id="editor-keep-original" type="checkbox" ${keepOriginalImages.has(editor) ? 'checked' : ''}> Keep original images</label>
        ${billBatch ? `<div><p><strong>Bill ${billBatch.index + 1} of ${billBatch.groups.length}</strong></p>
          <p class="section-note">${esc(billBatch.groups[billBatch.index].map((file) => file.name).join(', '))}</p></div>` : ''}
        <fieldset class="form-section" id="editor-details" data-editor-section="details"><legend>Purchase details</legend>
        ${editor.scan ? `<p class="notice">${esc(editor.scanNote || ({ sample: 'Sample details filled in. Review and edit the fields before saving.', live: 'Review the suggested details before saving. Blank fields need your input.', upload: 'Receipt attached. Enter the details to complete the draft.' })[editor.scan])}</p>` : ''}
        <div class="notice" id="duplicate-message" hidden></div><div class="field-grid" id="purchase-fields">
          ${field('Shop or provider', 'shop', editor.shop, 'placeholder="Unknown"')}
          <label class="field">Purchase date
            <input name="date" type="date" value="${esc(editor.date)}" aria-describedby="purchase-date-unknown">
            <span class="hint" id="purchase-date-unknown" ${editor.date ? 'hidden' : ''}>Unknown</span>
          </label>
          ${field('Bill or booking reference', 'reference', editor.reference)}
          ${field('Bill total (₹)', 'total', editor.total, 'type="number" min="0" step="0.01"')}
          <details class="field full" ${editor.notes ? 'open' : ''}><summary>Notes</summary><textarea aria-label="Notes" name="notes" placeholder="Project, location, or anything worth remembering">${esc(editor.notes)}</textarea></details>
          <div class="field full">
            ${fileField('Bill photos or PDFs', 'bills', editor.bills)}
            ${editor.billNote ? `<div class="notice" role="${editor.billRejected ? 'alert' : 'status'}">${esc(editor.billNote)}</div>` : ''}
            ${attachmentList(rejectedBillFiles.get(editor), 'rejected-bills')}
            ${serverMode && editor.bills?.length && !editor.billPending ? `<div>${button('Read attached bill', 'read-attached', 'scan')}</div>` : ''}
            ${evidencePrompt()}
          </div>
          <div class="field full">
            <label class="field">Payment receipt or screenshot <span class="hint">Optional${scanner ? ' · Read with OpenAI' : ''}</span>
              <input id="details-payment-files" type="file" accept="image/*,application/pdf" multiple ${editor.payments.some((payment) => payment.scanPending) ? 'disabled' : ''}>
            </label>
            ${editor.payments.map((payment, index) => payment.receipts?.length ? `<div>
              ${attachmentList(payment.receipts, `payments.${index}.receipts`, true)}
              ${paymentMatchLine(payment, index)}
            </div>` : '').join('')}
            ${editor.payments.some((payment) => payment.receipts?.length) ? `<div>${button('Review payment', 'editor-tab:payments', null, 'text-button')}</div>` : ''}
          </div>
        </div></fieldset>
        <fieldset class="form-section" id="editor-items" data-editor-section="items"><legend>Products and services</legend>
          <datalist id="product-names">${[...names].map((name) => `<option value="${esc(name)}"></option>`).join('')}</datalist>
          ${editor.items.map(itemFields).join('')}${button('Add item', 'add-item', 'plus')}
        </fieldset>
        <fieldset class="form-section" id="editor-payments" data-editor-section="payments"><legend>Payment</legend>
          <label class="field">Reimbursement status
            <select id="editor-reimbursement" name="reimbursementStatus">${Object.entries(reimbursementOptions).map(([value, label]) =>
              `<option value="${value}" ${reimbursementStatus(editor) === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </label>
          <div class="payment-summary" id="editor-payment-summary" aria-live="polite">${paymentSummary()}</div>
          <div class="evidence-actions payment-actions">
            ${button('Add payment receipt', 'evidence-payment', 'upload')}
            ${button('Enter payment manually', 'add-payment', 'plus')}
          </div>
          ${editor.payments.map(paymentFields).join('')}
        </fieldset>
      </div>
      <div class="dialog-footer">${ownDraft ? button('Delete draft', `delete-start:${editor.id}`, null, 'danger-text push-left') : ''}${!existing ? button('Save draft', 'save-draft', 'file', ownDraft ? '' : 'push-left') : ''}${billBatch ? button('Skip bill', 'skip-batch-bill') : button('Cancel', 'close')}<button class="button primary" type="submit">Save purchase</button></div>
    </form>`);
  dialog.scrollTop = formTop;
  openEditorTab(editorTab);
  if (editorIsReading()) {
    dialog.querySelectorAll('[data-action="save-draft"], [data-action^="receive:"], [data-action^="preview:"], [data-action^="remove-file:bills."], [data-action^="delete-start:"], button[type="submit"]').forEach((control) => {
      control.disabled = true;
    });
  }
  updateDuplicateWarning();
}

function readFields(container, fields) {
  return Object.fromEntries(fields.map((name) => [name, container.querySelector(`[name="${name}"]`).value.trim()]));
}

function captureEditor() {
  const form = document.querySelector('#purchase-form');
  if (!form) return;
  Object.assign(editor, readFields(form.querySelector('#purchase-fields'), ['shop', 'date', 'reference', 'total', 'notes']));
  editor.reimbursementStatus = form.elements.reimbursementStatus.value;
  form.querySelectorAll('[data-item]').forEach((row, index) => {
    Object.assign(editor.items[index], readFields(row, ['name', 'quantity', 'unit', 'price']));
  });
  form.querySelectorAll('[data-payment]').forEach((row, index) => {
    Object.assign(editor.payments[index], readFields(row, ['amount', 'date', 'method', 'reference']));
  });
}

function refreshPaymentSummary() {
  const summary = dialog.querySelector('#editor-payment-summary');
  if (!summary) return;
  dialog.querySelector('#editor-payment-pill').innerHTML = pill(reimbursementLabel(editor));
  summary.innerHTML = paymentSummary();
  dialog.querySelectorAll('[data-payment-match]').forEach((line) => {
    const { message } = comparePayment(editor, editor.payments[Number(line.dataset.paymentMatch)]);
    if (line.textContent !== message) line.textContent = message;
  });
}

function updateDuplicateWarning() {
  const warning = document.querySelector('#duplicate-message');
  if (!warning) return;
  const { shop, reference } = readFields(document.querySelector('#purchase-fields'), ['shop', 'reference']);
  const duplicate = shop && reference && state.purchases.find((purchase) => purchase.id !== editor.id &&
    purchase.shop.toLowerCase() === shop.toLowerCase() && purchase.reference.toLowerCase() === reference.toLowerCase());
  warning.hidden = !duplicate;
  if (duplicate) warning.textContent = `A purchase from ${duplicate.shop} already uses bill number ${duplicate.reference}. Check your entry before saving.`;
}

function scanDialog() {
  showDialog('Scan bills', 'Upload bill photos or PDFs. You can review and save each bill as a separate purchase.', `
    <div class="dialog-body"><div class="dropzone" id="receipt-dropzone">
      ${tile('upload')}<strong>Drop receipt files here</strong><p>${scanner ? 'Selected files are sent to OpenAI to suggest purchase details.' : serverMode ? 'Billroom reads receipt photos and PDFs in your browser.' : 'Attach bill photos or PDFs and enter the details manually.'}</p>
      <div class="evidence-actions">${button('Choose files', 'select-receipt', 'upload', 'primary')}${serverMode ? button('Receive via QR', 'scan-by-phone', 'qr') : ''}</div><input type="file" id="scan-files" accept="image/*,application/pdf" multiple hidden>
      <label class="attachment-option"><input id="scan-keep-original" type="checkbox"> Keep original images</label>
    </div></div>
    <div class="dialog-footer">${button('Try sample autofill', 'sample-scan', 'sparkle', 'push-left')}${button('Cancel', 'close')}</div>`);
  const dropzone = document.querySelector('#receipt-dropzone');
  dropzone.addEventListener('dragover', (event) => { event.preventDefault(); dropzone.classList.add('dragging'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('dragging');
    scanFiles(event.dataTransfer.files);
  });
}

function addPurchaseDialog() {
  showDialog('Add purchase', 'Choose how to start. You can edit the details before saving.', `
    <div class="dialog-body purchase-options">
      <button class="purchase-option" type="button" data-action="scan">
        ${tile('upload')}<strong>Upload bills</strong><span>Use photos, PDFs, or a phone QR code.</span>
      </button>
      <button class="purchase-option" type="button" data-action="manual-add">
        ${tile('file')}<strong>Enter manually</strong><span>Type the details and add optional proof.</span>
      </button>
    </div>
    <div class="dialog-footer">${button('Cancel', 'close')}</div>`);
}

function usableFiles(files, imageOnly = false) {
  const chosen = [...files];
  const supported = chosen.filter((file) => file.type.startsWith('image/') ||
    (!imageOnly && (file.type === 'application/pdf' || (!file.type && /\.pdf$/i.test(file.name)))));
  if (chosen.length !== supported.length) notify(imageOnly ? 'Choose an image for product photos.' : 'Choose image or PDF files.');
  return supported;
}

async function preparePickedImages(files, keepOriginal, container) {
  if (keepOriginal || !files.some(BillroomImages.canOptimize)) return files;
  container.inert = true;
  container.setAttribute('aria-busy', 'true');
  try {
    return await BillroomImages.prepare(files, false);
  } finally {
    container.inert = false;
    container.removeAttribute('aria-busy');
  }
}

function abandonTransfer() {
  const current = transfer;
  if (!current) return;
  transfer = undefined;
  clearTimeout(current.timer);
  if (current.token) api('transfers/' + current.token, {}).catch(() => {});
}

function backFromTransfer() {
  const fromScanner = transfer?.fromScanner;
  const scrollTop = transfer?.scrollTop || 0;
  abandonTransfer();
  if (fromScanner) scanDialog();
  else showEditor();
  dialog.scrollTop = scrollTop;
}

async function pollTransfer(current) {
  if (transfer !== current) return;
  const status = document.querySelector('#transfer-status');
  if (!status) return;
  if (Date.now() >= current.expires * 1000) {
    status.textContent = 'This link has expired. Go back to generate a new code.';
    return;
  }
  try {
    const { files } = await api('transfers/' + current.token);
    if (transfer !== current) return;
    if (files.length) {
      const parts = current.path.split('.');
      const key = parts.pop();
      const owner = parts.length ? resolvePath(editor, parts.join('.')) : editor;
      const received = files.map(({ name, type, data }) => {
        const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
        return new File([bytes], name, { type });
      });
      backFromTransfer();
      if (current.fromScanner) scanFiles(received, true);
      else if (key === 'bills') reviewBillFiles(received);
      else if (key === 'receipts') addPaymentReceipts(Number(parts[1]), received);
      else {
        owner[key] = [...(owner[key] || []), ...received];
        showEditor();
        notify(files.length === 1 ? 'File received. Save the purchase to keep it.' : `${files.length} files received. Save the purchase to keep them.`);
      }
      return;
    }
    status.textContent = 'Waiting for files…';
  } catch (error) {
    if (transfer !== current) return;
    status.textContent = error.message;
    if (error.message.includes('expired')) return;
  }
  current.timer = setTimeout(() => pollTransfer(current), 1500);
}

async function showTransfer(path, fromScanner = false) {
  captureEditor();
  const current = { path, fromScanner, scrollTop: dialog.scrollTop };
  transfer = current;
  const kind = path === 'bills' ? 'bill' : path.startsWith('items.') ? 'product' : 'payment';
  const attachTo = { bill: 'Bill attachments', product: 'Product photos', payment: 'Payment receipts' }[kind];
  const footer = `<div class="dialog-footer">${button(fromScanner ? 'Back to scanner' : 'Back to purchase', 'receive-back')}</div>`;
  showDialog('Receive via QR', attachTo, `<div class="dialog-body"><p role="status">Creating an upload link…</p></div>${footer}`);
  try {
    const result = await api('transfers', { kind });
    if (transfer !== current) {
      api('transfers/' + result.token, {}).catch(() => {});
      return;
    }
    Object.assign(current, result);
    showDialog('Receive via QR', attachTo, `
      <div class="dialog-body transfer-body">
        <p>Scan with your phone camera, then take a photo or select files. You can also open the link on another computer.</p>
        <img class="transfer-qr" src="data:image/svg+xml;base64,${esc(result.qr)}" width="220" height="220" alt="QR code for the Billroom upload link">
        <p id="transfer-status" role="status">Waiting for files…</p>
        <div class="transfer-link"><label class="field">One-time upload link<input id="transfer-url" value="${esc(result.url)}" readonly></label>${button('Copy link', 'copy-transfer')}</div>
        <p class="section-note">The link expires in 10 minutes. Keep this dialog open while sending.</p>
      </div>${footer}`);
    pollTransfer(current);
  } catch (error) {
    if (transfer !== current) return;
    showDialog('Receive via QR', attachTo, `<div class="dialog-body"><div class="notice">${esc(error.message)}</div></div>${footer}`);
  }
}

async function copyTransfer() {
  const input = document.querySelector('#transfer-url');
  try {
    await navigator.clipboard.writeText(input.value);
    notify('Upload link copied.');
  } catch {
    input.focus();
    input.select();
    if (document.execCommand('copy')) notify('Upload link copied.');
    else notify('Use your browser’s copy command to copy the selected link.');
  }
}

async function scanFiles(files, viaQR = false) {
  const chosen = usableFiles(files);
  if (!chosen.length) return;
  if (chosen.length > 20) {
    notify('Choose up to 20 files at a time.');
    return;
  }
  const dropzone = dialog.querySelector('#receipt-dropzone');
  const keepOriginal = dialog.querySelector('#scan-keep-original')?.checked;
  const bills = viaQR ? chosen : await preparePickedImages(chosen, keepOriginal, dropzone);
  if (!dialog.open || (!viaQR && !dropzone.isConnected)) return;
  if (!bills.length) return;
  if (bills.length === 1) {
    openBillScan(bills);
    return;
  }
  billBatch = { files: bills };
  showDialog('Group bill files', 'Each file starts as a separate bill. Choose the same bill number for files that belong together.', `
    <form id="bill-batch-form">
      <div class="dialog-body">
        <p class="notice" id="bill-batch-error" role="alert" hidden></p>
        ${bills.map((file, index) => `<label class="field repeat-row">${esc(file.name)}
          <select name="group">${bills.map((_, group) => `<option value="${group}" ${index === group ? 'selected' : ''}>Bill ${group + 1}</option>`).join('')}</select>
        </label>`).join('')}
      </div>
      <div class="dialog-footer">${button('Cancel', 'close')}<button type="submit" class="button primary">Review bills</button></div>
    </form>`);
}

function startBillBatch(form) {
  const groups = new Map();
  const choices = new FormData(form).getAll('group');
  billBatch.files.forEach((file, index) => {
    const choice = choices[index];
    if (!groups.has(choice)) groups.set(choice, []);
    groups.get(choice).push(file);
  });
  const bills = [...groups.values()];
  if (bills.some((files) => files.length > 8 || (files.length > 1 &&
      files.reduce((size, file) => size + file.size, 0) > 24 * 1024 * 1024))) {
    const error = form.querySelector('#bill-batch-error');
    error.textContent = 'A bill group can contain up to eight files and 24 MB. Adjust the groups or select fewer pages.';
    error.hidden = false;
    return;
  }
  billBatch = { groups: bills, index: 0, saved: 0, drafts: 0, skipped: 0, saving: false };
  openBillScan(bills[0]);
}

function advanceBillBatch(outcome) {
  billBatch[outcome]++;
  billBatch.index++;
  if (billBatch.index < billBatch.groups.length) {
    openBillScan(billBatch.groups[billBatch.index]);
    return;
  }
  const { saved, drafts, skipped } = billBatch;
  billBatch = undefined;
  showDialog('Finished reviewing bills', '', `
    <div class="dialog-body"><p>${saved} saved · ${drafts} saved as drafts · ${skipped} skipped</p></div>
    <div class="dialog-footer"><a class="button primary" href="#purchases" data-action="close">View purchases</a></div>`);
}

function openBillScan(bills) {
  editorTab = 'details';
  editor = { ...blankPurchase(), date: '' };
  if (!serverMode) {
    editor.scan = 'upload';
    attachBills(editor, bills);
  }
  showEditor();
  if (serverMode) reviewBillFiles(bills);
}

function attachBills(purchase, bills) {
  if (!bills.length) return;
  if (!purchase.bills?.length && !purchase.paymentOverride &&
      !state.purchases.some((saved) => saved.id === purchase.id)) {
    purchase.paymentOverride = 'paid_default';
  }
  purchase.bills = [...(purchase.bills || []), ...bills];
}

async function attachmentFile(file) {
  if (!file.id) return file;
  const response = await fetch('/api/files/' + encodeURIComponent(file.id), { headers: workspaceHeaders() });
  if (!response.ok) throw new Error('The attachment could not be opened.');
  return new File([await response.blob()], file.name, { type: file.type });
}

async function analyzeBillFiles(files) {
  if (scanner) {
    try {
      const result = await api('scan', { files: await Promise.all(files.map(encodeFile)) });
      if (['receipt', 'not_receipt', 'unreadable'].includes(result.classification)) return result;
    } catch {
      // Use the built-in reader if the configured service cannot complete this scan.
    }
  }
  const { readReceipt } = await import('./receipt_scan.mjs');
  return readReceipt(files);
}

function applyBillSuggestions(draft, result) {
  for (const key of ['shop', 'reference']) {
    if (!draft[key] && typeof result[key] === 'string') draft[key] = result[key].trim().slice(0, 160);
  }
  if (!draft.total && /^\d{1,9}(?:\.\d{1,2})?$/.test(result.total)) draft.total = result.total;
  if (!draft.date || defaultPurchaseDates.has(draft)) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(result.date) ? new Date(`${result.date}T00:00:00Z`) : null;
    draft.date = date && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === result.date && date.getUTCFullYear() > 0
      ? result.date : '';
    defaultPurchaseDates.delete(draft);
  }
  const [first] = draft.items;
  const untouched = draft.items.length === 1 && !first.name && first.quantity === '1' && !first.unit && !first.price && !first.photos?.length;
  const suggestions = Array.isArray(result.items) ? result.items.filter((item) => item?.name?.trim()).slice(0, 150) : [];
  if (untouched && suggestions.length) {
    draft.items = suggestions.map(({ name, quantity, unit, price }) => ({
      name: name.trim().slice(0, 160),
      quantity: /^\d{1,9}(?:\.\d+)?$/.test(quantity) && Number(quantity) >= 0.001 ? String(quantity) : '',
      unit: typeof unit === 'string' ? unit.trim().slice(0, 160) : '',
      price: /^\d{1,9}(?:\.\d{1,2})?$/.test(price) ? String(price) : '',
      photos: [],
    }));
  }
  const kinds = new Map(suggestions.filter((item) => ['product', 'service'].includes(item.kind))
    .map((item) => [item.name.trim().toLowerCase(), item.kind]));
  for (const item of draft.items) {
    const kind = kinds.get(item.name.trim().toLowerCase());
    if (kind) item.kind = kind;
  }
  const hasSuggestedProduct = draft.items.some((item) =>
    kinds.get(item.name.trim().toLowerCase()) === 'product' && missingProductPhoto(item));
  draft.evidencePrompt = !draft.skippedProductPhotos && hasSuggestedProduct ? 'products' : '';
  const warnings = Array.isArray(result.warnings) ? result.warnings.filter((warning) => typeof warning === 'string') : [];
  if (!untouched && suggestions.length) warnings.push('The item rows you already entered were kept.');
  return ['Bill recognized. Review the suggested details before saving.', ...warnings].join(' ');
}

async function reviewBillFiles(bills, attach = true) {
  const draft = editor;
  if (!bills?.length || draft.billPending) return;
  captureEditor();
  draft.billRejected = false;
  rejectedBillFiles.delete(draft);
  const sizeInvalid = bills.some((file) => !file.id && (!file.size || file.size > 8 * 1024 * 1024));
  if (sizeInvalid || bills.length > 8) {
    draft.billRejected = true;
    draft.billNote = 'Choose up to eight bill images or PDFs, each no larger than 8 MB.';
    if (attach) rejectedBillFiles.set(draft, bills);
    showEditor();
    return;
  }
  draft.billPending = true;
  draft.billNote = 'Checking the bill and reading its details…';
  showEditor();
  let result;
  try {
    result = await analyzeBillFiles(await Promise.all(bills.map(attachmentFile)));
  } catch {
    result = { classification: 'unavailable' };
  }
  if (editor !== draft || !dialog.open || !document.querySelector('#purchase-form')) return;
  captureEditor();
  draft.billPending = false;
  draft.billRejected = result.classification !== 'receipt';
  if (draft.billRejected) {
    if (attach) rejectedBillFiles.set(draft, bills);
    const messages = {
      not_receipt: 'This does not look like a purchase bill. For a PhonePe or bank screenshot, use Add payment receipt in the Payment section.',
      unreadable: 'Billroom could not read a purchase bill in these files. Try a clearer photo or an unlocked PDF.',
      page_limit: 'This bill has more than 12 pages. Upload the pages with the purchase details.',
      unavailable: 'The bill reader could not complete this check. Try again or enter the purchase manually.',
    };
    draft.billNote = [messages[result.classification] || messages.unreadable,
      attach ? 'The files were not attached.' : 'The existing attachments are still in this purchase.'].join(' ');
  } else {
    if (attach) attachBills(draft, bills);
    draft.billNote = applyBillSuggestions(draft, result);
  }
  showEditor();
}

function addPaymentReceipts(index, files) {
  if (!files.length) return;
  const payment = editor.payments[index];
  payment.receipts = [...(payment.receipts || []), ...files];
  if (!confirmedPayments.has(payment) || payment.reviewRequired) {
    payment.reviewRequired = true;
    payment.receiptStatus = '';
  }
  if (scanner) scanPayment(index, files);
  else {
    payment.scanNote = payment.reviewRequired ? 'Receipt attached. Enter and confirm the amount to update the balance.' : 'Receipt attached.';
    showEditor();
  }
}

async function scanPayment(index, receipts = editor.payments[index].receipts) {
  captureEditor();
  const draft = editor;
  const payment = draft.payments[index];
  if (payment.scanPending || !receipts?.length) return;
  const recorded = confirmedPayments.has(payment) && Number(payment.amount) > 0 && !payment.reviewRequired;
  payment.scanPending = true;
  payment.scanNote = 'Checking the payment receipt…';
  if (!recorded) payment.reviewRequired = true;
  showEditor();
  try {
    const files = await Promise.all(receipts.map(async (file) => encodeFile(await attachmentFile(file))));
    const result = await api('scan', { files, payment: true });
    if (editor !== draft || !dialog.open || !document.querySelector('#purchase-form') || !draft.payments.includes(payment)) return;
    captureEditor();
    const status = result.classification || 'unreadable';
    if (!recorded) payment.receiptStatus = status;
    if (status === 'successful') {
      for (const key of ['amount', 'date', 'method', 'reference']) {
        if ((!payment[key] || (key === 'date' && payment[key] === draft.date)) && result[key]) payment[key] = result[key];
      }
    }
    const messages = {
      successful: recorded ? 'Payment receipt read. Review the details.' : 'Payment receipt read. Check the amount, then choose Confirm payment.',
      failed: 'The receipt shows a failed or reversed payment.',
      pending: 'The receipt shows a pending payment.',
      not_payment: 'This file did not look like proof of payment.',
      unreadable: 'The receipt could not be read. Check it and enter the amount manually.',
    };
    payment.scanNote = [messages[status] || messages.unreadable, ...(result.warnings || [])].join(' ');
  } catch {
    if (editor === draft && dialog.open) captureEditor();
    payment.scanNote = 'Automatic reading could not finish. Check the receipt and enter the amount manually.';
  } finally {
    payment.scanPending = false;
    if (editor === draft && dialog.open && document.querySelector('#purchase-form') && draft.payments.includes(payment)) {
      showEditor();
    }
  }
}

function confirmPayment(index) {
  captureEditor();
  const payment = editor.payments[index];
  if (['failed', 'pending', 'not_payment'].includes(payment.receiptStatus)) return;
  if (!Number(payment.amount) || !dialog.querySelector(`[data-payment="${index}"] [name="amount"]`).reportValidity()) {
    notify('Enter a valid amount to confirm the payment.');
    return;
  }
  const reference = payment.reference.trim().toLowerCase();
  if (reference && editor.payments.some((other) => other !== payment && !other.reviewRequired && Number(other.amount) > 0 &&
      other.reference?.trim().toLowerCase() === reference)) {
    notify('A payment with this transaction reference is already recorded.');
    return;
  }
  const match = comparePayment(editor, payment);
  if (match.over && !window.confirm(`${match.message} Confirm this overpayment?`)) return;
  payment.reviewRequired = false;
  confirmedPayments.add(payment);
  payment.scanNote = 'Payment confirmed.';
  if (editor.paymentOverride === 'unpaid') editor.paymentOverride = '';
  showEditor();
}

function showDetail(id) {
  const purchase = [...state.purchases, ...state.drafts].find((entry) => entry.id === id);
  if (!purchase) return;
  editor = purchase;
  const detail = (label, value) => `<div><span>${label}</span><strong>${esc(value)}</strong></div>`;
  showDialog(purchase.shop || 'Unknown merchant', `${purchase.reference || 'No bill number'} · ${formatDate(purchase.date, 'Unknown date')}`, `
    <div class="dialog-body">
      <div class="detail-grid">
        ${detail('Bill total', money(purchase.total))}${detail('Recorded payments', recordedAmount(purchase))}${detail('Balance', money(balance(purchase)))}
        ${detail('Added by', purchase.addedBy)}${detail('Last edited by', purchase.editedBy || '—')}${detail('Reimbursement', reimbursementLabel(purchase))}
      </div>
      ${purchase.notes ? `<div><h3>Notes</h3><p class="section-note">${esc(purchase.notes)}</p></div>` : ''}
      <div><h3>Bill attachments</h3>${attachmentList(purchase.bills, 'bills') || '<p class="section-note">No bill files attached.</p>'}</div>
      <div class="detail-list"><h3>Products</h3>${purchase.items.map((item, index) => `<article><strong>${esc(item.name)}</strong><p>${esc(item.quantity)} ${esc(item.unit || '')}${item.price ? ` · ${money(item.price)} each` : ''}</p>${attachmentList(item.photos, `items.${index}.photos`)}</article>`).join('')}</div>
      <div class="detail-list"><h3>Payments</h3>${purchase.payments.map((payment, index) => `<article><strong>${money(payment.amount)} · ${esc(payment.method || 'Payment')}</strong>${payment.reviewRequired ? ` ${pill('Needs review')}` : ''}<p>${formatDate(payment.date)}${payment.reference ? ` · ${esc(payment.reference)}` : ''}</p>${attachmentList(payment.receipts, `payments.${index}.receipts`)}</article>`).join('') || '<p class="section-note">No payments recorded.</p>'}</div>
    </div>
    <div class="dialog-footer">${purchase.canDelete ? button('Delete purchase', `delete-start:${id}`, null, 'danger-text push-left') : ''}${button('Close', 'close')}${!serverMode || purchase.canEdit ? button('Edit purchase', `edit:${id}`, null, 'primary') : ''}</div>`);
}

function startDeletion(id) {
  const draft = state.drafts.find((entry) => entry.id === id);
  const record = draft || state.purchases.find((entry) => entry.id === id);
  if (!record?.canDelete) return;
  if (draft) captureEditor();
  const label = draft ? 'draft' : 'purchase';
  pendingDeletion = { id, revision: record.revision, draft: Boolean(draft), scrollTop: dialog.scrollTop };
  showDialog(`Delete ${label}?`, record.shop || '', `
    <div class="dialog-body"><p>This permanently deletes the ${label} and its attachments.</p>
      <p id="delete-error" class="notice" role="alert" hidden></p></div>
    <div class="dialog-footer">${button('Cancel', 'delete-cancel')}${button(`Delete ${label}`, 'delete-confirm', null, 'danger')}</div>`);
  dialog.querySelector('[data-action="delete-cancel"]').focus();
}

function cancelDeletion() {
  if (!pendingDeletion || pendingDeletion.busy) return;
  const { id, draft, scrollTop } = pendingDeletion;
  pendingDeletion = undefined;
  if (draft) showEditor();
  else showDetail(id);
  dialog.scrollTop = scrollTop;
  dialog.querySelector(`[data-action="delete-start:${id}"]`)?.focus({ preventScroll: true });
}

async function confirmDeletion() {
  const deletion = pendingDeletion;
  if (!deletion || deletion.busy) return;
  deletion.busy = true;
  const controls = dialog.querySelectorAll('button');
  controls.forEach((control) => { control.disabled = true; });
  try {
    useServerState(await api('delete', { id: deletion.id, revision: deletion.revision }));
    pendingDeletion = undefined;
    dialog.close();
    render();
    notify(deletion.draft ? 'Draft deleted.' : 'Purchase deleted.');
  } catch (error) {
    const message = dialog.querySelector('#delete-error');
    if (dialog.open && message) {
      message.textContent = error.message;
      message.hidden = false;
    }
  } finally {
    deletion.busy = false;
    controls.forEach((control) => { control.disabled = false; });
  }
}

function openEditor(id, focusPayments = false) {
  const purchase = [...state.purchases, ...state.drafts].find((entry) => entry.id === id);
  if (serverMode && id && !purchase?.canEdit) {
    if (purchase) showDetail(id);
    return;
  }
  editor = purchase ? structuredClone(purchase) : blankPurchase();
  editor.payments.filter((payment) => Number(payment.amount) > 0 && !payment.reviewRequired)
    .forEach((payment) => confirmedPayments.add(payment));
  editorTab = focusPayments ? 'payments' : 'details';
  showEditor();
}

function resolvePath(obj, path) {
  return path.split('.').reduce((value, segment) => value?.[segment], obj);
}

function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  if (convertedPreviewUrl) URL.revokeObjectURL(convertedPreviewUrl);
  previewUrl = undefined;
  convertedPreviewUrl = undefined;
  previewReturn = undefined;
}

function closePreview() {
  const restore = previewReturn;
  clearPreview();
  restore?.();
}

async function showPreview(path, trigger) {
  const fromEditor = Boolean(document.querySelector('#purchase-form'));
  const purchase = editor;
  const scrollTop = dialog.scrollTop;
  captureEditor();
  const file = resolvePath({ ...purchase, 'rejected-bills': rejectedBillFiles.get(purchase) }, path);
  if (!file) return;
  let blob;
  trigger.disabled = true;
  try {
    blob = await attachmentFile(file);
  } catch {
    if (trigger.isConnected) notify('The attachment could not be opened.');
    return;
  } finally {
    trigger.disabled = false;
  }
  if (!dialog.open || !trigger.isConnected || editor !== purchase) return;
  const isImage = file.type.startsWith('image/');
  if (!isImage && blob.type !== 'application/pdf') blob = blob.slice(0, blob.size, 'application/pdf');
  clearPreview();
  previewUrl = URL.createObjectURL(blob);
  previewReturn = () => {
    if (fromEditor) showEditor();
    else showDetail(purchase.id);
    dialog.scrollTop = scrollTop;
    dialog.querySelector(`[data-action="preview:${path}"]`)?.focus({ preventScroll: true });
  };
  showDialog(file.name, '', `<div class="dialog-body">${isImage ? `<img class="preview-image" alt="${esc(file.name)}"><p class="notice" id="preview-error" role="status" hidden>Your browser could not display this image. You can download the attachment below.</p>` : `<iframe class="preview-frame" title="PDF attachment" src="${previewUrl}"></iframe>`}</div>
    <div class="dialog-footer">${button('Back', 'return-preview', null, 'push-left')}
      ${isImage ? '' : `<a class="button" href="${previewUrl}" target="_blank" rel="noopener">Open PDF</a>`}
      <a class="button" href="${previewUrl}" download="${esc(file.name)}">${icon('download')} Download</a></div>`);
  if (isImage) {
    const image = dialog.querySelector('.preview-image');
    const error = dialog.querySelector('#preview-error');
    image.addEventListener('error', async () => {
      if (!convertedPreviewUrl && serverMode && ['image/heic', 'image/heif', 'image/tiff'].includes(file.type)) {
        try {
          const response = await fetch('/api/preview-image', {
            method: 'POST',
            headers: { ...workspaceHeaders(), 'Content-Type': 'application/json', 'X-Billroom-Request': '1' },
            body: JSON.stringify(await encodeFile(blob)),
          });
          if (response.ok) {
            const converted = await response.blob();
            if (!image.isConnected || !dialog.open) return;
            convertedPreviewUrl = URL.createObjectURL(converted);
            image.src = convertedPreviewUrl;
            return;
          }
        } catch {
          // Show the download option if conversion fails.
        }
      }
      image.hidden = true;
      error.hidden = false;
    });
    image.src = previewUrl;
  }
}

async function persistEditor(asDraft, trigger) {
  const batch = billBatch;
  if (editorIsReading() || batch?.saving) return;
  captureEditor();
  const existing = state.purchases.find((purchase) => purchase.id === editor.id);
  const record = structuredClone(editor);
  record.payments = record.payments.filter((payment) => !payment.proofPlaceholder ||
    payment.amount || payment.method || payment.reference || payment.receipts?.length);
  record.addedBy ||= state.profile;
  if (existing) record.editedBy = state.profile;
  const next = {
    ...state,
    purchases: asDraft ? state.purchases : [record, ...state.purchases.filter((entry) => entry.id !== record.id)],
    drafts: [...(asDraft ? [record] : []), ...state.drafts.filter((entry) => entry.id !== record.id)],
  };
  trigger.disabled = true;
  if (batch) batch.saving = true;
  try {
    if (serverMode) await saveServerRecord(record, asDraft);
    else await saveState(next);
    if (dialog.open) {
      if (batch && batch === billBatch) advanceBillBatch(asDraft ? 'drafts' : 'saved');
      else if (asDraft) dialog.close();
      else showDetail(record.id);
    }
    render();
    notify(asDraft ? 'Draft saved.' : 'Purchase saved.');
  } catch (error) {
    notify(serverMode ? error.message : 'Could not save this record. Browser storage may be unavailable or full.');
  } finally {
    if (batch) batch.saving = false;
    trigger.disabled = false;
  }
}

function exportCsv() {
  const cell = (value = '') => {
    const text = String(value);
    return `"${/^\s*[=+@\-\t\r\n]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };
  const rows = [['Shop', 'Bill number', 'Purchase date', 'Added by', 'Product', 'Quantity', 'Unit', 'Unit price', 'Reimbursement']];
  filteredPurchases().forEach((purchase) => purchase.items.forEach((item) => {
    rows.push([purchase.shop, purchase.reference, purchase.date, purchase.addedBy, item.name, item.quantity, item.unit, item.price, reimbursementLabel(purchase)]);
  }));
  const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'billroom-purchases.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportLocalRecords() {
  try {
    const purchases = state.purchases.filter((purchase) => !purchase.id.startsWith('sample-'));
    const entries = [...purchases.map((record) => ({ record, draft: false })),
      ...state.drafts.map((record) => ({ record, draft: true }))];
    const records = await Promise.all(entries.map(async (entry) => ({ ...entry, record: await encodeRecord(entry.record) })));
    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'billroom-local-v1', records })], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'billroom-local-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    notify(error.message);
  }
}

async function importLocalRecords(file) {
  if (!file) return;
  const id = workspaceId;
  try {
    const backup = JSON.parse(await file.text());
    if (backup.format !== 'billroom-local-v1' || !Array.isArray(backup.records)) {
      throw new Error('Choose a Billroom local backup file.');
    }
    let count = 0;
    for (const { record, draft } of backup.records) {
      if ([...state.purchases, ...state.drafts].some((entry) => entry.id === record.id)) continue;
      if (workspaceId !== id) break;
      await saveServerRecord(record, draft, 0, id);
      count += 1;
    }
    render();
    notify(`Imported ${count} records.${count ? ' Your account is listed as the uploader.' : ''}`);
  } catch (error) {
    render();
    notify(error.message);
  }
}

function showProfile() {
  showDialog(session ? 'Account settings' : 'Local profile', session?.email || 'This name is recorded when you add or edit a purchase.', `
    <form id="profile-form">
      <div class="dialog-body">
        ${field('Display name', 'name', state.profile, 'required maxlength="80"')}
        ${session && !session.verified ? `<div>${button('Verify email for password reset', 'verify-email')}</div>` : ''}
        ${session ? (activeWorkspace() ? `<div>${button('Import browser backup', 'choose-import', 'upload')}<input type="file" id="backup-import" accept="application/json,.json" hidden></div>` : '') : button('Download browser backup', 'local-export', 'download')}
      </div>
      <div class="dialog-footer">${session ? button('Sign out', 'logout', null, 'push-left') : ''}${button('Cancel', 'close')}<button type="submit" class="button primary">Save name</button></div>
    </form>`);
}

function showVerifyEmail() {
  showDialog('Verify your email', session.email, `
    <form id="verify-email-form">
      <div class="dialog-body">
        <p>Verify your email to enable password recovery.</p>
        <div>${emailConfigured ? button('Send verification code', 'account-code') : '<p class="notice">Email verification is unavailable until a sender is configured.</p>'}</div>
        <div class="stack" data-email-code hidden>
          ${emailCodeField('Email verification code')}
          ${field('Current password', 'currentPassword', '', 'type="password" required maxlength="160" autocomplete="current-password"')}
        </div>
        <p id="workspace-message" class="notice" role="status" hidden></p>
      </div>
      <div class="dialog-footer">${button('Back', 'profile')}<button type="submit" class="button primary" disabled>Verify email</button></div>
    </form>`);
}

async function accountAction(action) {
  try {
    if (action === 'logout') {
      await api('logout', {});
      useServerState(await api('state'));
      dialog.close();
      render();
    }
  } catch (error) {
    notify(error.message);
  }
}

function showWorkspaces() {
  const current = currentWorkspace();
  if (!current) return;
  const trashed = workspaces.filter((item) => item.purgeAfter);
  showDialog('Workspaces', '', `
    <div class="dialog-body workspace-dialog">
      <div class="stack">${workspaces.filter((item) => !item.purgeAfter).map((item) => `<button type="button" class="button workspace-choice" data-action="workspace-open:${esc(item.id)}" ${item.id === workspaceId ? 'disabled aria-current="true"' : ''}>
        ${icon(item.kind === 'personal' ? 'briefcase' : 'box')} ${esc(item.name)}
        <small>${item.kind === 'personal' ? 'Private' : item.owner ? 'Shared · Owner' : 'Shared'}${item.id === workspaceId ? ' · Current' : ''}</small>
      </button>`).join('')}</div>
      ${current.kind === 'shared' && current.owner && !current.purgeAfter ? `<form id="workspace-invite" class="stack">
        ${field(`Invite someone to ${current.name}`, 'email', '', 'type="email" required maxlength="160"')}
        <div class="evidence-actions">
          <button type="submit" class="button" value="link">Create invite link</button>
          ${emailConfigured ? '<button type="submit" class="button primary" value="email">Send invite by email</button>' : '<span class="section-note">Email invites will be available once the sender is configured.</span>'}
        </div>
        <label class="field" id="workspace-invite-result" hidden>Share this single-use link. It expires in 24 hours.
          <input id="workspace-invite-link" readonly>
        </label>
      </form><div>${button(`Move ${current.name} to Trash`, `workspace-trash:${current.id}`, null, 'danger-text')}</div>` : ''}
      ${trashed.length ? `<section class="stack" aria-label="Workspace Trash"><h3>Trash</h3>
        ${trashed.map((item) => `<div class="repeat-row">
          <strong>${esc(item.name)}</strong><p class="section-note">Scheduled for permanent deletion on ${esc(trashDeadline(item))}.</p>
          <div class="evidence-actions">
            ${item.id === workspaceId ? '' : button('View workspace', `workspace-open:${item.id}`)}
            ${button('Restore workspace', `workspace-restore:${item.id}`)}
          </div>
        </div>`).join('')}</section>` : ''}
      <form id="workspace-create" class="stack">
        ${field('New shared workspace', 'name', '', 'placeholder="Workspace name" required maxlength="80"')}
        <div><button type="submit" class="button">Create shared workspace</button></div>
      </form>
      <form id="workspace-join" class="stack">
        ${field('Join a shared workspace', 'invite', pendingInvite, 'placeholder="Invite code" required maxlength="100"')}
        ${session.verified ? '' : `<div>${emailConfigured ? button('Send verification code', 'account-code') : '<p class="notice">Email verification is unavailable until a sender is configured.</p>'}</div>
          <div class="stack" data-email-code hidden>
            ${emailCodeField('Email verification code')}
            ${field('Current password', 'currentPassword', '', 'type="password" required maxlength="160" autocomplete="current-password"')}
          </div>`}
        <div><button type="submit" class="button primary" ${session.verified ? '' : 'disabled'}>Join workspace</button></div>
      </form>
      <p id="workspace-message" class="notice" role="status" hidden></p>
    </div>
    <div class="dialog-footer">${button('Done', 'close')}</div>`);
}

function showFormMessage(container, selector, message) {
  const note = container.querySelector(selector);
  if (!note) return;
  note.textContent = message;
  note.hidden = false;
}

function showTrashConfirmation(id) {
  const workspace = workspaces.find((item) => item.id === id);
  if (!workspace?.owner || workspace.kind !== 'shared' || workspace.purgeAfter) return;
  showDialog(`Move ${workspace.name} to Trash?`, '', `
    <form id="workspace-trash-form" data-workspace-id="${esc(id)}">
      <div class="dialog-body">
        <p>Members will lose access immediately. You can view or restore the workspace for 30 days. After that, Billroom permanently deletes it and its records and attachments.</p>
        <p id="workspace-message" class="notice" role="alert" hidden></p>
      </div>
      <div class="dialog-footer">${button('Cancel', 'workspaces')}<button type="submit" class="button danger">Move to Trash</button></div>
    </form>`);
}

async function changeWorkspaceTrash(id, restore, trigger) {
  trigger.disabled = true;
  try {
    useServerState(await api(restore ? 'workspaces/restore' : 'workspaces/trash', { id }));
    if (dialog.open) dialog.close();
    render();
    if (!restore) showWorkspaces();
    notify(restore ? 'Workspace restored. Its members can access it again.' : 'Workspace moved to Trash for 30 days.');
  } catch (error) {
    if (dialog.open) showFormMessage(dialog, '#workspace-message', error.message);
    else notify(error.message);
  } finally {
    trigger.disabled = false;
  }
}

async function requestEmailCode(trigger, purpose) {
  const form = trigger.closest('form');
  const account = purpose === 'account';
  const address = account ? null : form.elements.email;
  const container = account ? dialog : form;
  const message = account ? '#workspace-message' : '#auth-message';
  if (address && !address.reportValidity()) return;
  trigger.disabled = true;
  const email = address?.value.trim() || session?.email;
  try {
    const routes = { signup: 'register/code', account: 'account/email-code', reset: 'password/code' };
    const { challenge } = await api(routes[purpose], account ? {} : { email });
    if (!form.isConnected) return;
    form.dataset.challenge = challenge;
    form.querySelector('[data-email-code]').hidden = false;
    form.querySelector('button[type="submit"]').disabled = false;
    trigger.textContent = 'Resend email code';
    showFormMessage(container, message, purpose === 'reset'
      ? 'If this address is verified on a Billroom account, a code will arrive by email. The code expires in 10 minutes.'
      : `Code sent to ${email}. It expires in 10 minutes.`);
    form.elements.otp.focus();
  } catch (error) {
    if (form.isConnected) showFormMessage(container, message, error.message);
  } finally {
    trigger.disabled = false;
  }
}

async function switchWorkspace(id, trigger) {
  trigger.disabled = true;
  try {
    const data = await api('state', undefined, id);
    if (!trigger.isConnected || !dialog.open) return;
    useServerState(data);
    dialog.close();
    render();
  } catch (error) {
    if (trigger.isConnected) showFormMessage(dialog, '#workspace-message', error.message);
  } finally {
    trigger.disabled = false;
  }
}

async function submitWorkspaceForm(form, trigger) {
  if (form.dataset.saving) return;
  form.dataset.saving = 'true';
  const values = Object.fromEntries(new FormData(form));
  trigger.disabled = true;
  try {
    if (form.id === 'workspace-invite') {
      const byEmail = trigger.value === 'email';
      const { code, emailSent } = await api('invite', { ...values, sendEmail: byEmail });
      if (!form.isConnected) return;
      const link = new URL(location.pathname, location.origin);
      link.hash = `invite=${code}`;
      const input = form.querySelector('#workspace-invite-link');
      input.value = link.href;
      form.querySelector('#workspace-invite-result').hidden = false;
      showFormMessage(dialog, '#workspace-message', emailSent ? `Invite email sent to ${values.email}.` :
        byEmail ? 'The email could not be sent. You can copy and share this invite link.' : 'Invite link ready to share.');
      input.focus();
      input.select();
      return;
    }
    const joining = form.id === 'workspace-join';
    const data = await api(joining ? 'workspaces/join' : 'workspaces/create',
      { ...values, challenge: form.dataset.challenge || '' });
    if (joining) pendingInvite = '';
    if (!form.isConnected || !dialog.open) return;
    useServerState(data);
    dialog.close();
    render();
  } catch (error) {
    if (form.isConnected) showFormMessage(dialog, '#workspace-message', error.message);
  } finally {
    delete form.dataset.saving;
    trigger.disabled = false;
  }
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) {
    if (event.target.closest('main, .nav-link, .brand')) {
      sidebar.classList.remove('open');
      topbar.querySelector('.mobile-menu')?.setAttribute('aria-expanded', 'false');
    }
    return;
  }
  const [action, argument] = target.dataset.action.split(':');
  switch (action) {
    case 'add': if (activeWorkspace()) addPurchaseDialog(); break;
    case 'manual-add': if (activeWorkspace()) openEditor(); break;
    case 'editor-tab': openEditorTab(argument); break;
    case 'scan': if (activeWorkspace()) scanDialog(); break;
    case 'scan-by-phone': showTransfer('bills', true); break;
    case 'select-receipt': document.querySelector('#scan-files').click(); break;
    case 'sample-scan':
      editorTab = 'details';
      editor = { ...blankPurchase(), shop: 'Green Basket', date: '2026-05-25', reference: 'GB-0218', total: '440', scan: 'sample',
        items: [{ name: 'Almond milk', quantity: '2', unit: 'cartons', price: '150' }, { name: 'Rolled oats', quantity: '1', unit: 'bag', price: '140' }] };
      showEditor();
      break;
    case 'purchase': showDetail(argument); break;
    case 'delete-start': startDeletion(argument); break;
    case 'delete-cancel': cancelDeletion(); break;
    case 'delete-confirm': confirmDeletion(); break;
    case 'draft': openEditor(argument); break;
    case 'edit': openEditor(argument); break;
    case 'payment-edit': openEditor(argument, true); break;
    case 'save-draft': persistEditor(true, target); break;
    case 'skip-batch-bill':
      if (billBatch && !billBatch.saving) advanceBillBatch('skipped');
      break;
    case 'add-item':
      captureEditor();
      editor.items.push({ name: '', quantity: '1', photos: [] });
      showEditor();
      dialog.querySelector(`[data-item="${editor.items.length - 1}"] input`).focus();
      break;
    case 'remove-item': captureEditor(); editor.items.splice(Number(argument), 1); showEditor(); break;
    case 'add-payment':
      captureEditor();
      editor.payments.push(blankPayment());
      showEditor();
      dialog.querySelector(`[data-payment="${editor.payments.length - 1}"] input`).focus();
      break;
    case 'without-bill':
      captureEditor();
      editor.evidencePrompt = 'without-bill';
      showEditor();
      dialog.querySelector('#evidence-prompt button')?.focus();
      break;
    case 'evidence-skip': {
      captureEditor();
      const forProducts = editor.evidencePrompt === 'products';
      if (forProducts) editor.skippedProductPhotos = true;
      editor.evidencePrompt = '';
      showEditor();
      dialog.querySelector(forProducts ? '[data-attachments="bills"]' : '[data-action="without-bill"]')?.focus();
      break;
    }
    case 'evidence-photo': {
      const index = editor.items.findIndex(editor.evidencePrompt === 'products'
        ? missingProductPhoto : (item) => item.kind !== 'service');
      if (index >= 0) focusAttachment(`items.${index}.photos`);
      else {
        captureEditor();
        editor.items.push({ name: '', quantity: '1', photos: [] });
        showEditor();
        focusAttachment(`items.${editor.items.length - 1}.photos`);
      }
      break;
    }
    case 'evidence-payment': {
      captureEditor();
      let index = editor.payments.findIndex((payment) => !payment.receipts?.length);
      if (index < 0) {
        index = editor.payments.length;
        editor.payments.push({ ...blankPayment(), proofPlaceholder: true });
        showEditor();
      }
      focusAttachment(`payments.${index}.receipts`);
      break;
    }
    case 'remove-payment': captureEditor(); editor.payments.splice(Number(argument), 1); showEditor(); break;
    case 'scan-payment': scanPayment(Number(argument)); break;
    case 'confirm-payment': confirmPayment(Number(argument)); break;
    case 'read-attached': reviewBillFiles(editor.bills, false); break;
    case 'remove-file': {
      captureEditor();
      const path = argument.split('.');
      const index = Number(path.pop());
      resolvePath(editor, path.join('.')).splice(index, 1);
      if (path[0] === 'bills' && !editor.bills.length && editor.paymentOverride === 'paid_default') {
        editor.paymentOverride = '';
      }
      if (path[0] === 'payments' && !editor.payments[path[1]].receipts.length) {
        const payment = editor.payments[path[1]];
        if (payment.reviewRequired) {
          payment.scanNote = 'Check and confirm any payment amount before it updates the balance.';
          payment.receiptStatus = '';
        }
      }
      showEditor();
      break;
    }
    case 'preview': showPreview(argument, target); break;
    case 'return-preview': closePreview(); break;
    case 'receive': showTransfer(argument); break;
    case 'receive-back': backFromTransfer(); break;
    case 'copy-transfer': copyTransfer(); break;
    case 'close':
      if (previewReturn) closePreview();
      else if (transfer) backFromTransfer();
      else if (pendingDeletion) cancelDeletion();
      else if (!billBatch?.saving) dialog.close();
      break;
    case 'export': exportCsv(); break;
    case 'download-report': downloadReport(argument); break;
    case 'list-page': moveListPage(Number(argument)); break;
    case 'clear-purchase-selection': selectedPurchases.clear(); syncPurchaseSelection(); break;
    case 'menu': target.setAttribute('aria-expanded', String(sidebar.classList.toggle('open'))); break;
    case 'profile': showProfile(); break;
    case 'sign-in': renderAuth(false); break;
    case 'forgot-password': renderPasswordReset(main.querySelector('#auth-form [name="email"]')?.value || ''); break;
    case 'join': renderAuth(true); break;
    case 'logout': accountAction(action); break;
    case 'workspaces': showWorkspaces(); break;
    case 'workspace-open': switchWorkspace(argument, target); break;
    case 'workspace-trash': showTrashConfirmation(argument); break;
    case 'workspace-restore': changeWorkspaceTrash(argument, true, target); break;
    case 'signup-code': requestEmailCode(target, 'signup'); break;
    case 'account-code': requestEmailCode(target, 'account'); break;
    case 'reset-code': requestEmailCode(target, 'reset'); break;
    case 'verify-email': showVerifyEmail(); break;
    case 'local-export': exportLocalRecords(); break;
    case 'choose-import': document.querySelector('#backup-import').click(); break;
  }
});

document.addEventListener('change', async (event) => {
  const input = event.target;
  if (input.id === 'status-filter') {
    statusFilter = input.value;
    listPages.purchases = 1;
    renderPurchaseResults();
  }
  if (input.id === 'editor-reimbursement') {
    captureEditor();
    refreshPaymentSummary();
  }
  if (input.id === 'select-visible-purchases') {
    for (const checkbox of main.querySelectorAll('[data-select-purchase]')) {
      if (input.checked) selectedPurchases.add(checkbox.dataset.selectPurchase);
      else selectedPurchases.delete(checkbox.dataset.selectPurchase);
    }
    syncPurchaseSelection();
  }
  if (input.dataset.selectPurchase) {
    if (input.checked) selectedPurchases.add(input.dataset.selectPurchase);
    else selectedPurchases.delete(input.dataset.selectPurchase);
    syncPurchaseSelection();
  }
  if (input.id === 'editor-keep-original') {
    if (input.checked) keepOriginalImages.add(editor);
    else keepOriginalImages.delete(editor);
  }
  if (input.id === 'scan-files') scanFiles(input.files);
  if (input.id === 'backup-import') importLocalRecords(input.files[0]);
  if (input.dataset.attachments || input.id === 'details-payment-files') {
    const draft = editor;
    const form = input.form;
    const path = (input.dataset.attachments || 'receipts').split('.');
    const key = path.pop();
    const chosen = usableFiles(input.files, key === 'photos');
    input.value = '';
    if (!chosen.length) return;
    captureEditor();
    let files = await preparePickedImages(chosen, keepOriginalImages.has(draft), form);
    if (!dialog.open || editor !== draft) return;
    if (!form.isConnected) {
      notify('The purchase form updated. Choose your files again.');
      return;
    }
    if (key === 'bills' && serverMode) {
      reviewBillFiles(files);
      return;
    }
    if (serverMode) {
      files = files.filter((file) => file.size && file.size <= 8 * 1024 * 1024);
      if (files.length < chosen.length) notify('Each attachment must be between 1 byte and 8 MB after photo optimization.');
      if (!files.length) return;
    }
    if (key === 'receipts') {
      let index = Number(path[1]);
      if (input.id === 'details-payment-files') {
        index = editor.payments.findIndex((payment) =>
          !payment.amount && !payment.method && !payment.reference && !payment.receipts?.length);
        if (index < 0) {
          index = editor.payments.length;
          editor.payments.push({ ...blankPayment(), proofPlaceholder: true });
        }
      }
      addPaymentReceipts(index, files);
      return;
    }
    const owner = path.length ? resolvePath(editor, path.join('.')) : editor;
    if (key === 'bills') attachBills(owner, files);
    else owner[key] = [...(owner[key] || []), ...files];
    showEditor();
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'purchase-search') {
    search = event.target.value;
    listPages.purchases = 1;
    topbar.querySelector('input').value = search;
    renderPurchaseResults();
  }
  if (event.target.closest('#purchase-fields')) updateDuplicateWarning();
  if (event.target.matches('#purchase-fields [name="date"]')) {
    defaultPurchaseDates.delete(editor);
    document.querySelector('#purchase-date-unknown').hidden = Boolean(event.target.value);
  }
  if (event.target.matches('#purchase-fields [name="total"], [data-payment] [name="amount"]')) {
    captureEditor();
    refreshPaymentSummary();
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target;
  event.preventDefault();
  if (form.id === 'auth-form') {
    const submitter = event.submitter;
    submitter.disabled = true;
    try {
      const signup = form.dataset.join === 'true';
      const auth = await api(signup ? 'register' : 'login', {
        ...Object.fromEntries(new FormData(form)), challenge: form.dataset.challenge || '',
      }, '');
      useServerState(await loadWorkspaceState(auth.workspace || ''));
      if (signup) pendingInvite = '';
      render();
      if (pendingInvite) showWorkspaces();
    } catch (error) {
      const warning = form.querySelector('#auth-message');
      warning.textContent = error.message;
      warning.hidden = false;
    } finally {
      submitter.disabled = false;
    }
  }
  if (form.id === 'password-reset-form' || form.id === 'verify-email-form') {
    const reset = form.id === 'password-reset-form';
    const submitter = event.submitter;
    const values = { ...Object.fromEntries(new FormData(form)), challenge: form.dataset.challenge || '' };
    submitter.disabled = true;
    try {
      const data = await api(reset ? 'password/reset' : 'account/verify-email', values);
      if (!form.isConnected) return;
      if (reset) {
        renderAuth(false, 'Password reset. Sign in with your new password.', values.email);
      } else {
        useServerState(data);
        showProfile();
        notify('Email verified. Password reset is enabled for your account.');
      }
    } catch (error) {
      if (form.isConnected) showFormMessage(reset ? form : dialog, reset ? '#auth-message' : '#workspace-message', error.message);
    } finally {
      submitter.disabled = false;
    }
  }
  if (form.id === 'purchase-form') {
    const invalid = form.querySelector(':invalid');
    if (invalid) {
      const section = invalid.closest('[data-editor-section]');
      if (section) openEditorTab(section.dataset.editorSection);
      invalid.reportValidity();
    } else persistEditor(false, event.submitter);
  }
  if (form.id === 'bill-batch-form') startBillBatch(form);
  if (['workspace-invite', 'workspace-create', 'workspace-join'].includes(form.id)) {
    submitWorkspaceForm(form, event.submitter);
  }
  if (form.id === 'workspace-trash-form') changeWorkspaceTrash(form.dataset.workspaceId, false, event.submitter);
  if (form.id === 'global-search') {
    search = form.elements.search.value;
    statusFilter = '';
    listPages.purchases = 1;
    if (view === 'purchases') render();
    else location.hash = 'purchases';
  }
  if (form.id === 'profile-form') {
    const name = form.elements.name.value.trim();
    if (!name) return;
    try {
      if (serverMode) useServerState(await api('profile', { name }));
      else await saveState({ ...state, profile: name });
      dialog.close();
      render();
      notify('Profile updated.');
    } catch {
      notify('Could not save your profile.');
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !dialog.open && !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    topbar.querySelector('input')?.focus();
  }
});
dialog.addEventListener('cancel', (event) => {
  if (!previewReturn && !transfer && !pendingDeletion && !billBatch?.saving) return;
  event.preventDefault();
  if (previewReturn) closePreview();
  else if (transfer) backFromTransfer();
  else if (pendingDeletion) cancelDeletion();
});
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    clearPreview();
    abandonTransfer();
    pendingDeletion = undefined;
    billBatch = undefined;
  }
});
window.addEventListener('hashchange', () => {
  const openedInvite = readInviteFragment();
  render();
  if (openedInvite && session) showWorkspaces();
});
window.addEventListener('focus', async () => {
  const workspace = currentWorkspace();
  if (!session || workspace?.kind !== 'shared') return;
  try {
    const data = await api('state', undefined, workspace.id);
    if (workspaceId !== workspace.id) return;
    const refreshed = data.workspaces.find((item) => item.id === workspace.id);
    if (refreshed?.purgeAfter !== workspace.purgeAfter) {
      if (dialog.open) dialog.close();
      useServerState(data);
      render();
    }
  } catch {
    // The API handles lost workspace access. A connection failure leaves the current view available.
  }
});

(async () => {
  if (serverMode) {
    try {
      useServerState(await loadWorkspaceState());
      render();
      if (pendingInvite && session) showWorkspaces();
    } catch {
      renderAuth(false, 'Billroom could not reach the server. Start server.py and open the address it prints.');
    }
    return;
  }
  try {
    database = await openDatabase();
    state = await readState() || state;
  } catch {
    notify('Browser storage is unavailable. Changes cannot be saved.');
  }
  render();
})();
