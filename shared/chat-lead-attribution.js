/**
 * Attach lead attribution fields for GTM-loaded WATI and Crisp widgets.
 * Loaded only on allowlisted paths (see floating-chat-gate.js).
 */
(function () {
  var CRISP_SESSION_DATA = [
    ['lead_channel', 'inorganic'],
    ['lead_source', 'google'],
    ['lead_sub_source', 'crisp_chat'],
  ];

  var WATI_LEAD_FIELDS = {
    lead_channel: 'inorganic',
    lead_source: 'google',
    lead_sub_source: 'wati',
  };

  var prevCrispReady = window.CRISP_READY_TRIGGER;
  window.CRISP_READY_TRIGGER = function () {
    try {
      if (window.$crisp && typeof window.$crisp.push === 'function') {
        window.$crisp.push(['set', 'session:data', [CRISP_SESSION_DATA]]);
      }
    } catch (_) {
      /* Crisp not ready */
    }
    if (typeof prevCrispReady === 'function') {
      prevCrispReady();
    }
  };

  function mergeWatiFields(options) {
    var opts = options || {};
    var targetKey = opts.customAttributes !== undefined ? 'customAttributes' : 'customParams';
    var attrs = opts[targetKey];
    if (!attrs || typeof attrs !== 'object' || Array.isArray(attrs)) {
      attrs = {};
    }
    var merged = {};
    var k;
    for (k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        merged[k] = attrs[k];
      }
    }
    for (k in WATI_LEAD_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(WATI_LEAD_FIELDS, k)) {
        merged[k] = WATI_LEAD_FIELDS[k];
      }
    }
    opts[targetKey] = merged;
    return opts;
  }

  function wrapWatiFactory(factory) {
    return function (options) {
      return factory(mergeWatiFields(options));
    };
  }

  var storedFactory;
  try {
    Object.defineProperty(window, 'CreateWhatsappChatWidget', {
      configurable: true,
      enumerable: true,
      get: function () {
        return storedFactory;
      },
      set: function (fn) {
        if (typeof fn === 'function') {
          storedFactory = wrapWatiFactory(fn);
        } else {
          storedFactory = fn;
        }
      },
    });
  } catch (_) {
    var original = window.CreateWhatsappChatWidget;
    window.CreateWhatsappChatWidget = typeof original === 'function' ? wrapWatiFactory(original) : original;
  }
})();