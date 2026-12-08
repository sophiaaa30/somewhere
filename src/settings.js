import { demo, one, today, makeBackup, inspectBackup, restore } from './data.js';
import { action, currencyField, dateText, field, form, h, heading, t } from './ui.js';

export function settings(ctx) {
  const size = ctx.data.photos.reduce((sum,photo) => sum + photo.blob.size,0);
  return heading(t('Settings','設定')) + `<div class="stack settings-stack">
    <details class="panel settings-guide"><summary>${t('Getting started','使用指南')}</summary>
      <p>${t('Plan a trip, save places and revisit your memories. Your records stay in this browser. Export a ZIP from Settings to keep a backup.','規劃旅行、收藏景點，並回顧你的旅程。資料保存在這個瀏覽器，可從設定匯出 ZIP 備份。')}</p>
    </details>
    ${form('settings',field('language',t('Language','語言'),ctx.prefs.language,{options:[['en','English'],['zh-TW','繁體中文']]}) +
      currencyField('currency',t('Default currency','預設幣別'),ctx.prefs.currency) +
      field('quality',t('Photo quality for new imports','新匯入照片的畫質'),ctx.prefs.quality,{options:[
        ['saver',t('Saver · 1280 px','節省空間 · 1280 px')],['standard',t('Standard · 1920 px','標準 · 1920 px')],['high',t('High · 2560 px','高畫質 · 2560 px')]]}))}
    <section class="panel stack" id="storage-backup"><h2>${t('Storage and backup','儲存與備份')}</h2><p>${ctx.data.photos.length} ${t('photos','張照片')} · ${(size / 1000000).toFixed(1)} MB</p>
    <p>${t('Records are stored in this browser. To move them to another device, export a backup and restore it there.', '紀錄儲存在此瀏覽器。若要換裝置，請匯出備份後在另一台裝置還原。')}</p>
    <p class="muted">${t('Last export','上次匯出')} · ${ctx.prefs.lastBackupAt ? dateText(ctx.prefs.lastBackupAt) : t('None yet','尚未匯出')}</p>
    <div class="actions">${action('export',t('Export ZIP','匯出 ZIP'),'primary')}${action('storage',t('Check browser storage','查看瀏覽器儲存'))}</div>
    <div data-storage-result class="muted" role="status"></div>
    ${form('restore',field('file',t('Backup file','備份檔案'),'',{type:'file',required:true,wide:true,attrs:'accept=".zip,application/zip"'}),'',t('Review restore','檢查備份並還原'))}</section>
    <section class="panel stack"><h2>${t('Offline and installation','離線與安裝')}</h2><p>${t('After the app has cached successfully, you can reopen it and use your local records offline. For iOS, use Safari’s Share menu and choose Add to Home Screen.', '應用程式成功快取後，即可離線重新開啟並使用本機紀錄。iOS 可從 Safari 分享選單選擇「加入主畫面」。')}</p>
    <div>${action('install',t('Install Somewhere','安裝 Somewhere'))}</div></section>
    <section class="panel stack"><h2>${t('Portfolio demo','作品集示範')}</h2><p>${t('The demo uses a separate database.','示範使用獨立的資料庫。')}</p><div>
    <a class="button" href="${demo ? './#/settings' : '?demo=1#/'}">${demo ? t('Return to personal data','返回個人模式') : t('Open demo','開啟示範')}</a></div></section>
  </div>`;
}
let installPrompt;
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; });
export async function settingsSubmit(ctx, name, values) {
  if (name === 'settings') {
    await one('settings',{...ctx.prefs,language:values.get('language'),currency:values.get('currency').toUpperCase(),quality:values.get('quality')});
    await ctx.refresh();
    ctx.toast(t('Settings saved.','已儲存設定。'));
    return;
  }
  let data;
  try { data = await inspectBackup(values.get('file')); }
  catch (error) { throw Error(t('This ZIP is invalid, too large or from an unsupported version. Current records were kept.','ZIP 無效、過大或版本不受支援。現有紀錄已保留。'),{cause:error}); }
  const summary = t(
    `Replace local records with ${data.trips.length} trips, ${data.places.length} places, ${data.journals.length} journal entries and ${data.photos.length} photos?`,
    `以備份中的 ${data.trips.length} 趟旅行、${data.places.length} 個景點、${data.journals.length} 篇日記和 ${data.photos.length} 張照片取代本機紀錄？`);
  if (confirm(summary)) {
    await restore(data);
    await ctx.refresh();
    ctx.toast(t('Backup restored.','備份已還原。'));
  }
}
export async function settingsAction(ctx, value) {
  if (value === 'export') {
    const blob = await makeBackup();
    const url = URL.createObjectURL(blob);
    const anchor = Object.assign(document.createElement('a'), {href:url,download:'somewhere-' + today() + '.zip'});
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
    await one('settings',{...ctx.prefs,lastBackupAt:today()});
    await ctx.refresh();
    ctx.toast(t('Backup download started.','備份已開始下載。'));
  } else if (value === 'install') {
    if (installPrompt) { await installPrompt.prompt(); installPrompt = null; }
    else ctx.toast(t('Use your browser’s install or Add to Home Screen option where available.','可使用瀏覽器的安裝或加入主畫面選項。'));
  } else if (value === 'storage') {
    const estimate = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persist?.().catch(() => false);
    document.querySelector('[data-storage-result]').textContent = estimate ?
      t(`Origin usage ${(estimate.usage/1e6).toFixed(1)} MB of ${(estimate.quota/1e6).toFixed(0)} MB estimated. ${persisted ? 'Persistent storage enabled.' : 'Persistent storage unavailable.'}`,
      `該來源約使用 ${(estimate.usage/1e6).toFixed(1)} MB，估計上限為 ${(estimate.quota/1e6).toFixed(0)} MB。${persisted ? '已啟用持久儲存。' : '目前無法啟用持久儲存。'}`) :
      t('Browser storage estimates unavailable.','瀏覽器未提供儲存空間估計。');
  } else return false;
  return true;
}
