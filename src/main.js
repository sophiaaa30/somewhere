import { coverAsset } from './covers.js';
import './style.css';
import { seed, read, demo, defaults } from './data.js';
import { asset, h, icon, setLanguage, t, empty } from './ui.js';
import { home, trips, tripPage, tripForm, tripSubmit, tripAction, tripDrop } from './trips.js';
import { places, placePage, placeForm, placeAction, placeSubmit } from './places.js';
import { memories, memoryPage, album, journal, journalPage, journalEditor, rememberAction, rememberSubmit, scheduleDraft, flushDraft } from './remember.js';
import { settings, settingsAction, settingsSubmit } from './settings.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
let noticeTimer;
let urls = new Map();
let routeVersion = 0;
let updateAvailable = false;
let serviceWorkerRegistration;
let updatingHere = false;

export const ctx = {
  data: null, prefs: defaults, parts: [], day: 1, inbox: false,
  find(table, key) { return this.data[table].find(record => record.id === key); },
  photo(key) {
    const photo = this.find('photos', key);
    if (!photo) return '';
    if (!urls.has(key)) urls.set(key, URL.createObjectURL(photo.blob));
    return urls.get(key);
  },
  cover(record, classes = '') {
    const photo = this.photo(record.coverPhoto || record.photoId);
    return `<img class="media ${photo ? '' : 'cover'} ${classes}" alt="" src="${photo || coverAsset(record.cover)}" loading="lazy">`;
  },
  toast(message) {
    notice.innerHTML = '<div>' + h(message) + '</div>';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4800);
  },
  refresh,
  go(path) { if (location.hash === '#' + path) return refresh(); location.hash = path; },
};

