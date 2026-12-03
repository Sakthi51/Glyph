// Glyph — Content Script (Chrome) v1.1.0
// Replaces non-monospace/non-icon fonts with the macOS system font.
// Handles light DOM, open Shadow DOM, and prevents synthetic bold.
// Identical logic to Firefox version; uses chrome.* API instead of browser.*

(function() {
  'use strict';

  if (document.documentElement.hasAttribute('data-sysfont-applied')) return;

  const rawHostname = location.hostname;
  const hostname = rawHostname.replace(/^www\./, '');

  // chrome.storage.local.get supports Promises in Chrome 88+
  chrome.storage.local.get({ enabledSites: {}, globalEnabled: false }).then((data) => {
    if (!data.globalEnabled && !data.enabledSites[hostname] && !data.enabledSites[rawHostname]) return;
    const siteData = data.enabledSites[hostname] || data.enabledSites[rawHostname];
    if (siteData && typeof siteData === 'object' && !siteData.enabled) return;
    document.documentElement.setAttribute('data-sysfont-applied', '');
    run();
  });

  function run() {

  const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", sans-serif';

  const MONO_RE = /monospace|monaco|menlo|consolas|courier|sf mono|sfmono|fira code|fira mono|jetbrains|source code|inconsolata|dejavu sans mono|liberation mono|ubuntu mono|droid sans mono|andale mono|lucida console|amazon ember mono/i;

  const ICON_FONT_RE = /fontawesome|fa\d|material.*(icon|symbol)|glyphicon|icomoon|feather|ionicon|weathericons|typicons|lineicons|katalflo|amazonalexaicons|amazon.*icons|boxicons|octicons|remixicon|phosphor|heroicons|tabler.*icon|bootstrap.?icon/i;

  // Prevents the browser from synthesizing bold on monospace fonts.
  // Declaring font-weight:100 900 tells the font engine the regular file covers all weights.
  const MONO_FACES = [
    'Monaco', 'Menlo', 'Consolas', 'Courier', '"Courier New"',
    '"Courier Prime"', '"Ubuntu Mono"', '"SF Mono"', 'SFMono-Regular',
    '"Fira Code"', '"Fira Mono"', '"JetBrains Mono"', '"Source Code Pro"',
    'Inconsolata', '"Liberation Mono"', '"DejaVu Sans Mono"',
    '"Andale Mono"', '"Lucida Console"', '"Amazon Ember Mono"',
    '"Droid Sans Mono"'
  ];

  const MONO_FACE_CSS = MONO_FACES.map(face =>
    `@font-face{font-family:${face};src:local(${face});font-weight:100 900;font-style:normal;}` +
    `@font-face{font-family:${face};src:local(${face});font-weight:100 900;font-style:italic;}`
  ).join('');

  function injectMonoFaces(target) {
    const marker = '_glyphFacesInjected';
    if (target[marker]) return;
    target[marker] = true;
    const style = document.createElement('style');
    if (target === document) style.id = 'glyph-mono-face';
    style.textContent = MONO_FACE_CSS;
    if (target === document) {
      (document.head || document.documentElement).appendChild(style);
    } else {
      target.prepend(style);
    }
  }

  injectMonoFaces(document);

  // WeakSet tracks shadow roots we've already attached to — prevents double processing.
  const observedRoots = new WeakSet();

  // ACE editor class prefix — covers the container and all internal layers/lines.
  // We skip these entirely because ACE initializes asynchronously and sets its own
  // monospace font after Glyph has already scanned the div.
  const ACE_RE = /\bace_/;

  function shouldSkip(el) {
    if (el.nodeType !== 1) return true;
    const tag = el.tagName.toLowerCase();
    if (tag === 'svg' || tag === 'path' || tag === 'circle' || tag === 'line' ||
        tag === 'polyline' || tag === 'polygon' || tag === 'rect' || tag === 'g' ||
        tag === 'defs' || tag === 'use' || tag === 'symbol' || tag === 'clippath' ||
        tag === 'mask' || tag === 'image' || tag === 'text' || tag === 'tspan') return true;
    if (el.closest('svg')) return true;
    if (el.hasAttribute('data-sysfont')) return true;
    // Skip ACE editor containers and all their internals
    if (el.className && typeof el.className === 'string' && ACE_RE.test(el.className)) return true;
    if (el.closest && el.closest('[class*="ace_"]')) return true;
    return false;
  }

  // When ACE takes over a div Glyph already processed (adds ace_editor class),
  // remove the override so ACE's own monospace font can render correctly.
  function aceClassHandler(mutations) {
    for (const mutation of mutations) {
      if (mutation.type !== 'attributes') continue;
      const el = mutation.target;
      if (el.classList && el.classList.contains('ace_editor') && el.hasAttribute('data-sysfont')) {
        el.style.removeProperty('font-family');
        el.removeAttribute('data-sysfont');
        // Also clear children that inherited the override
        el.querySelectorAll('[data-sysfont]').forEach(child => {
          child.style.removeProperty('font-family');
          child.removeAttribute('data-sysfont');
        });
      }
    }
  }

  function overrideElement(el) {
    if (shouldSkip(el)) return;

    // Descend into open shadow roots before checking this element's font.
    // This is the fix for YouTube/Twitter/Google products — their text lives
    // inside shadow DOM that querySelectorAll never reaches.
    if (el.shadowRoot) attachShadow(el.shadowRoot);

    const cs = getComputedStyle(el);
    const fontFamily = cs.fontFamily;

    if (MONO_RE.test(fontFamily)) return;
    if (ICON_FONT_RE.test(fontFamily)) return;

    el.style.setProperty('font-family', SYSTEM_FONT, 'important');
    el.setAttribute('data-sysfont', '');
  }

  // Attach to an open shadow root: inject mono faces, process its content,
  // and watch it for future mutations — just like we do for the main document.
  function attachShadow(shadowRoot) {
    if (observedRoots.has(shadowRoot)) return;
    observedRoots.add(shadowRoot);

    injectMonoFaces(shadowRoot);

    const all = shadowRoot.querySelectorAll('*');
    for (let i = 0; i < all.length; i++) {
      overrideElement(all[i]);
    }

    const obs = new MutationObserver(mutationHandler);
    obs.observe(shadowRoot, { childList: true, subtree: true });
  }

  // Shared handler used by both the main document observer and all shadow root observers.
  let rafPending = false;
  const pending = [];

  function mutationHandler(mutations) {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) pending.push(node);
      }
    }
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      const nodes = pending.splice(0);
      for (const node of nodes) {
        overrideElement(node);
        const children = node.querySelectorAll('*');
        for (let i = 0; i < children.length; i++) {
          overrideElement(children[i]);
        }
      }
      rafPending = false;
    });
  }

  function overrideAll() {
    const all = document.querySelectorAll('*');
    for (let i = 0; i < all.length; i++) {
      overrideElement(all[i]);
    }
  }

  overrideAll();

  // One post-load re-scan catches anything rendered after document_idle.
  window.addEventListener('load', () => setTimeout(overrideAll, 300));

  // Main document observer — childList for new nodes.
  const mainObserver = new MutationObserver(mutationHandler);
  mainObserver.observe(document.documentElement, { childList: true, subtree: true });

  // Attribute observer — detects when a library (ACE, CodeMirror, etc.) takes over a div
  // that Glyph already processed, and reverts the font override for it.
  const attrObserver = new MutationObserver(aceClassHandler);
  attrObserver.observe(document.documentElement, {
    attributes: true, subtree: true, attributeFilter: ['class']
  });

  } // end run()
})();
