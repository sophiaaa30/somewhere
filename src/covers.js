import { asset, h, t } from './ui.js';

const covers = [
  ['mountain','Mountain & sea','山與海'],
  ['ocean','Open ocean','遠洋'],
  ['coast','Lighthouse coast','燈塔海岸'],
  ['sunset','Sunset hills','夕陽丘陵'],
  ['meadow','Meadow','草地'],
  ['forest','Forest','森林'],
  ['city','City skyline','城市天際線'],
  ['countryside','Countryside','鄉間'],
];

export function coverAsset(key) {
  return key !== 'mountain' && covers.some(([id]) => id === key)
    ? asset('covers/' + key + '.svg') : asset('landscape.svg');
}

export function coverPicker(selected = 'mountain') {
  const current = covers.some(([id]) => id === selected) ? selected : 'mountain';
  return `<fieldset class="cover-picker wide"><legend>${t('Illustration','插畫')}</legend>
    <div class="cover-options">${covers.map(([key,en,zh]) => `<label>
      <input type="radio" name="cover" value="${key}" ${current === key ? 'checked' : ''}>
      <span><img src="${coverAsset(key)}" alt=""><span>${h(t(en,zh))}</span></span>
    </label>`).join('')}</div></fieldset>`;
}
