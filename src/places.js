import { id, one, change, importPhoto } from './data.js';
import { action, empty, external, field, form, h, heading, icon, link, locationText, mapLink, placeStatuses, t } from './ui.js';
import { dayOptions } from './trips.js';

export function places(ctx) {
  const records = [...ctx.data.places].sort((a,b) => b.createdAt-a.createdAt);
  const select = (key,label,options) => `<label class="field">${label}<select data-filter="${key}"><option value="">${t('All','全部')}</option>${options.map(([value,name]) => `<option value="${h(value)}">${h(name)}</option>`).join('')}</select></label>`;
  const choices = values => [...new Set(values.filter(Boolean))].sort().map(value => [value,value]);
  return heading(t('Places','景點'),link('/places/new',icon('plus') + t('Save a place','收藏景點'),'primary')) +
    (records.length ? `<div class="actions filter-bar">
    <label class="field">${t('Search by name or area','搜尋名稱或地區')}<input type="search" data-filter="search"></label>
    ${select('category',t('Category','類別'),choices(records.map(place => place.category)))}
    ${select('tags',t('Tag','標籤'),choices(records.flatMap(place => (place.tags || '').split(',').map(tag => tag.trim()))))}
    ${select('status',t('Status','狀態'),placeStatuses())}</div>
    <div class="grid">${records.map(place => `<article class="card" data-record data-search="${h([place.title,place.city,place.country,place.address].join(' '))}"
    data-category="${h(place.category)}" data-tags="${h(place.tags)}" data-status="${h(place.status)}"><a class="record-cover" href="#/places/${place.id}">
    ${ctx.cover(place)}<div class="card-body"><h2>${h(place.title)}</h2><p>${h(locationText(place))}</p>
    <div class="trip-meta">${place.category ? '<span class="pill">' + h(place.category) + '</span>' : ''}<span class="pill">${h(placeStatuses().find(([key]) => key === place.status)?.[1])}</span></div></div></a></article>`).join('')}</div>
    <div data-no-results hidden>${empty(t('No matching places.','找不到符合的景點。'))}</div>` : empty(t('Your saved places will appear here.','收藏的景點會在這裡出現。')));
}
export function placeForm(ctx, record = {}) {
  return heading(record.id ? t('Edit place','編輯景點') : t('Save a place','收藏景點')) + form('place',
    field('title',t('Name','名稱'),record.title,{required:true,wide:true}) +
    field('country',t('Country','國家'),record.country) + field('city',t('City','城市'),record.city) +
    field('address',t('Address','地址'),record.address) + field('sourceUrl',t('Source URL','來源連結'),record.sourceUrl,{type:'url'}) +
    field('category',t('Category','類別'),record.category) + field('tags',t('Tags (comma separated)','標籤（以逗號分隔）'),record.tags) +
    field('status',t('Status','狀態'),record.status || 'want',{options:placeStatuses()}) +
    field('file',t('Photo','照片'),'',{type:'file',attrs:'accept="image/*"'}) +
    field('notes',t('Notes','備註'),record.notes,{type:'textarea',wide:true}),record.id ? '/places/' + record.id : '/places');
}
export function placePage(ctx, place) {
  return ctx.cover(place,'detail-banner') + heading(place.title, link('/places/' + place.id + '/edit',t('Edit','編輯')),locationText(place)) +
    `<section class="panel stack"><div class="trip-meta">${[place.category,placeStatuses().find(([key]) => key === place.status)?.[1],place.tags].filter(Boolean).map(label => `<span class="pill">${h(label)}</span>`).join('')}</div>
    <p class="journal-body">${h([place.address,place.notes].filter(Boolean).join('\n'))}</p><div class="actions">
    ${action('addPlace',t('Add to trip','加入旅行'),'primary')}${mapLink(place.address)}${external(place.sourceUrl,t('Source','來源'))}${action('deletePlace',t('Delete','刪除'),'danger')}</div></section>`;
}
function modal(content) {
  const dialog = document.querySelector('#dialog');
  dialog.innerHTML = `<div class="row between"><h2>${t('Add from Places','加入景點')}</h2>${action('close',t('Close','關閉'))}</div>` + content;
  if (!dialog.open) dialog.showModal();
}
function placeToTrip(ctx, place, trip, day) {
  const item = {id:id(),title:place.title,day,placeId:place.id,category:'sight',address:place.address,sourceUrl:place.sourceUrl,notes:place.notes};
  return one('trips',{...trip,items:[...trip.items,item],updatedAt:Date.now()});
}
export async function placeSubmit(ctx, name, values) {
  const fields = Object.fromEntries(values);
  if (name === 'place') {
    if (!fields.title.trim()) throw Error(t('Enter a place name.','請輸入景點名稱。'));
    const previous = ctx.find('places',ctx.parts[1]);
    const photo = fields.file.size ? await importPhoto(fields.file,ctx.prefs.quality) : null;
    delete fields.file;
    const record = {id:id(),createdAt:Date.now(),...previous,...fields,title:fields.title.trim(),photoId:photo?.id || previous?.photoId,updatedAt:Date.now()};
    await change([...(photo ? [['photos',photo]] : []),['places',record]]);
    ctx.go('/places/' + record.id);
  } else if (name === 'pickPlace') {
    await placeToTrip(ctx,ctx.find('places',fields.place),ctx.find('trips',ctx.parts[1]),Number(fields.day));
    await ctx.refresh();
  } else {
    const place = ctx.find('places',ctx.parts[1]);
    const trip = ctx.find('trips',fields.trip);
    if (!trip || !place) throw Error(t('Trip or place not found.','找不到旅行或景點。'));
    if (!values.has('day')) {
      modal(form('addPlace',`<input type="hidden" name="trip" value="${h(trip.id)}">` +
        field('day',t('Day or inbox','日期或暫存區'),0,{options:dayOptions(trip)}), '', t('Add to trip','加入旅行')));
    } else {
      await placeToTrip(ctx,place,trip,Number(fields.day));
      ctx.go('/trips/' + trip.id);
    }
  }
}
export async function placeAction(ctx, value) {
  const [,key] = ctx.parts;
  if (value === 'pickPlace') {
    const trip = ctx.find('trips',key);
    const choices = ctx.data.places.map(place => [place.id,place.title]);
    modal(choices.length ? form('pickPlace',field('place',t('Place','景點'),choices[0][0],{options:choices}) +
      field('day',t('Day or inbox','日期或暫存區'),ctx.day,{options:dayOptions(trip)}),'',t('Add activity','加入行程')) :
      empty(t('Save a place first.','請先收藏景點。')) + link('/places/new',t('Save a place','收藏景點')));
  } else if (value === 'addPlace') {
    const choices = ctx.data.trips.map(trip => [trip.id,trip.title]);
    modal(choices.length ? form('addPlace',field('trip',t('Trip','旅行'),choices[0][0],{options:choices}),'',t('Choose day','選擇日期')) :
      empty(t('Create a trip first.','請先建立旅行。')) + link('/trips/new',t('Plan a trip','規劃旅行')));
  } else if (value === 'deletePlace') {
    if (confirm(t('Delete this saved place? Existing itinerary entries will be kept.','刪除此收藏景點？現有行程會保留。'))) {
      const related = ctx.data.trips.filter(trip => trip.items.some(item => item.placeId === key));
      await change([['places',key,true],...related.map(trip => ['trips',{...trip,items:trip.items.map(item => item.placeId === key ? {...item,placeId:''} : item)}])]);
      ctx.go('/places');
    }
  } else return false;
  return true;
}
