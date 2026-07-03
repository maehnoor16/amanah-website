// public/js/link-guard.js — blocks tampered or injected anchor hrefs
(function () {
  'use strict';

  var BLOCKED_SCHEMES = /^(javascript|data|vbscript):/i;

  var SECTION_IDS = [
    'main',
    'hero',
    'about',
    'standards',
    'services',
    'retail',
    'deliverables',
    'faq',
    'contact',
    'careers',
  ];

  var LINKEDIN = 'https://www.linkedin.com/company/amanah-integrated-engineering/';
  var MAILTO_PREFIX = 'mailto:info@amanaheng.com';
  var WHATSAPP = 'https://wa.me/971501433509';

  function isAllowedFragment(href) {
    if (!href.startsWith('#')) return false;
    var id = href.slice(1);
    if (!id || !/^[a-z][\w-]*$/i.test(id)) return false;
    if (SECTION_IDS.indexOf(id) === -1) return false;
    return !!document.getElementById(id);
  }

  function isAllowedExternal(href) {
    if (BLOCKED_SCHEMES.test(href)) return false;
    if (href === LINKEDIN) return true;
    if (href.indexOf(MAILTO_PREFIX) === 0) return true;
    if (href === WHATSAPP) return true;
    return false;
  }

  function isAllowedHref(href) {
    if (!href || typeof href !== 'string') return false;
    href = href.trim();
    if (href.charAt(0) === '#') return isAllowedFragment(href);
    return isAllowedExternal(href);
  }

  function sealExternalLink(anchor) {
    var href = anchor.getAttribute('href') || '';
    if (href.indexOf('https://') === 0) {
      anchor.setAttribute('rel', 'noopener noreferrer');
      anchor.setAttribute('target', '_blank');
    }
  }

  function enforceAnchor(anchor) {
    if (!anchor || anchor.tagName !== 'A') return;

    var stored = anchor.getAttribute('data-trusted-href');
    var current = anchor.getAttribute('href');

    if (!stored && current && isAllowedHref(current)) {
      anchor.setAttribute('data-trusted-href', current);
      sealExternalLink(anchor);
      return;
    }

    if (!stored) {
      anchor.removeAttribute('href');
      anchor.setAttribute('aria-disabled', 'true');
      return;
    }

    if (current !== stored || !isAllowedHref(current)) {
      anchor.setAttribute('href', stored);
    }
    sealExternalLink(anchor);
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches('a[href]')) enforceAnchor(root);
    if (root.querySelectorAll) {
      root.querySelectorAll('a[href]').forEach(enforceAnchor);
    }
  }

  function init() {
    scan(document);

    document.addEventListener(
      'click',
      function (e) {
        var a = e.target.closest('a[href]');
        if (!a) return;
        enforceAnchor(a);
        if (!isAllowedHref(a.getAttribute('href'))) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    if (typeof MutationObserver !== 'undefined' && document.body) {
      new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
          if (m.type === 'attributes' && m.attributeName === 'href') {
            enforceAnchor(m.target);
          }
          if (m.type === 'childList') {
            m.addedNodes.forEach(function (node) {
              if (node.nodeType === 1) scan(node);
            });
          }
        });
      }).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['href'],
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
