/**
 * Keep GTM WATI + Crisp floats only on allowlisted landings.
 * WATI DOM: #whatsapp-chat-widget, .wa-widget-send-button, .wa-chat-bubble, .wa-chat-box
 * Crisp: client.crisp.chat + #crisp-chatbox
 */
(function () {
  var ALLOWED_PREFIXES = ['/study-french-learning'];

  function normalizePath(pathname) {
    var p = String(pathname || '/').split('?')[0].split('#')[0];
    if (p.length > 1 && p.charAt(p.length - 1) === '/') {
      p = p.slice(0, -1);
    }
    return p || '/';
  }

  function isAllowed(pathname) {
    var path = normalizePath(pathname);
    for (var i = 0; i < ALLOWED_PREFIXES.length; i++) {
      var prefix = ALLOWED_PREFIXES[i];
      if (path === prefix || path.indexOf(prefix + '/') === 0) {
        return true;
      }
    }
    return false;
  }

  if (isAllowed(window.location.pathname)) {
    var attrScript = document.createElement('script');
    attrScript.src = '/shared/chat-lead-attribution.js';
    attrScript.async = false;
    (document.head || document.documentElement).appendChild(attrScript);
    return;
  }

  function noopWati() {}
  try {
    Object.defineProperty(window, 'CreateWhatsappChatWidget', {
      configurable: true,
      enumerable: false,
      get: function () {
        return noopWati;
      },
      set: function () {},
    });
  } catch (_) {
    window.CreateWhatsappChatWidget = noopWati;
  }

  var dummyCrispQueue = [];
  dummyCrispQueue.push = function () {
    return 0;
  };
  try {
    Object.defineProperty(window, '$crisp', {
      configurable: true,
      enumerable: false,
      get: function () {
        return dummyCrispQueue;
      },
      set: function () {},
    });
    Object.defineProperty(window, 'CRISP_WEBSITE_ID', {
      configurable: true,
      enumerable: false,
      get: function () {
        return undefined;
      },
      set: function () {},
    });
    Object.defineProperty(window, 'CRISP_READY_TRIGGER', {
      configurable: true,
      enumerable: false,
      get: function () {
        return noopWati;
      },
      set: function () {},
    });
  } catch (_) {
    window.$crisp = dummyCrispQueue;
    window.CRISP_READY_TRIGGER = noopWati;
  }

  function isBlockedChatUrl(url) {
    return /watiWidget|wati\.io|clare\.ai|client\.crisp\.chat|crisp\.chat\/l\.js/i.test(String(url || ''));
  }

  var HIDE =
    'display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;width:0!important;height:0!important;';

  var style = document.createElement('style');
  style.id = 'kanan-floating-chat-gate';
  style.textContent = [
    'html body #whatsapp-chat-widget, html body #whatsapp-chat-widget *,',
    'html body .wa-widget-send-button, html body .wa-chat-bubble, html body .wa-chat-bubble-text,',
    'html body .wa-chat-bubble-close-button, html body .wa-chat-box, html body .wa-chat-box-visible,',
    'html body [class^="wa-"], html body [class*=" wa-"],',
    'html body #crisp-chatbox, html body .crisp-client, html body [id^="crisp-"],',
    'html body iframe[src*="crisp.chat"], html body iframe[src*="clare.ai"], html body iframe[src*="wati"] {',
    '  ' + HIDE,
    '}',
  ].join('\n');

  function mountStyle() {
    if (document.getElementById('kanan-floating-chat-gate')) return;
    (document.head || document.documentElement).appendChild(style);
  }

  function hideEl(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.id === 'kanan-floating-chat-gate') return;
    try {
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
      el.style.setProperty('opacity', '0', 'important');
      el.style.setProperty('pointer-events', 'none', 'important');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-kanan-chat-hidden', '1');
    } catch (_) {}
  }

  function isChatNode(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.id === 'kanan-floating-chat-gate') return false;
    var id = String(node.id || '');
    var cls = String(node.className || '');
    var src = String((node.getAttribute && node.getAttribute('src')) || node.src || '');
    if (id === 'whatsapp-chat-widget' || id.indexOf('crisp') !== -1) return true;
    if (/(^|\s)wa-/.test(cls) || /crisp/i.test(cls)) return true;
    if (isBlockedChatUrl(src)) return true;
    return false;
  }

  function blockNode(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'SCRIPT') {
      try {
        node.type = 'javascript/blocked';
        node.removeAttribute('src');
      } catch (_) {}
    }
    try {
      node.remove();
    } catch (_) {
      hideEl(node);
    }
  }

  function installDomInsertBlocker() {
    if (!window.Node || !Node.prototype) return;
    var origAppend = Node.prototype.appendChild;
    var origInsertBefore = Node.prototype.insertBefore;

    function shouldBlockInsert(node) {
      if (!node || node.nodeType !== 1) return false;
      if (isChatNode(node)) {
        blockNode(node);
        return true;
      }
      return false;
    }

    if (typeof origAppend === 'function') {
      Node.prototype.appendChild = function (child) {
        if (shouldBlockInsert(child)) return child;
        return origAppend.call(this, child);
      };
    }
    if (typeof origInsertBefore === 'function') {
      Node.prototype.insertBefore = function (newNode, refNode) {
        if (shouldBlockInsert(newNode)) return newNode;
        return origInsertBefore.call(this, newNode, refNode);
      };
    }
  }

  installDomInsertBlocker();

  function scrubNode(node) {
    if (!node || node.nodeType !== 1) return;
    if (isChatNode(node)) {
      blockNode(node);
    }
    if (!node.querySelectorAll) return;
    var nested = node.querySelectorAll(
      '#whatsapp-chat-widget, .wa-widget-send-button, .wa-chat-bubble, .wa-chat-box, [class^="wa-"], [class*=" wa-"], #crisp-chatbox, .crisp-client, [id^="crisp-"], iframe[src*="crisp.chat"], iframe[src*="clare.ai"], iframe[src*="wati"], script[src*="watiWidget"], script[src*="wati.io"], script[src*="clare.ai"], script[src*="crisp.chat"]'
    );
    for (var i = 0; i < nested.length; i++) {
      blockNode(nested[i]);
    }
  }

  function scrubDocument() {
    scrubNode(document.body || document.documentElement);
  }

  var scheduled = false;
  function scheduleScrub() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () {
      scheduled = false;
      scrubDocument();
      try {
        window.$crisp.push(['do', 'chat:hide']);
      } catch (_) {}
    }, 0);
  }

  function startObserver() {
    if (!window.MutationObserver || !document.documentElement) return;
    var obs = new MutationObserver(function (mutations) {
      var found = false;
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'attributes' && m.target && isChatNode(m.target)) {
          scrubNode(m.target);
          found = true;
          continue;
        }
        var added = m.addedNodes;
        for (var j = 0; j < added.length; j++) {
          var node = added[j];
          if (node.nodeType !== 1) continue;
          if (node.id === 'kanan-floating-chat-gate') continue;
          if (isChatNode(node) || (node.querySelector && node.querySelector('#whatsapp-chat-widget, .wa-widget-send-button, .wa-chat-bubble, #crisp-chatbox, .crisp-client, [id^="crisp-"]'))) {
            scrubNode(node);
            found = true;
          }
        }
      }
      if (found) scheduleScrub();
    });
    obs.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });
  }

  mountStyle();
  if (document.body) {
    scrubDocument();
    startObserver();
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      mountStyle();
      scrubDocument();
      startObserver();
    });
  }

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    scrubDocument();
    try {
      window.$crisp.push(['do', 'chat:hide']);
    } catch (_) {}
    if (tries >= 40) clearInterval(timer);
  }, 500);
})();
