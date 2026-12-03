// Background script — Glyph Chrome v1.1.0
// Identical logic to Firefox version; uses chrome.* API instead of browser.*

const DEFAULT_SITES = {
  "access.a2z.com": {"enabled": true, "favicon": "https://access.a2z.com/assets/logo-DqT6JJE5.svg"},
  "ai-registry.amazon.dev": {"enabled": true, "favicon": "https://ai-registry.amazon.dev/mcp-registry/favicon.svg"},
  "apollo.amazon.com": {"enabled": true, "favicon": "https://apollo.amazon.com/favicon.ico"},
  "app.weblab.amazon.dev": {"enabled": true, "favicon": "https://app.weblab.amazon.dev/dashboard/favicon-files/favicon-32.png"},
  "atoz.amazon.work": {"enabled": true, "favicon": "https://atoz.amazon.work/neverland-assets/c072b9453b6cc2e8ad56.png"},
  "bindles.amazon.com": {"enabled": true, "favicon": "https://bindles.amazon.com/assets/favicons/favicon-32x32-d8a29e75b26ef2259af9c7a0e8cb1bcff8c20e0f6141e3465cb5c181ef4ab299.png"},
  "build.amazon.com": {"enabled": true, "favicon": "https://build.amazon.com/images/favicon.png"},
  "builderhub.corp.amazon.com": {"enabled": true, "favicon": "https://builderhub.corp.amazon.com/img/favicon.ico"},
  "buyability-analyzer-prod.corp.amazon.com": {"enabled": true, "favicon": ""},
  "capacity-plan.harmony.a2z.com": {"enabled": true, "favicon": ""},
  "code.amazon.com": {"enabled": true, "favicon": ""},
  "console.harmony.a2z.com": {"enabled": true, "favicon": "https://console.harmony.a2z.com/favicon.ico"},
  "coral.amazon.com": {"enabled": true, "favicon": "https://coral.amazon.com/assets/favicon-5230303c4eb3e12f51a59822defa249f94a07afc6963062d81dc41eb4c4c6cb1.ico"},
  "cr.amazon.dev": {"enabled": true, "favicon": ""},
  "datacentral.a2z.com": {"enabled": true, "favicon": ""},
  "drive.corp.amazon.com": {"enabled": true, "favicon": "https://drive.corp.amazon.com/favicon.ico"},
  "eu-north-1.console.aws.amazon.com": {"enabled": true, "favicon": ""},
  "iad.merlon.amazon.dev": {"enabled": true, "favicon": "https://iad.merlon.amazon.dev/favicon.ico"},
  "isengard.amazon.com": {"enabled": true, "favicon": "https://isengard.amazon.com/favicon.ico"},
  "issues.amazon.com": {"enabled": true, "favicon": "https://issues.amazon.com/images/sim-favicon-new.ico"},
  "isweb-gp.integ.amazon.com": {"enabled": true, "favicon": ""},
  "ivy-help-center.talent.a2z.com": {"enabled": true, "favicon": "https://ivy-help-center.talent.a2z.com/img/favicon.ico"},
  "keep.google.com": {"enabled": true, "favicon": "https://ssl.gstatic.com/keep/icon_2026_v2_192.png"},
  "loop.cloud.microsoft": {"enabled": true, "favicon": ""},
  "mcm.amazon.com": {"enabled": true, "favicon": ""},
  "mcm.amazon.dev": {"enabled": true, "favicon": "https://mcm.amazon.dev/static/images/mcm_fav_icon.png"},
  "meetings.amazon.com": {"enabled": true, "favicon": "https://meetings.amazon.com/favicon.svg"},
  "odin.amazon.com": {"enabled": true, "favicon": "https://odin.amazon.com/images/favicon.png"},
  "onering.sfs-qa.amazon.dev": {"enabled": true, "favicon": ""},
  "open.spotify.com": {"enabled": true, "favicon": "https://open.spotifycdn.com/cdn/images/favicon.0f31d2ea.ico"},
  "permissions.amazon.com": {"enabled": true, "favicon": "https://permissions.amazon.com/a/assets/favicon-942ec03796c0812f7f8028e87c5f62212f97c658b545cd5f30f6480cccbc38cb.ico"},
  "phonetool.amazon.com": {"enabled": true, "favicon": "https://images.hyperbadge.amazon.dev/icons/blue.png"},
  "pipelines.amazon.dev": {"enabled": true, "favicon": "https://pipelines.amazon.dev/favicon.ico"},
  "pippin.amazon.dev": {"enabled": true, "favicon": "https://pippin.amazon.dev/favicon.ico"},
  "policyengine.amazon.com": {"enabled": true, "favicon": "https://policyengine.amazon.com/penguin.ico"},
  "portal.mediassist.in": {"enabled": true, "favicon": "https://portal.mediassist.in/favicon.ico"},
  "quip-amazon.com": {"enabled": true, "favicon": "https://quip-cdn.com/LAf64rubV-Hr3Ux_DVJKkw"},
  "sage.amazon.dev": {"enabled": true, "favicon": "https://sage.amazon.dev/favicon.ico"},
  "sellercentral-us-beta.integ.amazon.com": {"enabled": true, "favicon": ""},
  "servicelens.jumpstart.amazon.dev": {"enabled": true, "favicon": "https://servicelens.jumpstart.amazon.dev/images/servicelens.svg"},
  "smartpay.buzzily.com": {"enabled": true, "favicon": "https://smartpay.buzzily.com/favicon.ico"},
  "t.corp.amazon.com": {"enabled": true, "favicon": ""},
  "taskei.amazon.dev": {"enabled": true, "favicon": "https://taskei.amazon.dev/favicon.svg"},
  "ui.rfe.amazon.dev": {"enabled": true, "favicon": "https://ui.rfe.amazon.dev/favicon.ico"},
  "us-east-1.console.aws.amazon.com": {"enabled": true, "favicon": ""},
  "w.amazon.com": {"enabled": true, "favicon": "https://w.amazon.com/skins/amazon/images/favicon.ico"},
  "web.whatsapp.com": {"enabled": true, "favicon": "https://web.whatsapp.com/favicon/2x/f02/v4/"},
  "wiki.amazon.com": {"enabled": true, "favicon": "https://wiki.amazon.com/skins/amazon/images/favicon.ico"},
  "bikewale.com": {"enabled": true, "favicon": "https://www.bikewale.com/favicon.ico"}
};

// On install/update: merge defaults into storage, skipping sites the user explicitly removed.
chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get({ enabledSites: {}, removedSites: {} });
  const toAdd = {};
  for (const [site, value] of Object.entries(DEFAULT_SITES)) {
    if (!data.removedSites[site]) toAdd[site] = value;
  }
  const merged = Object.assign({}, toAdd, data.enabledSites);
  await chrome.storage.local.set({ enabledSites: merged });
});

async function injectScript(tabId) {
  try {
    // chrome.tabs.executeScript is MV2 API — works in Chrome with the "*://*/*" permission
    await chrome.tabs.executeScript(tabId, { file: 'content.js', allFrames: true });
  } catch (e) {
    // Tab not injectable (chrome://, about:, extension pages, etc.)
  }
}

// Re-inject on navigation so newly-loaded pages with enabled sites get the font override.
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;
  try {
    const hostname = new URL(tab.url).hostname.replace(/^www\./, '');
    const data = await chrome.storage.local.get({ enabledSites: {}, globalEnabled: false });
    if (data.globalEnabled || data.enabledSites[hostname]) injectScript(tabId);
  } catch (e) {}
});
