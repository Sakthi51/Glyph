// Glyph — Popup (Chrome) v1.1.0
// Identical logic to Firefox version; uses chrome.* API instead of browser.*

document.addEventListener('DOMContentLoaded', async () => {
  const siteToggle = document.getElementById('site-toggle');
  const globalToggle = document.getElementById('global-toggle');
  const siteName = document.getElementById('site-name');
  const siteFavicon = document.getElementById('site-favicon');
  const statusPill = document.getElementById('status-pill');
  const statusText = document.getElementById('status-text');
  const optionsLink = document.getElementById('options-link');
  const themeBtn = document.getElementById('theme-btn');

  const themes = ['system', 'light', 'dark'];
  const themeIcons = {
    light: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    system: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    dark: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
  };
  let currentTheme = (await chrome.storage.local.get({ theme: 'system' })).theme;
  applyTheme(currentTheme);

  function applyTheme(theme) {
    if (theme === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
    themeBtn.innerHTML = themeIcons[theme];
    themeBtn.title = `Theme: ${theme}`;
  }

  themeBtn.addEventListener('click', async () => {
    const idx = (themes.indexOf(currentTheme) + 1) % themes.length;
    currentTheme = themes[idx];
    applyTheme(currentTheme);
    await chrome.storage.local.set({ theme: currentTheme });
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let rawHostname = '';
  let hostname = '';
  try {
    rawHostname = new URL(tab.url).hostname;
    hostname = rawHostname.replace(/^www\./, '');
  } catch (e) {
    siteName.textContent = 'Unavailable';
    siteToggle.disabled = true;
    return;
  }

  siteName.textContent = rawHostname;

  if (tab.favIconUrl) {
    const img = document.createElement('img');
    img.src = tab.favIconUrl;
    img.width = 16;
    img.height = 16;
    img.style.borderRadius = '3px';
    img.onerror = () => { img.style.display = 'none'; };
    siteFavicon.innerHTML = '';
    siteFavicon.appendChild(img);
  }

  const data = await chrome.storage.local.get({ enabledSites: {}, globalEnabled: false });
  siteToggle.checked = !!(data.enabledSites[hostname] || data.enabledSites[rawHostname]);
  globalToggle.checked = data.globalEnabled;
  updateStatus();

  function updateStatus() {
    const active = siteToggle.checked || globalToggle.checked;
    statusPill.className = 'status-pill ' + (active ? 'active' : 'inactive');
    statusText.textContent = active ? 'Active on this page' : 'Inactive';
  }

  // Skip long signed URLs (CloudFront/S3 signed URLs are typically 500+ chars)
  function safeFavicon(url, host) {
    if (!url || url.length > 400) return `https://www.google.com/s2/favicons?domain=${host}&sz=32`;
    return url;
  }

  siteToggle.addEventListener('change', async () => {
    const enabled = siteToggle.checked;
    const sites = (await chrome.storage.local.get({ enabledSites: {} })).enabledSites;
    // Clean up any old www. variant to avoid duplicate keys
    delete sites[rawHostname];
    if (enabled) {
      sites[hostname] = { enabled: true, favicon: safeFavicon(tab.favIconUrl, hostname) };
    } else {
      delete sites[hostname];
    }
    await chrome.storage.local.set({ enabledSites: sites });
    updateStatus();
    chrome.tabs.reload(tab.id);
  });

  globalToggle.addEventListener('change', async () => {
    await chrome.storage.local.set({ globalEnabled: globalToggle.checked });
    updateStatus();
    chrome.tabs.reload(tab.id);
  });

  optionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});
