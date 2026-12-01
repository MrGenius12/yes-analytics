/*
 * YeS Analytics: shared Google Analytics 4 setup for every page.
 *
 * - Consent Mode v2: everything denied until the visitor presses "Accept".
 * - Shows the cookie banner on pages that do not have their own.
 * - Internal traffic: open any page once with ?internal=1 on your own devices
 *   (?internal=0 to undo). Those visits are tagged traffic_type=internal and
 *   can be excluded with the GA4 "Internal traffic" data filter.
 * - Key events (no text the visitor typed is ever sent):
 *     contact_email_click, linkedin_click, carstats_click, store_click,
 *     tool_use (action=...), feedback_submit
 *
 * Load it synchronously in <head>:
 *   <script src="/site-assets/analytics.js"></script>
 */
(function () {
  var GA_ID = 'G-XS1B896C5H';

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };

  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    wait_for_update: 500
  });

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  // Internal traffic flag
  var qs = location.search;
  if (/[?&]internal=1\b/.test(qs)) store('ya-internal', '1');
  if (/[?&]internal=0\b/.test(qs)) store('ya-internal', null);

  if (store('cookie-consent') === 'accepted') {
    gtag('consent', 'update', { analytics_storage: 'granted' });
  }

  var config = {};
  if (store('ya-internal') === '1') config.traffic_type = 'internal';
  gtag('js', new Date());
  gtag('config', GA_ID, config);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  function track(name, params) {
    params = params || {};
    params.page_path = location.pathname;
    gtag('event', name, params);
  }
  window.yesTrack = track;

  // Buttons inside the free tools, matched by id
  var TOOL_BUTTONS = {
    copyBtn: 'bold_text_copy',
    openAll: 'job_search_open_all',
    openAllTop: 'job_search_open_all',
    copyLinks: 'job_search_copy_links',
    shareSearch: 'job_search_share'
  };

  function onClick(e) {
    var btn = e.target.closest && e.target.closest('button[id]');
    if (btn && TOOL_BUTTONS[btn.id]) {
      track('tool_use', { action: TOOL_BUTTONS[btn.id] });
      return;
    }
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var label = (a.textContent || '').trim().slice(0, 60);
    if (href.indexOf('mailto:') === 0) {
      track('contact_email_click', { link_text: label });
    } else if (/linkedin\.com/i.test(href)) {
      track('linkedin_click', { link_url: href, link_text: label });
    } else if (/carstats\.ie/i.test(href)) {
      track('carstats_click', { link_url: href, link_text: label });
    } else if (/chromewebstore\.google\.com|chrome\.google\.com\/webstore/i.test(href)) {
      track('store_click', { link_url: href.split('?')[0], link_text: label });
    }
  }

  function onSubmit(e) {
    var form = e.target;
    if (form && form.querySelector && form.querySelector('#fbSend')) {
      track('feedback_submit');
    }
  }

  // Cookie banner for pages that do not ship their own
  function injectBanner() {
    if (document.getElementById('cookie-banner')) return;
    var choice = store('cookie-consent');
    if (choice === 'accepted' || choice === 'declined') return;

    var css = document.createElement('style');
    css.textContent =
      '#ya-cookie{position:fixed;left:24px;right:24px;bottom:24px;z-index:1000;max-width:640px;margin:0 auto;' +
      'background:var(--surface,#0e1930);border:1px solid var(--border,#1c2c4a);border-radius:14px;padding:22px 26px;' +
      'box-shadow:0 20px 50px rgba(0,0,0,.45);display:flex;flex-wrap:wrap;align-items:center;gap:18px;' +
      'font-family:Inter,system-ui,sans-serif;color:var(--text,#edf1f8)}' +
      '#ya-cookie p{font-size:.9rem;color:var(--text-muted,#8b96ac);flex:1 1 280px;margin:0;line-height:1.5}' +
      '#ya-cookie strong{color:var(--text,#edf1f8)}' +
      '#ya-cookie a{color:var(--blue-soft,#5ea1ff);text-decoration:underline}' +
      '#ya-cookie .ya-actions{display:flex;gap:10px;flex-wrap:wrap}' +
      '#ya-cookie button{padding:10px 20px;border-radius:7px;font-size:.88rem;font-weight:500;cursor:pointer;' +
      'border:1px solid transparent;font-family:inherit}' +
      '#ya-cookie .ya-accept{background:var(--blue,#2f81fe);color:#fff}' +
      '#ya-cookie .ya-decline{background:transparent;color:var(--text-muted,#8b96ac);border-color:var(--border,#1c2c4a)}' +
      '@media (max-width:560px){#ya-cookie{left:12px;right:12px;bottom:12px;padding:18px 20px;flex-direction:column;align-items:stretch}' +
      '#ya-cookie button{flex:1}}';
    document.head.appendChild(css);

    var box = document.createElement('div');
    box.id = 'ya-cookie';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookie consent');
    box.innerHTML =
      '<p><strong>We use cookies</strong> to understand how visitors use this site. ' +
      'No analytics cookies are set until you accept. <a href="/privacy/">Learn more</a></p>' +
      '<div class="ya-actions"><button class="ya-decline" type="button">Decline</button>' +
      '<button class="ya-accept" type="button">Accept</button></div>';
    document.body.appendChild(box);

    box.querySelector('.ya-accept').addEventListener('click', function () {
      store('cookie-consent', 'accepted');
      gtag('consent', 'update', { analytics_storage: 'granted' });
      box.remove();
    });
    box.querySelector('.ya-decline').addEventListener('click', function () {
      store('cookie-consent', 'declined');
      box.remove();
    });
  }

  function ready() {
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    injectBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }
})();
