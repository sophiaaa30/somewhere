import { pastMemories } from './rediscover.js';
import { id, today, one, change, importPhoto } from './data.js';
import { action, amount, dateRange, dateText, empty, field, form, h, heading, icon, link, locationText, t } from './ui.js';
import { dayOptions, expenseTotals, footprint, partyLabel, tripCard } from './trips.js';

const year = trip => trip.startDate ? trip.startDate.slice(0,4) : t('Undated','日期未定');
const memoryPath = trip => '/memories/' + trip.id;
const journalPath = entry => '/journal/' + entry.id;
export function memories(ctx, section) {
  if (section === 'statistics') {
    const metrics = footprint(ctx.data);
    const stats = [[t('Trips','旅行'),metrics.trips],[t('Travel days','旅行天數'),metrics.days],[t('Countries','國家'),metrics.countries],
      [t('Cities','城市'),metrics.cities],[t('Places','景點'),ctx.data.places.length],[t('Photos','照片'),ctx.data.photos.filter(photo => photo.id !== ctx.prefs.avatarPhotoId).length],
      [t('Journal entries','日記'),ctx.data.journals.filter(entry => entry.status === 'saved').length]];
    return heading(t('Travel footprint','旅行足跡'),link('/memories',t('Back','返回'))) +
      `<div class="grid">${stats.map(([label,value]) => `<div class="panel"><strong>${value}</strong><p>${h(label)}</p></div>`).join('')}</div>
      ${metrics.regions.length ? `<section class="section panel stack"><h2>${t('Visited regions','去過的地區')}</h2><ul class="region-list">${metrics.regions.map(region => '<li>' + h(region) + '</li>').join('')}</ul></section>` : ''}`;

  }
  const trips = ctx.data.trips.filter(trip => trip.status === 'completed').sort((a,b) => (b.startDate || '').localeCompare(a.startDate || '') || b.createdAt-a.createdAt);
  if (section === 'favourites') {
    const favourites = trips.filter(trip => trip.isFavourite);
    return heading(t('Favourite memories','最愛回憶'),link('/memories',t('Back','返回'))) +
      (favourites.length ? `<div class="grid">${favourites.map(trip => tripCard(ctx,trip,'/memories/')).join('')}</div>` :
        empty(t('Save a completed trip from its memory page.','可在已完成旅行的回顧頁收藏最愛。')));
  }
  const years = Map.groupBy(trips,year);
  return heading(t('Memories','回憶'),`<div class="actions">${pastMemories(trips).length ? action('surpriseMemory',t('Surprise me','隨機回憶')) : ''}${link('/memories/favourites',t('Favourites','最愛回憶'))}${link('/memories/statistics',t('Footprint','足跡'))}${link('/memories/new',icon('plus') + t('Add a past trip','新增過往旅行'),'primary')}</div>`) +
    ([...years].map(([label, records]) => `<section class="section stack"><h2>${h(label)}</h2><div class="grid">${records.map(trip => tripCard(ctx,trip,'/memories/')).join('')}</div></section>`).join('') ||
      empty(t('Your completed trips will appear here.','完成的旅行會顯示在這裡。')));
}
export function memoryPage(ctx, trip) {
  const entries = ctx.data.journals.filter(entry => entry.tripId === trip.id && entry.status === 'saved').sort((a,b) => a.date.localeCompare(b.date));
  return ctx.cover(trip,'detail-banner') + heading(trip.title,`<div class="actions">${link('/trips/' + trip.id,t('Trip details','旅行詳情'))}
    ${trip.status === 'completed' ? action('favouriteMemory',trip.isFavourite ? t('Remove from favourites','取消最愛') : t('Save to favourites','加入最愛')) : ''}</div>`,
    [dateRange(trip),locationText(trip),partyLabel(trip),trip.tags].filter(Boolean).join(' · ')) +
    `<section class="panel stack"><div class="row between"><h2>${t('Album','相簿')}</h2>${link(memoryPath(trip) + '/album',t('Open album','開啟相簿'))}</div>
    <div class="grid photo-grid">${trip.album.slice(0,6).map(entry => `<button class="photo-button" type="button" data-action="viewPhoto:${entry.photoId}"><img class="media" src="${ctx.photo(entry.photoId)}" loading="lazy" alt="${h(entry.caption || t('Album photo','相簿照片'))}"></button>`).join('')}</div></section>
    <section class="section panel stack"><h2>${t('Favourite moment','最喜歡的瞬間')}</h2>
    ${trip.rating ? '<p aria-label="' + h(trip.rating + '/5') + '">' + '★'.repeat(Math.min(5,Number(trip.rating))) + '</p>' : ''}
    <p class="journal-body">${h(trip.favouriteMoment)}</p><details><summary>${t('Edit reflection','編輯回憶')}</summary>
    ${form('reflection',field('rating',t('Rating','評價'),trip.rating,{options:[['',t('Unrated','未評價')],...[1,2,3,4,5].map(n => [n,n + ' / 5'])]}) +
      field('favouriteMoment',t('Favourite moment','最喜歡的瞬間'),trip.favouriteMoment,{type:'textarea',wide:true}))}</details></section>
    <section class="section panel stack"><h2>${t('Itinerary','行程')}</h2>
      ${dayOptions(trip,false).map(([day,label]) => {
        const items = trip.items.filter(item => item.day === day);
        return items.length ? `<div>${trip.type === 'multi' ? `<h3>${h(label)}</h3>` : ''}<ul>${items.map(item => `<li>${h([item.startTime,item.title].filter(Boolean).join(' · '))}</li>`).join('')}</ul></div>` : '';
      }).join('') || '<p class="muted">' + t('No scheduled activities.','沒有已安排的行程。') + '</p>'}</section>
    <section class="section panel stack"><h2>${t('Expenses','支出')}</h2><p>${t('Actual spend','實際支出')} · ${h(amount(expenseTotals(trip).actual,trip.currency))}</p></section>
    <section class="section panel stack"><div class="row between"><h2>${t('Journal','日記')}</h2>${link('/journal/new?trip=' + trip.id,t('Write an entry','撰寫日記'))}</div>
    ${entries.map(entry => {
      const image = ctx.photo(entry.photoIds[0]);
      const text = textOnly(entry.content).replace(/\s+/g,' ').trim();
      const excerpt = text.length > 180 ? text.slice(0,180).trimEnd() + '…' : text;
      return `<a class="journal-summary" href="#${journalPath(entry)}"><div><small>${h(dateText(entry.date))}</small>
        <strong>${h(entry.title || t('Untitled entry','未命名日記'))}</strong>
        ${excerpt ? '<p>' + h(excerpt) + '</p>' : ''}</div>
        ${image ? `<img src="${image}" alt="" loading="lazy">` : ''}</a>`;
    }).join('') || '<p class="muted">' + t('No linked entries.','沒有連結的日記。') + '</p>'}</section>`;
}
export function album(ctx, trip) {
  return heading(t('Album','相簿'),link(memoryPath(trip),t('Back','返回')),trip.title) +
    form('album',field('files',t('Add photos','新增照片'),'',{type:'file',required:true,wide:true,attrs:'multiple accept="image/*"'}),'',t('Import photos','匯入照片')) +
    `<section class="section grid photo-grid">${trip.album.map((entry,index) => `<article class="card">
      <button class="photo-button" type="button" data-action="viewPhoto:${entry.photoId}"><img class="media" src="${ctx.photo(entry.photoId)}" loading="lazy" alt="${h(entry.caption || t('Album photo','相簿照片'))}"></button>
      <div class="card-body stack">${form('caption',`<input type="hidden" name="id" value="${entry.id}">` + field('caption',t('Caption','照片描述'),entry.caption,{wide:true}))}
      <div class="actions">
      ${index ? action('albumUp:' + entry.id,'↑<span class="screen-reader">' + t('Move photo up','上移照片') + '</span>') : ''}
      ${index < trip.album.length-1 ? action('albumDown:' + entry.id,'↓<span class="screen-reader">' + t('Move photo down','下移照片') + '</span>') : ''}
      ${trip.coverPhoto === entry.photoId ? '<span class="pill">' + t('Cover','封面') + '</span>' : action('albumCover:' + entry.photoId,t('Set as cover','設為封面'))}
      ${action('removePhoto:' + entry.id,t('Remove','移除'),'danger')}</div></div></article>`).join('')}</section>`;
}
const moodOptions = () => [['',t('None','無')],['happy',t('Happy','開心')],['calm',t('Calm','平靜')],['curious',t('Curious','好奇')],['tired',t('Tired','疲倦')],['sad',t('Sad','難過')]];
function parseContent(value) {
  const template = document.createElement('template');
  template.innerHTML = value || '';
  return template;
}
const textOnly = html => parseContent(html).content.textContent || '';
function sanitize(value) {
  const template = parseContent(value);
  const allowed = new Set(['P','BR','B','STRONG','I','EM','UL','OL','LI','DIV']);
  for (const node of [...template.content.querySelectorAll('*')]) {
    if (!allowed.has(node.tagName)) {
      if (['SCRIPT','STYLE','IFRAME','SVG','MATH','TEMPLATE'].includes(node.tagName)) node.remove();
      else node.replaceWith(...node.childNodes);
      continue;
    }
    for (const attr of [...node.attributes]) node.removeAttribute(attr.name);
  }
  return template.innerHTML;
}
export function journal(ctx) {
  const entries = [...ctx.data.journals].sort((a,b) => b.date.localeCompare(a.date) || b.updatedAt-a.updatedAt);
  return heading(t('Journal','日記'),link('/journal/new',icon('plus') + t('New entry','新增日記'),'primary')) +
    (entries.length ? `<div class="filter-bar"><input type="search" data-filter="search" aria-label="${t('Search journal','搜尋日記')}" placeholder="${t('Search journal','搜尋日記')}"></div>
    <div class="grid">${entries.map(entry => `<article class="card" data-record data-search="${h([entry.title,textOnly(entry.content),entry.location].join(' '))}"><a class="record-cover" href="#${journalPath(entry)}${entry.status === 'draft' ? '/edit' : ''}">
    ${entry.photoIds[0] ? `<img class="media" src="${ctx.photo(entry.photoIds[0])}" alt="" loading="lazy">` : ''}
    <div class="card-body"><h2>${h(entry.title || t('Untitled entry','未命名日記'))}</h2><p class="muted">${h([dateText(entry.date),entry.location,moodOptions().find(([key]) => key && key === entry.mood)?.[1],entry.status === 'draft' ? t('Draft','草稿') : ''].filter(Boolean).join(' · '))}</p><p>${h(textOnly(entry.content).slice(0,120))}</p></div></a></article>`).join('')}</div><div data-no-results hidden>${empty(t('No matching journal entries.','找不到符合的日記。'))}</div>` :
    empty(t('Your journal entries will appear here.','日記會顯示在這裡。')));
}
export function journalPage(ctx, entry) {
  const trip = ctx.find('trips',entry.tripId);
  return heading(entry.title || t('Untitled entry','未命名日記'),link(journalPath(entry) + '/edit',t('Edit','編輯')),
    [dateText(entry.date),entry.location,moodOptions().find(([key]) => key && key === entry.mood)?.[1]].filter(Boolean).join(' · ')) +
    `<article class="panel stack">${trip ? link('/trips/' + trip.id,h(trip.title)) : ''}<div class="journal-body">${sanitize(entry.content)}</div>
    <div class="grid photo-grid">${entry.photoIds.map(key => `<button class="photo-button" type="button" data-action="viewPhoto:${key}"><img class="media" src="${ctx.photo(key)}" loading="lazy" alt="${t('Journal photo','日記照片')}"></button>`).join('')}</div></article>`;
}
export function journalEditor(ctx, previous) {
  const linked = new URLSearchParams(location.hash.split('?')[1] || '').get('trip');
  const entry = previous || {id:id(),tripId:linked || '',date:today(),status:'draft',photoIds:[]};
  const trip = ctx.find('trips',entry.tripId);
  return heading(previous ? t('Edit entry','編輯日記') : t('New entry','新增日記')) +
    form('journal',`<input type="hidden" name="id" value="${entry.id}">
    ${field('title',t('Title (optional)','標題（選填）'),entry.title,{wide:true})}
    ${field('date',t('Date','日期'),entry.date,{type:'date',required:true})}
    ${field('mood',t('Mood','心情'),entry.mood,{options:moodOptions()})}
    ${field('location',t('Location','地點'),entry.location)}
    ${field('tripId',t('Trip (optional)','旅行（選填）'),entry.tripId,{options:[['',t('Independent entry','獨立日記')],...ctx.data.trips.map(record => [record.id,record.title])]})}
    ${field('tripDay',t('Trip day (optional)','旅行日期（選填）'),entry.tripDay || 0,{options:[[0,t('None','無')],...(trip ? dayOptions(trip,false) : [])]})}
    <div class="wide stack"><div class="actions" aria-label="${t('Formatting','文字格式')}">
    ${action('format:bold','<strong>B</strong><span class="screen-reader">' + t('Bold','粗體') + '</span>')}
    ${action('format:italic','<em>I</em><span class="screen-reader">' + t('Italic','斜體') + '</span>')}
    ${action('format:insertUnorderedList',t('List','清單'))}</div>
    <div class="editor" data-editor contenteditable="true" role="textbox" aria-label="${t('Journal text','日記內文')}" aria-multiline="true">${sanitize(entry.content)}</div></div>
    ${field('files',t('Add photos','新增照片'),'',{type:'file',wide:true,attrs:'accept="image/*" multiple'})}
    ${trip?.album.length ? field('albumPhoto',t('Reuse a trip photo','使用旅行相簿照片'),'',{options:[['',t('None','無')],...trip.album.map((photo,index) => [photo.photoId,photo.caption || t('Photo ' + (index+1),'照片 ' + (index+1))])]}) : ''}
    <div class="grid photo-grid wide">${entry.photoIds.map(key => `<label class="stack"><img class="media" src="${ctx.photo(key)}" alt=""><span><input class="check" type="checkbox" name="removePhoto" value="${key}">${t('Remove photo','移除照片')}</span></label>`).join('')}</div>
    <p class="muted wide" data-draft-status role="status"></p>`,'/journal',t('Save entry','儲存日記')) +
    (previous ? '<div class="section">' + action('deleteJournal:' + entry.id,t('Delete entry','刪除日記'),'danger') + '</div>' : '');
}
let timer;
let pending;
let inFlight = Promise.resolve();
function journalFields(ctx, form, values) {
  const key = values.get('id');
  const previous = ctx.find('journals',key);
  const tripId = values.get('tripId');
  const trip = ctx.find('trips',tripId);
  const day = Number(values.get('tripDay')) || 0;
  return {
    id:key, title:values.get('title').trim(), date:values.get('date') || today(), mood:values.get('mood'),
    location:values.get('location'), tripId, tripDay:trip && day <= trip.dayCount ? day : 0,
    content:sanitize(form.querySelector('[data-editor]').innerHTML),
    photoIds:previous?.photoIds || [], updatedAt:Date.now(), createdAt:previous?.createdAt || Date.now(), status:previous?.status || 'draft',
  };
}
export function scheduleDraft(ctx, form) {
  if (!form) return;
  const values = new FormData(form);
  if (form.elements.tripDay.dataset.trip !== values.get('tripId')) {
    const previous = form.elements.tripDay.value;
    form.elements.tripDay.dataset.trip = values.get('tripId');
    const trip = ctx.find('trips',values.get('tripId'));
    form.elements.tripDay.replaceChildren(new Option(t('None','無'),'0'),
      ...(trip ? dayOptions(trip,false).map(([key,label]) => new Option(label,key,false,String(key) === previous)) : []));
  }
  const status = form.querySelector('[data-draft-status]');
  pending = { record:journalFields(ctx,form,new FormData(form)), status };
  status.textContent = t('Saving…','儲存中…');
  clearTimeout(timer);
  timer = setTimeout(() => flushDraft().catch(() => {}),850);
}
export function flushDraft() {
  clearTimeout(timer);
  if (!pending) return inFlight;
  const {record, status} = pending;
  pending = null;
  inFlight = inFlight.catch(() => {}).then(async () => {
    try {
      await one('journals',record);
      status.textContent = t('Saved locally','已儲存於本機');
    } catch (error) {
      status.textContent = t('Autosave failed. Try saving again.','自動儲存失敗，請再試一次。');
      throw error;
    }
  });
  return inFlight;
}
async function photosFrom(files, quality) {
  const result = { photos:[], failed:0 };
  for (const file of files.filter(file => file.size)) {
    try { result.photos.push(await importPhoto(file,quality)); } catch { result.failed++; }
  }
  return result;
}
export async function rememberSubmit(ctx, name, values, element) {
  const trip = ctx.find('trips',ctx.parts[1]);
  if (name === 'journal') {
    pending = null;
    await flushDraft().catch(() => {});
    const record = journalFields(ctx,element,values);
    const { photos, failed } = await photosFrom(values.getAll('files'),ctx.prefs.quality);
    const removed = new Set(values.getAll('removePhoto'));
    const photoIds = new Set(record.photoIds.filter(key => !removed.has(key)));
    const chosen = values.get('albumPhoto');
    if (chosen && ctx.find('photos',chosen)) photoIds.add(chosen);
    photos.forEach(photo => photoIds.add(photo.id));
    if (!textOnly(record.content).trim() && !photoIds.size) throw Error(failed ?
      t('No photo could be imported. Try JPEG, PNG or WebP.','照片匯入失敗，請嘗試 JPEG、PNG 或 WebP。') :
      t('Add some text or a photo.','請加入文字或照片。'));
    await change([...photos.map(photo => ['photos',photo]),['journals',{...record,photoIds:[...photoIds],status:'saved'}]]);
    ctx.go(journalPath(record));
    if (failed) ctx.toast(t(failed + ' photo(s) could not be imported.',failed + ' 張照片未能匯入。'));
    return;
  }
  if (!trip) throw Error(t('Trip not found.','找不到旅行。'));
  if (name === 'album') {
    const {photos,failed} = await photosFrom(values.getAll('files'),ctx.prefs.quality);
    if (!photos.length) throw Error(t('No photo could be imported. Try JPEG, PNG or WebP.','照片匯入失敗，請嘗試 JPEG、PNG 或 WebP。'));
    await change([...photos.map(photo => ['photos',photo]),
      ['trips',{...trip,album:[...trip.album,...photos.map(photo => ({id:id(),photoId:photo.id,caption:''}))],updatedAt:Date.now()}]]);
    if (failed) ctx.toast(t(failed + ' photo(s) could not be imported.',failed + ' 張照片未能匯入。'));
  } else if (name === 'caption') {
    await one('trips',{...trip,album:trip.album.map(entry => entry.id === values.get('id') ? {...entry,caption:values.get('caption')} : entry)});
    await ctx.refresh();
    ctx.toast(t('Caption saved.','已儲存描述。'));
    return;
  } else if (name === 'reflection') {
    await one('trips',{...trip,rating:values.get('rating'),favouriteMoment:values.get('favouriteMoment'),updatedAt:Date.now()});
  }
  await ctx.refresh();
}
export async function rememberAction(ctx, value) {
  const [name,key] = value.split(':');
  if (name === 'surpriseMemory') {
    const choices = pastMemories(ctx.data.trips);
    const alternatives = choices.filter(trip => trip.id !== ctx.lastSurprise);
    const pool = alternatives.length ? alternatives : choices;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      ctx.lastSurprise = picked.id;
      ctx.go(memoryPath(picked));
    }
    return true;
  }
  if (name === 'favouriteMemory') {
    const trip = ctx.find('trips',ctx.parts[1]);
    if (trip?.status === 'completed') {
      await one('trips',{...trip,isFavourite:!trip.isFavourite});
      await ctx.refresh();
      document.querySelector('[data-action="favouriteMemory"]')?.focus();
    }
    return true;
  }
  if (name === 'format') {
    const editor = document.querySelector('[data-editor]');
    editor.focus();
    document.execCommand(key);
    scheduleDraft(ctx,editor.closest('form'));
    return true;
  }
  if (name === 'viewPhoto') {
    const dialog = document.querySelector('#dialog');
    dialog.innerHTML = `<div class="stack">${action('close',t('Close','關閉'))}<img src="${ctx.photo(key)}" alt="${t('Full photo','完整照片')}"></div>`;
    dialog.showModal();
    return true;
  }
  if (name === 'deleteJournal') {
    if (confirm(t('Delete this journal entry?','刪除這篇日記？'))) {
      pending = null;
      await flushDraft().catch(() => {});
      await change([['journals',key,true]]);
      ctx.go('/journal');
    }
    return true;
  }
  if (!['albumUp','albumDown','albumCover','removePhoto'].includes(name)) return false;
  const trip = ctx.find('trips',ctx.parts[1]);
  const album = [...trip.album];
  let coverPhoto = trip.coverPhoto;
  if (name === 'albumCover') coverPhoto = key;
  else if (name === 'removePhoto') {
    if (!confirm(t('Remove this photo from the album? Any cover using it will remain.', '從相簿移除這張照片？使用中的封面會保留。'))) return true;
    album.splice(album.findIndex(entry => entry.id === key),1);
  } else {
    const index = album.findIndex(entry => entry.id === key);
    const target = index + (name === 'albumUp' ? -1 : 1);
    if (index >= 0 && target >= 0 && target < album.length) [album[index],album[target]] = [album[target],album[index]];
  }
  await one('trips',{...trip,album,coverPhoto,updatedAt:Date.now()});
  await ctx.refresh();
  return true;
}
