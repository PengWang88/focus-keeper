const PROTOCOLS_TO_SKIP = ['chrome://', 'chrome-extension://', 'about:', 'edge://', 'brave://'];
const ALARM_NAME = 'scan';
const INTERVAL_MINUTES = 0.5;

function shouldSkip(url) {
  if (!url) return true;
  return PROTOCOLS_TO_SKIP.some(p => url.startsWith(p));
}

function scanAllTabs() {
  chrome.storage.local.get(['config'], (result) => {
    const config = { enabled: true, keywords: [], ...result.config };
    if (!config.enabled || config.keywords.length === 0) return;

    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        if (shouldSkip(tab.url)) continue;
        for (const kw of config.keywords) {
          if (tab.url.includes(kw)) {
            try { chrome.tabs.remove(tab.id); } catch {}
            break;
          }
        }
      }
    });
  });
}

chrome.alarms.create(ALARM_NAME, { periodInMinutes: INTERVAL_MINUTES });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) scanAllTabs();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.config) {
    scanAllTabs();
  }
});
