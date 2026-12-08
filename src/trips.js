import { dailyMemory, memoryPool } from './rediscover.js';
import { coverPicker } from './covers.js';
import { id, today, one, change, dateCount, offsetDate, tripRecord, status, importPhoto } from './data.js';
import { action, amount, asset, categories, currencyField, dateRange, dateText, empty, external, field, form, h, heading, icon,
  link, locationText, mapLink, moneyInput, parseMoney, t, tripStatus, typeLabel, types } from './ui.js';

const tripPath = trip => '/trips/' + trip.id;
const recent = (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
const upcoming = trip => ['upcoming', 'traveling'].includes(status(trip));
const upcomingOrder = (a, b) => a.startDate.localeCompare(b.startDate);
const completed = data => data.trips.filter(trip => trip.status === 'completed');
export function footprint(data) {
  const trips = completed(data);
  const cities = new Set();
  const regions = new Map();
  const countries = new Set();
  for (const trip of trips) {
    const region = locationText(trip).trim();
    if (region) regions.set(region.toLowerCase(), region);
    for (const country of (trip.country || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)) countries.add(country);
    for (const city of (trip.city || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)) cities.add((trip.country || '').trim().toLowerCase() + ':' + city);
  }
  return { regions:[...regions.values()].sort(), trips: trips.length, cities: cities.size, countries: countries.size, days: trips.filter(trip => trip.startDate).reduce((sum, trip) => sum + (trip.type === 'half' ? .5 : trip.dayCount), 0) };
}

export function home(ctx) {
  const { data } = ctx;
  const next = data.trips.filter(upcoming).sort(upcomingOrder)[0];
  const memory = completed(data).sort(recent)[0];
  const place = [...data.places].sort((a, b) => b.createdAt - a.createdAt)[0];
  const countdown = next ? Math.max(0, dateCount(today(), next.startDate) - 1) : 0;
  const metrics = footprint(data);
  const date = today();
  const year = date.slice(0,4);
  const visited = data.places.filter(place => ['visited','again'].includes(place.status)).length;
  const pool = memoryPool(data.trips,date);
  const rediscovered = dailyMemory(pool.entries,date,ctx.memoryRotation || 0);
  const rediscoveryTitle = pool.kind === 'day' ? t('On This Day','歷史上的今天') :
    pool.kind === 'month' ? t('This month in your memories','這個月的過往回憶') : t('Rediscover a memory','重溫一段回憶');
  const yearsAgo = rediscovered?.match ? Number(year) - Number(rediscovered.match.slice(0,4)) : 0;

  const stat = (name, value, symbol, spokenValue = '') => `<div class="stat"><span class="symbol">${icon(symbol)}</span><div>
    <strong${spokenValue ? ' aria-hidden="true"' : ''}>${h(value)}</strong>
    ${spokenValue ? '<span class="screen-reader">' + h(spokenValue) + '</span>' : ''}<small>${name}</small>
  </div></div>`;
  const card = (title, symbol, record, path, caption, missing, preview = '') => {
    const body = `<div class="card-body"><h2>${icon(symbol)}${title}</h2>${record ?
      `<div><h3>${h(record.title)}</h3><p class="muted">${h(caption)}</p></div>` : `<p class="muted">${missing}</p>`}</div>`;
    return `<article class="card content-card">${record ? `<a class="card-link" href="#${path}">${preview || ctx.cover(record)}${body}</a>` : body}</article>`;
  };
  const previews = memory?.album.slice(0, 3).map(photo => ctx.photo(photo.photoId)).filter(Boolean) || [];
  return `<section class="hero">
    <img class="hero-art" src="${asset('landscape.svg')}" alt="">
    <div class="hero-copy"><h1>${t('Where to next?','下一站去哪裡？')}</h1><p class="tagline">${t('Places to go. Memories to keep.','有些地方，想去。有些回憶，想留下。')}</p>
    <p class="support">${t('Your journeys, your places, your stories.','你的旅程、景點與故事。')}</p>
    ${link('/trips/new', icon('plus') + t('Plan a trip','規劃旅行'), 'primary')}</div>
    </section>
    <div class="section home-dashboard">
    ${card(t('Upcoming trip','即將出發'), 'calendar-days', next, next && tripPath(next), next && [locationText(next), dateRange(next), status(next) === 'traveling' ? t('Traveling','旅途中') : countdown === 1 ? t('Tomorrow','明天') : t('In ' + countdown + ' days', countdown + ' 天後')].filter(Boolean).join(' · '), t('No upcoming trips yet.','目前沒有即將出發的旅行。'))}
    <section class="home-stats" aria-labelledby="home-stats"><h2 id="home-stats">${t('Your travel at a glance','旅行一覽')}</h2>
    <div class="stats">${stat(t('Trips','旅行'), metrics.trips,'map')}${stat(t('Cities','城市'), metrics.cities,'building-2')}${stat(t('Places','景點'), visited + '/' + data.places.length,'map-pin',t(visited + ' visited out of ' + data.places.length + ' saved','已造訪 ' + visited + ' 個，共收藏 ' + data.places.length + ' 個'))}${stat(t('Photos','照片'), data.photos.filter(photo => photo.id !== ctx.prefs.avatarPhotoId).length,'camera')}</div></section>
    ${card(t('Recent memories','近期回憶'), 'images', memory, memory && '/memories/' + memory.id, memory && dateRange(memory), t('Completed trips will appear here.','完成的旅行會顯示在這裡。'), previews.length ? `<div class="memory-strip">${previews.map(url => `<img src="${url}" alt="" loading="lazy">`).join('')}</div>` : '')}
    ${card(t('Recently saved place','最近儲存的景點'), 'map-pin', place, place && '/places/' + place.id, place && [locationText(place), {want:t('Want to go','想去'),visited:t('Visited','已造訪'),again:t('Visit again','想再訪')}[place.status]].filter(Boolean).join(' · '), t('Saved places will appear here.','收藏的景點會顯示在這裡。'))}
    </div>
    <section class="section home-secondary">
      <div class="stack">
        ${card(rediscoveryTitle,'images',rediscovered?.trip,rediscovered && '/memories/' + rediscovered.trip.id,
          rediscovered && [dateRange(rediscovered.trip),yearsAgo && t(yearsAgo + (yearsAgo === 1 ? ' year ago' : ' years ago'),yearsAgo + ' 年前')].filter(Boolean).join(' · '),
          t('Add a past trip to revisit it here.','新增過往旅行，就能在這裡重溫回憶。'))}
        <div>${pool.entries.length > 1 ? action('rediscoverHome',t('Rediscover','換一段回憶')) :
          !rediscovered ? link('/memories/new',t('Add a past trip','新增過往旅行')) : ''}</div>
      </div>
    </section>`;
}
const partyOptions = () => [['',t('Unspecified','未指定')],['solo',t('Solo','獨自出遊')],['together',t('With others','與他人同行')]];
export function partyLabel(trip) {
  if (trip.party === 'together' && trip.companions?.trim()) {
    return t('With ', '同行者：') + trip.companions.trim();
  }
  return partyOptions().find(([key]) => key && key === trip.party)?.[1] || '';
}
const parseTags = value => value.split(/[,，]/).map(tag => tag.trim()).filter(Boolean);
function uniqueTags(tags) {
  const seen = new Set();
  return tags.filter(tag => {
    const key = tag.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function tripTags(ctx, record) {
  const suggestions = uniqueTags(ctx.data.trips.flatMap(trip => parseTags(trip.tags || '')));
  const buttons = suggestions.map(tag => `<button class="tag-option" type="button" data-action="addTag" data-tag="${h(tag)}">+ ${h(tag)}</button>`).join('');
  return field('tags',t('Tags','標籤'),record.tags,{wide:true,help:t('Separate tags with commas.','多個標籤可用逗號分隔。')}) +
    (buttons ? `<div class="wide actions" aria-label="${t('Previously used tags','曾用標籤')}">${buttons}</div>` : '');
}
export function tripCard(ctx, trip, base = '/trips/') {
  return `<article class="card" data-record data-search="${h([trip.title, trip.city, trip.country, trip.tags, trip.party === 'together' ? trip.companions : ''].join(' '))}"><a class="record-cover" href="#${base + trip.id}">
    ${ctx.cover(trip)}<div class="card-body"><h2>${h(trip.title)}</h2><p class="muted">${h([dateRange(trip), locationText(trip)].filter(Boolean).join(' · '))}</p>
    <div class="trip-meta"><span class="pill">${h(typeLabel(trip.type))}</span><span class="pill">${h(tripStatus(status(trip)))}</span>${partyLabel(trip) ? '<span class="pill">' + h(partyLabel(trip)) + '</span>' : ''}</div></div></a>
    ${base === '/trips/' ? `<details class="card-menu"><summary aria-label="${t('Trip actions','旅行操作')}">⋯</summary><div class="actions">${link(tripPath(trip) + '/edit',t('Edit','編輯'))}${action('copyTrip:' + trip.id,t('Duplicate','複製'))}${action('deleteTrip:' + trip.id,t('Delete','刪除'),'danger')}</div></details>` : ''}</article>`;
}
export function trips(ctx, filter) {
  const list = ctx.data.trips.filter(trip => filter === 'drafts' ? status(trip) === 'draft' : filter === 'upcoming' ? upcoming(trip) : true)
    .sort(filter === 'upcoming' ? upcomingOrder : recent);
  return heading(t('Trips','旅行'), link('/trips/new',icon('plus') + t('New trip','新增旅行'),'primary')) +
    `<nav class="tabs" aria-label="${t('Trip filters','旅行篩選')}">${[['',t('All','全部')],['upcoming',t('Upcoming','即將出發')],['drafts',t('Drafts','草稿')]].map(([path,label]) => link('/trips' + (path ? '/' + path : ''),label,(filter || '') === path ? 'active' : '')).join('')}</nav>
    ${list.length ? `<div class="filter-bar"><input type="search" data-filter="search" aria-label="${t('Search trips','搜尋旅行')}" placeholder="${t('Search trips','搜尋旅行')}"></div><div class="grid">${list.map(trip => tripCard(ctx, trip)).join('')}</div><div data-no-results hidden>${empty(t('No matching trips.','找不到符合的旅行。'))}</div>` : empty(t('No trips in this view.','這個分類還沒有旅行。'))}`;
}
export function tripForm(ctx, trip, memory = false) {
  const record = trip || { type:'day', currency:ctx.prefs.currency, dayCount:2 };
  const multi = record.type === 'multi';
  const title = trip ? t('Edit trip','編輯旅行') : memory ? t('Add a past trip','新增過往旅行') : t('Plan a trip','規劃旅行');
  return heading(title) + form('trip',
    field('title',t('Trip name','旅行名稱'),record.title,{ required:true, wide:true, attrs:'maxlength="160"' }) +
    field('type',t('Trip type','旅行類型'),record.type,{ options:types() }) +
    field('party',t('Travel party','出遊方式'),record.party,{ options:partyOptions() }) +
    field('companions',t('Who are you traveling with?','和誰一起？'),record.companions,{
      help:t('Optional. Enter names or nicknames.','選填，可輸入姓名或暱稱。'),
      attrs:record.party === 'together' ? '' : 'disabled',
    }).replace('<label ',record.party === 'together' ? '<label ' : '<label hidden ') +
    field('startDate',t('Start date','開始日期'),record.startDate,{ type:'date', help:t('Leave blank if undecided.','日期未定可留空。') }) +
    field('endDate',t('End date','結束日期'),record.endDate,{ type:'date', attrs:multi ? '' : 'disabled' }).replace('<label ', '<label ' + (multi ? '' : 'hidden ')) +
    field('dayCount',t('Number of days when undated','日期未定時的天數'),multi ? record.dayCount : 2,{ type:'number', attrs:'min="2" max="366" ' + (multi ? '' : 'disabled') }).replace('<label ', '<label ' + (multi ? '' : 'hidden ')) +
    field('city',t('Cities or destinations','城市或目的地'),record.city,{ help:t('Separate multiple places with commas.','多個地點以逗號分隔。') }) +
    field('country',t('Countries','國家'),record.country) +
    `<details class="wide advanced"><summary>${t('Cover, tags and budget','封面、標籤與預算')}</summary><div class="fields">
    ${coverPicker(record.cover)}
    ${record.coverPhoto ? `<label class="wide"><input class="check" type="checkbox" name="useIllustration" value="yes"> ${t('Replace the current photo cover with this illustration','將目前的照片封面換成所選插畫')}</label>` : ''}
    ${tripTags(ctx,record)}
    ${trip ? '' : currencyField('currency',t('Currency (ISO code)','幣別代碼'),record.currency)}
    ${moneyInput('budget',t('Total budget','總預算'),record.budget,record.currency)}
    </div></details>`,trip ? tripPath(trip) : memory ? '/memories' : '/trips',trip ? t('Save changes','儲存變更') : t('Create trip','建立旅行'));
}
function dialog(content) {
  const dialog = document.querySelector('#dialog');
  dialog.innerHTML = content;
  dialog.showModal();
}
const hidden = (name,value) => `<input type="hidden" name="${name}" value="${h(value)}">`;
export function dayOptions(trip, includeInbox = true) {
  const inbox = includeInbox ? [[0,t('Inbox','暫存區')]] : [];
  if (trip.type !== 'multi') {
    return [...inbox, [1, trip.startDate ? dateText(trip.startDate) : t('Itinerary','行程')]];
  }
  return [...inbox, ...Array.from({length:trip.dayCount}, (_,index) => [index+1,
    t('Day ' + (index+1), '第 ' + (index+1) + ' 天') + (trip.startDate ? ' · ' + dateText(offsetDate(trip.startDate,index)) : '')])];
}
function activityList(trip, day) {
  const records = trip.items.filter(item => item.day === day);
  return `<ul class="items drop" data-drop="${day}">${records.map((item, index) => `<li class="item" draggable="true" data-drag="${h(item.id)}">
    <div class="row between"><strong>${h(item.title)}</strong>${item.startTime ? `<span>${h(item.startTime)}</span>` : ''}</div>
    <p class="muted">${h([categories().find(([key]) => key === item.category)?.[1], item.transport].filter(Boolean).join(' · '))}</p>
    <details><summary>${t('Details','詳細資訊')}</summary><p class="journal-body">${h([item.endTime && t('Ends at ','結束時間 ') + item.endTime, item.duration && t('Stay: ','停留 ') + item.duration + t(' min',' 分鐘'), item.address,item.transportDuration && item.transportDuration + ' min',item.notes].filter(Boolean).join('\n'))}</p>
    <div class="actions">${mapLink(item.address,item.mapUrl)}${external(item.sourceUrl,t('Source','來源'))}</div></details>
    <div class="actions small-gap">
      <label><span class="screen-reader">${t('Move activity','移動行程')} ${h(item.title)}</span><select data-move="${h(item.id)}"><option value="${day}">${t('Move to…','移動到…')}</option>${dayOptions(trip).filter(([key]) => key !== day).map(([key,label]) => `<option value="${key}">${h(label)}</option>`).join('')}</select></label>
      ${index > 0 ? action('up:' + item.id,'<span aria-hidden="true">↑</span><span class="screen-reader">' + t('Move up','上移') + '</span>') : ''}
      ${index < records.length-1 ? action('down:' + item.id,'<span aria-hidden="true">↓</span><span class="screen-reader">' + t('Move down','下移') + '</span>') : ''}
      ${action('activity:' + item.id,t('Edit','編輯'))}
    </div></li>`).join('')}${records.length ? '' : `<li class="muted">${t('Drop or add an activity here.','拖放或新增行程到這裡。')}</li>`}</ul>`;
}
function itinerary(ctx, trip) {
  const day = Math.max(1, Math.min(ctx.day, trip.dayCount));
  return `<div class="itinerary">
    <section class="panel">${trip.type === 'multi' ? `<div class="day-tabs">${dayOptions(trip,false).map(([key,label]) => action('day:' + key,h(label),day === key ? 'active' : '')).join('')}</div>` : ''}
    <div class="actions">${action('activity:new:' + day,icon('plus') + t('Add activity','新增行程'),'primary')}${action('pickPlace',t('Add from Places','從景點收藏加入'))}</div>
    ${activityList(trip,day)}</section>
    <details class="panel inbox" ${ctx.inbox || matchMedia('(min-width: 761px)').matches ? 'open' : ''}><summary class="subheading">${t('Inbox','暫存區')} (${trip.items.filter(item => item.day === 0).length})</summary><div class="inbox-content">${action('activity:new:0',icon('plus') + t('Add to inbox','新增至暫存區'))}${activityList(trip,0)}</div></details></div>`;
}
export function expenseTotals(trip) {
  return trip.expenses.reduce((totals, line) => ({ estimated:totals.estimated + (line.estimated || 0), actual:totals.actual + (line.actual || 0) }),{ estimated:0, actual:0 });
}
function budget(trip) {
  const totals = expenseTotals(trip);
  const totalBlock = (label,value) => `<div><p class="muted">${label}</p><h3>${h(value)}</h3></div>`;
  const categoryRows = categories().map(([key,label]) => {
    const rows = trip.expenses.filter(expense => expense.category === key);
    const subtotal = expenseTotals({ expenses:rows });
    return rows.length ? `<p>${h(label)} · ${h(amount(subtotal.estimated,trip.currency))} / ${h(amount(subtotal.actual,trip.currency))}</p>` : '';
  }).join('');
  return `<section class="panel stack"><div class="heading"><h2>${t('Budget','預算')} · ${h(trip.currency)}</h2>${action('expense:new',icon('plus') + t('Add expense','新增支出'),'primary')}</div>
  <div class="grid">${totalBlock(t('Total budget','總預算'),trip.budget == null ? t('Not set','未設定') : amount(trip.budget,trip.currency))}
  ${totalBlock(t('Estimated','預估支出'),amount(totals.estimated,trip.currency))}
  ${totalBlock(t('Actual','實際支出'),amount(totals.actual,trip.currency))}</div>
  ${trip.budget != null ? `<p>${t('Remaining (estimated / actual)','剩餘預算（預估／實際）')} · ${h(amount(trip.budget-totals.estimated,trip.currency))} / ${h(amount(trip.budget-totals.actual,trip.currency))}</p>` : ''}
  ${categoryRows ? `<details><summary>${t('By category · Estimated / actual','按類別・預估／實際')}</summary>${categoryRows}</details>` : ''}
  ${trip.expenses.map(expense => `<div class="item row between"><div><strong>${h(expense.title)}</strong><p>${h(amount(expense.estimated,trip.currency))} / ${h(amount(expense.actual,trip.currency))}</p></div>${action('expense:' + expense.id,t('Edit','編輯'))}</div>`).join('') || empty(t('No expenses yet.','還沒有支出。'))}</section>`;
}
function info(trip) {
  return `<div class="stack"><section class="panel stack"><div class="heading"><h2>${t('Bookings','預訂')}</h2>${action('reservation:new',icon('plus') + t('Add booking','新增預訂'),'primary')}</div>
  ${trip.reservations.map(booking => `<article class="item stack"><div class="row between"><h3>${h(booking.title)}</h3>${action('reservation:' + booking.id,t('Edit','編輯'))}</div><p class="journal-body">${h([booking.type, booking.address, [booking.start,booking.end].filter(Boolean).join(' – '),booking.reference,booking.notes].filter(Boolean).join('\n'))}</p>
  <div class="actions">${mapLink(booking.address)}${external(booking.url,t('Booking link','預訂連結'))}</div></article>`).join('') || empty(t('No bookings yet.','還沒有預訂。'))}</section>
  <section class="panel stack"><h2>${t('Notes','備忘錄')}</h2>${form('tripNotes',field('notes',t('Trip notes','旅行備忘'),trip.notes,{type:'textarea',wide:true}))}</section></div>`;
}
export function tripPage(ctx, trip, view) {
  const tabs = [['',t('Itinerary','行程')],['budget',t('Budget','預算')],['info',t('Info','資訊')],['memories',t('Memories','回憶')]];
  const body = view === 'budget' ? budget(trip) : view === 'info' ? info(trip) : view === 'memories' ?
    `<section class="panel stack"><h2>${t('Trip memories','旅行回憶')}</h2><div class="actions">
      ${link('/memories/' + trip.id + '/album',t('Open album','開啟相簿'))}${link('/memories/' + trip.id,t('Open memory','開啟回顧'))}
      ${link('/journal/new?trip=' + trip.id,t('Write a journal entry','撰寫日記'))}
      ${trip.status !== 'completed' ? action('status:completed',t('Mark trip completed','標記整趟旅行完成'),'primary') : ''}</div></section>` : itinerary(ctx,trip);
  return ctx.cover(trip,'detail-banner') + heading(trip.title,`<div class="actions">${link(tripPath(trip) + '/edit',t('Edit','編輯'))}${action('cover',t('Cover','封面'))}</div>`,
    [dateRange(trip),locationText(trip),tripStatus(status(trip)),partyLabel(trip),trip.tags].filter(Boolean).join(' · ')) +
    `<nav class="tabs" aria-label="${t('Trip details','旅行詳情')}">${tabs.map(([path,label]) => link(tripPath(trip) + (path ? '/' + path : ''),label,(view || '') === path ? 'active' : '')).join('')}</nav>${body}
    <details class="section"><summary>${t('Trip actions','旅行操作')}</summary><div class="actions">
    ${trip.status === 'cancelled' || trip.status === 'completed' ? action('status:draft',t('Reopen trip','重新開啟旅行')) : action('status:cancelled',t('Cancel trip','取消旅行'))}
    ${action('copyTrip:' + trip.id,t('Duplicate','複製'))}${action('deleteTrip:' + trip.id,t('Delete','刪除'),'danger')}</div></details>`;
}

function editor(trip, kind, key, day) {
  const item = trip[{ activity:'items', expense:'expenses', reservation:'reservations' }[kind]].find(row => row.id === key) || {};
  const title = field('title',t('Name','名稱'),item.title,{required:true,wide:true});
  let fields;
  if (kind === 'activity') {
    fields = title + field('day',t('Day or inbox','日期或暫存區'),item.day ?? day,{options:dayOptions(trip)}) +
      field('category',t('Category','類別'),item.category || 'sight',{options:categories()}) +
      field('startTime',t('Start time','開始時間'),item.startTime,{type:'time',help:t('Optional','選填')}) +
      `<details class="wide advanced"><summary>${t('Timing and other details','時間及其他細節')}</summary><div class="fields">` +
      field('endTime',t('End time','結束時間'),item.endTime,{type:'time'}) +
      field('duration',t('Stay (minutes)','停留分鐘'),item.duration,{type:'number',attrs:'min="0"'}) +
      field('address',t('Address','地址'),item.address) +
      field('transport',t('Transport','交通方式'),item.transport) +
      field('transportDuration',t('Travel time (minutes)','交通分鐘'),item.transportDuration,{type:'number',attrs:'min="0"'}) +
      field('mapUrl',t('Map URL','地圖連結'),item.mapUrl,{type:'url'}) +
      field('sourceUrl',t('Source URL','來源連結'),item.sourceUrl,{type:'url'}) +
      moneyInput('estimated',t('Estimated cost','預估費用'),trip.expenses.find(line => line.itemId === item.id)?.estimated,trip.currency) +
      field('notes',t('Notes','備註'),item.notes,{type:'textarea',wide:true}) + '</div></details>';
  } else if (kind === 'expense') {
    fields = title + field('category',t('Category','類別'),item.category || 'other',{options:categories()}) +
      field('date',t('Date','日期'),item.date,{type:'date'}) +
      moneyInput('estimated',t('Estimated amount','預估金額'),item.estimated,trip.currency) +
      moneyInput('actual',t('Actual amount','實際金額'),item.actual,trip.currency) +
      field('itemId',t('Activity','行程'),item.itemId,{options:[['',t('None','無')],...trip.items.map(row => [row.id,row.title])]}) +
      field('reservationId',t('Booking','預訂'),item.reservationId,{options:[['',t('None','無')],...trip.reservations.map(row => [row.id,row.title])]});
  } else {
    fields = title + field('type',t('Booking type','預訂類型'),item.type,{options:[['lodging',t('Accommodation','住宿')],['transport',t('Transport','交通')],['activity',t('Activity','活動')],['other',t('Other','其他')]]}) +
      field('address',t('Address','地址'),item.address) +
      field('start',t('Start / check-in','開始／入住'),item.start,{type:'datetime-local'}) +
      field('end',t('End / check-out','結束／退房'),item.end,{type:'datetime-local'}) +
      field('reference',t('Confirmation number','確認編號'),item.reference) +
      field('url',t('Booking URL','預訂連結'),item.url,{type:'url'}) +
      moneyInput('estimated',t('Estimated cost','預估費用'),trip.expenses.find(line => line.reservationId === item.id)?.estimated,trip.currency) +
      field('notes',t('Notes','備註'),item.notes,{type:'textarea',wide:true});
  }
  dialog(`<div class="row between"><h2>${{activity:t('Activity','行程'),expense:t('Expense','支出'),reservation:t('Booking','預訂')}[kind]}</h2>${action('close',t('Close','關閉'))}</div>
    ${form(kind, hidden('id',item.id || '') + fields)}
    ${item.id ? action('remove:' + kind + ':' + item.id,t('Delete','刪除'),'danger') : ''}`);
}
const save = (trip, props) => one('trips', { ...trip, ...props, updatedAt:Date.now() });
export async function tripSubmit(ctx, name, values) {
  const fields = Object.fromEntries(values);
  const trip = ctx.find('trips',ctx.parts[1]);
  if (name === 'trip') {
    const startDate = fields.startDate;
    const endDate = fields.type === 'multi' ? fields.endDate : startDate;
    if (fields.type === 'multi' && (Boolean(startDate) !== Boolean(endDate) || endDate && endDate <= startDate))
      throw Error(t('Enter both dates, with an end date after the start, or leave both blank.','請同時填寫起訖日期，並讓結束日晚於開始日，或兩欄均留空。'));
    const dayCount = fields.type === 'multi' ? startDate ? dateCount(startDate,endDate) : Number(fields.dayCount) : 1;
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 366) throw Error(t('Choose a trip length between 1 and 366 days.','旅行長度需介於 1 至 366 天。'));
    const title = fields.title.trim();
    if (!title) throw Error(t('Enter a trip name.','請輸入旅行名稱。'));
    const currency = trip?.currency || fields.currency.toUpperCase();
    const useIllustration = fields.useIllustration === 'yes';
    delete fields.useIllustration;
    const companions = fields.party === 'together' ? (fields.companions || '').trim() : '';
    const props = { ...fields, companions, ...(useIllustration ? { coverPhoto:'' } : {}), tags:uniqueTags(parseTags(fields.tags)).join(', '), dayCount, endDate, title, currency, budget:parseMoney(fields.budget,currency) };
    if (trip) {
      const displaced = trip.items.filter(item => item.day > dayCount);
      if (displaced.length && !confirm(t('Move activities from removed days to the inbox?', '是否將移除日期的行程移至暫存區？'))) return;
      const journals = ctx.data.journals.filter(entry => entry.tripId === trip.id && entry.tripDay > dayCount);
      await change([
        ['trips',{ ...trip,...props,items:trip.items.map(item => item.day > dayCount ? {...item,day:0} : item),updatedAt:Date.now() }],
        ...journals.map(entry => ['journals',{...entry,tripDay:0}]),
      ]);
      ctx.go(tripPath(trip));
    } else {
      const past = ctx.parts[0] === 'memories';
      const record = tripRecord({ ...props, status:past ? 'completed' : 'draft' });
      await one('trips',record);
      ctx.go((past ? '/memories/' : '/trips/') + record.id);
    }
    return;
  }
  if (!trip) throw Error(t('Trip not found.','找不到旅行。'));
  if (name === 'tripNotes') {
    await save(trip,{notes:fields.notes});
    await ctx.refresh();
    ctx.toast(t('Notes saved.','已儲存備忘錄。'));
    return;
  }
  if (name === 'cover') {
    const uploaded = fields.file?.size ? await importPhoto(fields.file,ctx.prefs.quality) : null;
    await change([
      ...(uploaded ? [['photos',uploaded]] : []),
      ['trips',{...trip,cover:fields.cover,coverPhoto:uploaded?.id || fields.coverPhoto || '',updatedAt:Date.now()}],
    ]);
    await ctx.refresh();
    return;
  }
  const table = {activity:'items',expense:'expenses',reservation:'reservations'}[name];
  const key = fields.id || id();
  const original = trip[table].find(item => item.id === key);
  const title = fields.title.trim();
  if (!title) throw Error(t('Enter a name.','請輸入名稱。'));
  const row = { ...original,...fields,id:key,title };
  let expenses = trip.expenses;
  if (name === 'activity') {
    row.day = Number(fields.day);
    if (row.startTime && row.endTime && row.endTime < row.startTime) throw Error(t('End time must follow start time.','結束時間需晚於開始時間。'));
    delete row.estimated;
  }
  if (name === 'reservation') {
    if (row.start && row.end && row.end < row.start) throw Error(t('End must follow start.','結束時間需晚於開始時間。'));
    delete row.estimated;
  }
  if (name === 'expense') {
    row.estimated = parseMoney(fields.estimated,trip.currency);
    row.actual = parseMoney(fields.actual,trip.currency);
    if (row.estimated == null && row.actual == null) throw Error(t('Enter an estimated or actual amount.','請至少輸入預估或實際金額。'));
    if (row.itemId && row.reservationId) throw Error(t('Link the expense to one activity or booking.','一筆支出可關聯一個行程或預訂。'));
    if (expenses.some(line => line.id !== key && (row.itemId && line.itemId === row.itemId || row.reservationId && line.reservationId === row.reservationId))) {
      throw Error(t('This activity or booking already has an expense.','此行程或預訂已有一筆支出。'));
    }
  } else {
    const ref = name === 'activity' ? 'itemId' : 'reservationId';
    const existing = expenses.find(line => line[ref] === key);
    const estimated = parseMoney(fields.estimated,trip.currency);
    if (existing || estimated != null) {
      const expense = {id:existing?.id || id(),title,category:row.category || 'lodging',...existing,[ref]:key,estimated};
      expenses = [...expenses.filter(line => line.id !== expense.id), ...(expense.estimated == null && expense.actual == null ? [] : [expense])];
    }
  }
  const records = original && (name !== 'activity' || original.day === row.day) ?
    trip[table].map(item => item.id === key ? row : item) : [...trip[table].filter(item => item.id !== key),row];
  await save(trip,{expenses,[table]:records});
  await ctx.refresh();
}

export async function tripDrop(ctx, key, day, target) {
  const trip = ctx.find('trips',ctx.parts[1]);
  const item = trip?.items.find(row => row.id === key);
  if (!item || target === key || !Number.isInteger(day) || day < 0 || day > trip.dayCount) return;
  const items = trip.items.filter(row => row.id !== key);
  const index = items.findIndex(row => row.id === target && row.day === day);
  items.splice(index < 0 ? items.length : index, 0, {...item,day});
  await save(trip,{items});
  await ctx.refresh();
}

export async function tripAction(ctx, value) {
  const [name,key,extra] = value.split(':');
  if (!['cover','activity','reservation','expense','day','status','copyTrip','deleteTrip','move','up','down','remove'].includes(name)) return false;
  const trip = ctx.find('trips',['copyTrip','deleteTrip'].includes(name) ? key : ctx.parts[1]);
  if (!trip) return false;
  switch (name) {
    case 'day':
      ctx.day = Number(key);
      await ctx.refresh();
      break;
    case 'activity':
    case 'reservation':
    case 'expense':
      editor(trip,name,key,Number(extra || ctx.day));
      break;
    case 'cover': {
      const choices = [...new Set([trip.coverPhoto,...trip.album.map(entry => entry.photoId)].filter(Boolean))];
      dialog(`<div class="row between"><h2>${t('Trip cover','旅行封面')}</h2>${action('close',t('Close','關閉'))}</div>` + form('cover',
        coverPicker(trip.cover) +
        field('coverPhoto',t('Existing photo','現有照片'),trip.coverPhoto,{options:[['',t('Use illustration','使用插畫')],...choices.map((photoId,index) => [photoId,trip.album.find(entry => entry.photoId === photoId)?.caption || t('Photo ' + (index+1),'照片 ' + (index+1))])]}) +
        field('file',t('Upload a cover','上傳封面'),'',{type:'file',attrs:'accept="image/*"',wide:true})));
      break;
    }
    case 'status':
      if (['draft','completed','cancelled'].includes(key)) {
        await save(trip,{status:key});
        await ctx.refresh();
      }
      break;
    case 'copyTrip': {
      const itemIds = new Map(trip.items.map(item => [item.id,id()]));
      const reservationIds = new Map(trip.reservations.map(booking => [booking.id,id()]));
      const copy = tripRecord({
        ...trip,id:id(),revision:0,isFavourite:false,title:trip.title + t(' (copy)','（副本）'),createdAt:Date.now(),updatedAt:Date.now(),
        startDate:'',endDate:'',status:'draft',rating:'',favouriteMoment:'',album:[],
        items:trip.items.map(item => ({...item,id:itemIds.get(item.id)})),
        reservations:trip.reservations.map(booking => ({...booking,id:reservationIds.get(booking.id),reference:''})),
        expenses:trip.expenses.filter(line => line.estimated != null).map(line => ({...line,id:id(),actual:null,itemId:itemIds.get(line.itemId),reservationId:reservationIds.get(line.reservationId)})),
      });
      await one('trips',copy);
      ctx.go(tripPath(copy));
      break;
    }
    case 'deleteTrip':
      if (confirm(t('Delete this trip, itinerary, expenses, bookings and album? Linked journal entries will be kept.', '刪除此旅行及其行程、支出、預訂和相簿？已連結的日記將保留。'))) {
        await change([['trips',trip.id,true],...ctx.data.journals.filter(entry => entry.tripId === trip.id).map(entry => ['journals',{...entry,tripId:'',tripDay:0}])]);
        ctx.go('/trips');
      }
      break;
    case 'move':
      await tripDrop(ctx,key,Number(extra));
      break;
    case 'up':
    case 'down': {
      const index = trip.items.findIndex(item => item.id === key);
      if (index < 0) break;
      const items = [...trip.items];
      const same = items.map((item,i) => item.day === items[index].day ? i : -1).filter(i => i >= 0);
      const dest = same[same.indexOf(index) + (name === 'up' ? -1 : 1)];
      if (dest !== undefined) {
        [items[index],items[dest]] = [items[dest],items[index]];
        await save(trip,{items});
        await ctx.refresh();
      }
      break;
    }
    case 'remove': {
      const table = {activity:'items',expense:'expenses',reservation:'reservations'}[key];
      if (table && confirm(t('Delete this record?','刪除這筆資料？'))) {
        const ref = key === 'activity' ? 'itemId' : 'reservationId';
        await save(trip,{expenses:trip.expenses.map(line => line[ref] === extra ? {...line,[ref]:''} : line),[table]:trip[table].filter(row => row.id !== extra)});
        await ctx.refresh();
      }
      break;
    }
  }
  return true;
}