async function refresh() {
  const version = ++routeVersion;
  if (location.hash === '#/profile') history.replaceState(history.state,'','#/settings');
  const parts = location.hash.slice(1).split('?')[0].split('/').filter(Boolean);
  const data = await read();
  if (version !== routeVersion) return;
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls = new Map();
  data.trips = data.trips.map(trip => ({revision:0,...trip}));
  ctx.data = data;
  ctx.prefs = { ...defaults, ...data.settings.find(record => record.id === defaults.id) };
  setLanguage(ctx.prefs.language);
  if (ctx.parts[0] !== parts[0] || ctx.parts[1] !== parts[1]) {
    ctx.day = 1;
    ctx.inbox = false;
  }
  ctx.parts = parts;
  const [section = '', key, mode] = parts;
  let view;
  const trip = ctx.find('trips', key);
  const place = ctx.find('places', key);
  const entry = ctx.find('journals', key);
  switch (section) {
    case '': view = home(ctx); break;
    case 'trips':
      view = !key || ['upcoming','drafts'].includes(key) ? trips(ctx, key) :
        key === 'new' ? tripForm(ctx) :
        trip && mode === 'edit' ? tripForm(ctx, trip) : trip && tripPage(ctx, trip, mode);
      break;
    case 'places':
      view = !key ? places(ctx) : key === 'new' ? placeForm(ctx) :
        place && mode === 'edit' ? placeForm(ctx, place) : place && placePage(ctx, place);
      break;
    case 'memories':
      view = !key || ['statistics','favourites'].includes(key) ? memories(ctx, key) :
        key === 'new' ? tripForm(ctx, null, true) :
        trip && mode === 'album' ? album(ctx, trip) : trip && memoryPage(ctx, trip);
      break;
    case 'journal':
      view = !key ? journal(ctx) : key === 'new' || entry && mode === 'edit' ? journalEditor(ctx, entry) :
        entry && journalPage(ctx, entry);
      break;
    case 'settings': view = settings(ctx); break;
  }
  const nav = [['', t('Home','首頁'), 'house'], ['trips',t('Trips','旅行'),'map'], ['places',t('Places','景點'),'map-pin'],
    ['memories',t('Memories','回憶'),'images'], ['journal',t('Journal','日記'),'book-open']];
  app.innerHTML = `<a class="skip" href="#content" data-action="skip">${t('Skip to content','跳至內容')}</a>
    <header class="top"><div class="top-inner">
      <a href="#/" class="brand"><img src="${asset('icon.svg')}" alt="">somewhere</a>
      <nav class="nav" aria-label="${t('Main navigation','主導覽')}">${nav.map(([path,label,symbol]) => `<a href="#/${path}" ${path === section ? 'class="active" aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('')}</nav>
      <a href="#/settings" class="icon-link ${section === 'settings' ? 'active' : ''}" aria-label="${t('Settings','設定')}" title="${t('Settings','設定')}">${icon('settings')}</a>
    </div></header>
    ${demo ? '<p class="demo">' + t('Demo data · Separate from personal records','示範資料・與個人資料分開') + '</p>' : ''}
    <p class="offline" ${navigator.onLine ? 'hidden' : ''}>${t('Offline · Local records are available','離線中・本機資料仍可使用')}</p>
    <aside class="update-note" data-update ${updateAvailable ? '' : 'hidden'}>
      <span role="status">${t('A Somewhere update is ready.','Somewhere 有新版可用。')}</span>
      <button type="button" data-action="applyUpdate">${t('Update now','立即更新')}</button>
    </aside>
    <main id="content" tabindex="-1" class="shell">${view || empty(t('This record could not be found.', '找不到這筆資料。'))}</main><dialog class="modal" id="dialog"></dialog>`;
}

function fail(error, element) {
  const message = error.name === 'QuotaExceededError' ? t('Local storage is full.','本機儲存空間不足。') :
    error.name === 'StaleTripError' ? t('This trip changed in another view. Refresh before saving again.', '這趟旅行已在另一個頁面更新。請重新整理後再儲存。') : error.message;
  const target = element?.querySelector('.form-error');
  if (target) target.textContent = message;
  else ctx.toast(message);
  console.error(error);
}
function updateFilters() {
  const values = [...app.querySelectorAll('[data-filter]')].map(input => [input.dataset.filter, input.value.trim().toLowerCase()]);
  let visible = 0;
  for (const card of app.querySelectorAll('[data-record]')) {
    card.hidden = !values.every(([key, value]) => {
      if (!value) return true;
      const source = (card.dataset[key] || '').toLowerCase();
      if (key === 'search') return source.includes(value);
      if (key === 'tags') return source.split(',').some(tag => tag.trim() === value);
      return source === value;
    });
    if (!card.hidden) visible++;
  }
  const fallback = app.querySelector('[data-no-results]');
  if (fallback) fallback.hidden = visible > 0;
}
app.addEventListener('input', event => {
  if (event.target.matches('[data-filter]')) updateFilters();
  if (event.target.closest('[data-form="journal"]')) scheduleDraft(ctx, event.target.closest('form'));
  const form = event.target.closest('[data-form="trip"]');
  if (form && event.target.name === 'type') {
    const multi = event.target.value === 'multi';
    for (const name of ['endDate','dayCount']) {
      form.elements[name].disabled = !multi;
      form.elements[name].closest('label').hidden = !multi;
    }
  }
});
app.addEventListener('change', event => {
  const form = event.target.closest('[data-form="trip"]');
  if (form && event.target.name === 'party') {
    const companions = form.elements.companions;
    companions.disabled = event.target.value !== 'together';
    companions.closest('label').hidden = companions.disabled;
  }
  if (event.target.matches('[data-move]')) {
    tripAction(ctx, 'move:' + event.target.dataset.move + ':' + event.target.value).catch(error => fail(error));
  }
});
app.addEventListener('submit', async event => {
  const element = event.target;
  const name = element.dataset.form;
  if (!name) return;
  event.preventDefault();
  const button = event.submitter;
  if (button) button.disabled = true;
  try {
    const handler = ['trip','activity','expense','reservation','tripNotes','cover'].includes(name) ? tripSubmit :
      ['place','addPlace','pickPlace'].includes(name) ? placeSubmit :
      name === 'settings' || name === 'restore' ? settingsSubmit : rememberSubmit;
    await handler(ctx, name, new FormData(element), element);
  } catch (error) { fail(error, element); }
  finally { if (button) button.disabled = false; }
});
app.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  event.preventDefault();
  const name = button.dataset.action;
  if (name === 'addTag') {
    const input = button.closest('form').elements.tags;
    const tags = input.value.split(/[,，]/).map(value => value.trim()).filter(Boolean);
    if (!tags.some(value => value.toLowerCase() === button.dataset.tag.toLowerCase())) tags.push(button.dataset.tag);
    input.value = tags.join(', ');
    input.focus();
    return;
  }
  if (name === 'skip') { app.querySelector('#content').focus(); return; }
  if (name === 'close') { app.querySelector('#dialog').close(); return; }
  button.disabled = true;
  try {
    if (name === 'applyUpdate') {
      if (confirm(t('Reload Somewhere now? Save any open edits first.', '立即重新載入 Somewhere？請先儲存正在編輯的內容。'))) {
        await flushDraft();
        const nextWorker = serviceWorkerRegistration?.waiting;
        updatingHere = true;
        if (nextWorker) nextWorker.postMessage({type:'SKIP_WAITING'});
        else window.location.reload();
      }
      return;
    }
    if (name === 'rediscoverHome') {
      ctx.memoryRotation = (ctx.memoryRotation || 0) + 1;
      await refresh();
      document.querySelector('[data-action="rediscoverHome"]')?.focus();
      return;
    }
    for (const handler of [tripAction, placeAction, rememberAction, settingsAction]) {
      if (await handler(ctx, name, button)) break;
    }
  } catch (error) { fail(error); }
  finally { button.disabled = false; }
});
app.addEventListener('toggle', event => {
  if (event.target.matches('.inbox') && matchMedia('(max-width: 760px)').matches) ctx.inbox = event.target.open;
}, true);
app.addEventListener('dragstart', event => {
  const item = event.target.closest('[data-drag]');
  if (!item || event.target.closest('button,select,a,input')) { event.preventDefault(); return; }
  event.dataTransfer.setData('text/x-somewhere-item', item.dataset.drag);
  event.dataTransfer.effectAllowed = 'move';
});
app.addEventListener('dragover', event => {
  const zone = event.target.closest('[data-drop]');
  if (zone && event.dataTransfer.types.includes('text/x-somewhere-item')) event.preventDefault();
});
app.addEventListener('drop', event => {
  const zone = event.target.closest('[data-drop]');
  const key = event.dataTransfer.getData('text/x-somewhere-item');
  if (!zone || !key) return;
  event.preventDefault();
  tripDrop(ctx, key, Number(zone.dataset.drop), event.target.closest('[data-drag]')?.dataset.drag).catch(error => fail(error));
});
window.addEventListener('hashchange', async () => {
  try { await flushDraft(); await refresh();
    if (ctx.parts[0] === 'settings' && ctx.parts[1] === 'storage') document.querySelector('#storage-backup')?.scrollIntoView();
    else window.scrollTo(0, 0); } catch (error) { fail(error); }
});
matchMedia('(min-width: 761px)').addEventListener('change', event => {
  const inbox = app.querySelector('.inbox');
  if (!inbox) return;
  inbox.open = event.matches || ctx.inbox;
});
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDraft().catch(error => fail(error)); });
for (const event of ['offline','online']) window.addEventListener(event, () => {
  const badge = app.querySelector('.offline');
  if (badge) badge.hidden = navigator.onLine;
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const offerUpdate = () => {
    updateAvailable = Boolean(serviceWorkerRegistration?.waiting && navigator.serviceWorker.controller);
    const banner = app.querySelector('[data-update]');
    if (banner) banner.hidden = !updateAvailable;
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updatingHere) window.location.reload();
    else offerUpdate();
  });
  navigator.serviceWorker.register(asset('sw.js')).then(registration => {
    serviceWorkerRegistration = registration;
    const watch = () => registration.installing?.addEventListener('statechange', offerUpdate);
    registration.addEventListener('updatefound', watch);
    watch();
    offerUpdate();
  }).catch(error => console.error('Somewhere offline registration failed', error));
}
seed().then(refresh).catch(error => { app.textContent = 'Storage could not be opened.'; fail(error); });
