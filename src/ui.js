const svgs = import.meta.glob('/node_modules/lucide-static/icons/{house,map,map-pin,images,book-open,settings,plus,calendar-days,building-2,camera,arrow-right,mountain,chevron-down,compass,arrow-left}.svg', { eager: true, query: '?raw', import: 'default' });
export const icon = name => (svgs['/node_modules/lucide-static/icons/' + name + '.svg'] || '').replace('<svg', '<svg aria-hidden="true" class="icon"');
export const asset = name => import.meta.env.BASE_URL + name;
export let lang = 'en';
export const setLanguage = value => { lang = value === 'zh-TW' ? value : 'en'; document.documentElement.lang = lang; };
export const t = (en, zh) => lang === 'en' ? en : zh;
export function h(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
export const heading = (title, right = '', description = '') => `<div class="heading"><div><h1>${h(title)}</h1>${description ? '<p class="muted">' + h(description) + '</p>' : ''}</div>${right}</div>`;
export const link = (path, text, classes = '') => `<a class="button ${classes}" href="#${path}">${text}</a>`;
export const action = (name, text, classes = '') => `<button type="button" data-action="${h(name)}" class="${classes}">${text}</button>`;
export const empty = text => `<div class="empty"><p>${h(text)}</p></div>`;
export const field = (name, label, value = '', config = {}) => {
  const { type = 'text', required = false, wide = false, options, help, attrs = '' } = config;
  const attributes = `name="${name}" ${required ? 'required' : ''} ${attrs}`;
  const control = options ? `<select ${attributes}>${options.map(([key, title]) => `<option value="${h(key)}" ${String(key) === String(value) ? 'selected' : ''}>${h(title)}</option>`).join('')}</select>`
    : type === 'textarea' ? `<textarea ${attributes}>${h(value)}</textarea>`
    : `<input type="${type}" ${attributes} ${type === 'file' ? '' : 'value="' + h(value) + '"'}>`;
  return `<label class="field ${wide ? 'wide' : ''}"><span>${h(label)}</span>${control}${help ? '<small>' + h(help) + '</small>' : ''}</label>`;
};
export const form = (name, fields, cancel = '', text = t('Save', '儲存')) => `<form class="form stack" data-form="${name}"><div class="fields">${fields}</div><div class="actions"><button class="primary">${h(text)}</button>${cancel ? link(cancel, t('Cancel', '取消')) : ''}</div><p class="form-error danger" role="alert"></p></form>`;
export const dateText = value => value ? new Intl.DateTimeFormat(lang, { year:'numeric', month:'short', day:'numeric', timeZone:'UTC' }).format(new Date(value + 'T12:00:00Z')) : t('Dates undecided', '日期未定');
export function dateRange(trip) {
  if (trip.startDate && trip.endDate && trip.startDate !== trip.endDate) return dateText(trip.startDate) + ' – ' + dateText(trip.endDate);
  return dateText(trip.startDate);
}
export const types = () => [['half', t('Half-day trip','半日遊')], ['day', t('Day trip','一日遊')], ['multi', t('Multi-day trip','多日旅行')]];
export const typeLabel = type => types().find(([key]) => key === type)?.[1] || type;
export const categories = () => [['sight',t('Sightseeing','景點')],['food',t('Food','餐飲')],['transport',t('Transport','交通')],['lodging',t('Lodging','住宿')],['shopping',t('Shopping','購物')],['activity',t('Activity','活動')],['other',t('Other','其他')]];
export const tripStatus = state => ({ upcoming:t('Upcoming','即將出發'), traveling:t('Traveling','旅途中'), draft:t('Draft','草稿'), elapsed:t('Dates passed','日期已過'), completed:t('Completed','已完成'), cancelled:t('Cancelled','已取消') }[state]);
export const placeStatuses = () => [['want', t('Want to go','想去')], ['visited',t('Visited','已造訪')], ['again',t('Visit again','想再訪')]];
export const locationText = record => [record.city, record.country].filter(Boolean).join(', ');
export const safeUrl = value => {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
};
export const external = (value, label) => safeUrl(value) ? `<a class="button" href="${h(safeUrl(value))}" target="_blank" rel="noopener noreferrer">${h(label)} ↗</a>` : '';
export const mapLink = (address, custom) => external(safeUrl(custom) || (address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : ''), 'Google Maps');
export function minorDigits(currency) {
  return new Intl.NumberFormat('en', { style:'currency', currency }).resolvedOptions().maximumFractionDigits;
}
export const amount = (number, currency) => new Intl.NumberFormat(lang, { style:'currency', currency, currencyDisplay:'code' }).format((number || 0) / 10 ** minorDigits(currency));
export function parseMoney(value, currency) {
  if (!value) return null;
  const digits = minorDigits(currency);
  if (!/^\d+(\.\d+)?$/.test(value) || (value.split('.')[1]?.length || 0) > digits) {
    throw Error(t('Enter an amount with valid currency precision.', '請輸入符合幣別精度的金額。'));
  }
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole + fraction.padEnd(digits, '0'));
  if (!Number.isSafeInteger(cents)) throw Error(t('Amount is too large.', '金額過大。'));
  return cents;
}
export const moneyInput = (name, label, value, currency) => field(name, label, value == null ? '' : value / 10 ** minorDigits(currency), { attrs:'inputmode="decimal"' });
export const currencyField = (name, label, value) => field(name, label, value, { required:true, attrs:'maxlength="3" pattern="[A-Za-z]{3}"' });
