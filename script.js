/* ==========================================================================
   Obscura MCP — documentation behaviour
   No build step, no dependencies. GSAP is optional progressive enhancement.
   ========================================================================== */
(function () {
  'use strict';

  window.__obscuraReady = true;

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (selector, scope) { return (scope || document).querySelector(selector); };
  var $$ = function (selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  };

  /* ---------- Theme ------------------------------------------------------ */
  var STORAGE = 'obscura-theme';

  function readStored() {
    try { return window.localStorage.getItem(STORAGE); } catch (error) { return null; }
  }

  function theme() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(next, persist) {
    root.setAttribute('data-theme', next);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#ffffff' : '#000000');
    $$('[data-theme-toggle]').forEach(function (button) {
      var label = next === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });
    if (persist) {
      try { window.localStorage.setItem(STORAGE, next); } catch (error) {}
    }
  }

  applyTheme(theme(), false);

  $$('[data-theme-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      applyTheme(theme() === 'dark' ? 'light' : 'dark', true);
    });
  });

  /* ---------- Footer year ----------------------------------------------- */
  var year = String(new Date().getFullYear());
  $$('[data-year]').forEach(function (element) { element.textContent = year; });

  var scheme = window.matchMedia('(prefers-color-scheme: light)');
  function onScheme(event) {
    if (!readStored()) applyTheme(event.matches ? 'light' : 'dark', false);
  }
  if (scheme.addEventListener) scheme.addEventListener('change', onScheme);
  else if (scheme.addListener) scheme.addListener(onScheme);

  /* ---------- Code: highlight ------------------------------------------- */
  var ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  var TOKENS = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(--[A-Za-z][\w-]*)/g;

  function paint(code) {
    var text = code.textContent;
    if (!text || text.length > 6000) return;
    var safe = text.replace(/[&<>]/g, function (character) { return ESCAPES[character]; });
    code.innerHTML = safe.replace(TOKENS, function (match, comment, string, flag) {
      if (comment) return '<span class="tok-com">' + comment + '</span>';
      if (string) return '<span class="tok-str">' + string + '</span>';
      return '<span class="tok-flag">' + flag + '</span>';
    });
  }

  /* ---------- Code: copy ------------------------------------------------- */
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var holder = document.createElement('textarea');
      holder.value = text;
      holder.setAttribute('readonly', '');
      holder.style.position = 'fixed';
      holder.style.top = '-1000px';
      document.body.appendChild(holder);
      holder.select();
      try {
        var ok = document.execCommand('copy');
        holder.remove();
        if (ok) resolve();
        else reject(new Error('copy failed'));
      } catch (error) {
        holder.remove();
        reject(error);
      }
    });
  }

  $$('[data-copy]').forEach(function (button) {
    var box = button.closest('[data-code]');
    var code = box ? box.querySelector('code') : null;
    var label = $('[data-copy-label]', button);
    var timer;

    button.addEventListener('click', function () {
      if (!code) return;
      copy(code.textContent).then(function () {
        button.classList.add('is-copied');
        button.setAttribute('aria-label', 'Copied to clipboard');
        if (label) label.textContent = 'Copied!';
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          button.classList.remove('is-copied');
          if (label) label.textContent = 'Copy';
          var file = $('.code__file', box);
          button.setAttribute('aria-label', 'Copy ' + (file ? file.textContent : 'this code'));
        }, 1600);
      }).catch(function () {
        if (label) label.textContent = 'Press Ctrl+C';
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          if (label) label.textContent = 'Copy';
        }, 2400);
      });
    });
  });

  /* ---------- Tabs ------------------------------------------------------- */
  $$('[data-tabs]').forEach(function (tabs) {
    var buttons = $$('[role="tab"]', tabs);
    var panels = buttons.map(function (button) {
      return document.getElementById(button.getAttribute('aria-controls'));
    });

    function select(index, focus) {
      buttons.forEach(function (button, position) {
        var on = position === index;
        button.setAttribute('aria-selected', on ? 'true' : 'false');
        button.tabIndex = on ? 0 : -1;
        if (panels[position]) panels[position].hidden = !on;
      });
      if (focus && buttons[index]) buttons[index].focus();
    }

    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { select(index, false); });
      button.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % buttons.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = buttons.length - 1;
        if (next !== null) {
          event.preventDefault();
          select(next, true);
        }
      });
    });

    $$('[data-open-tab]').forEach(function (link) {
      link.addEventListener('click', function () {
        var name = link.getAttribute('data-open-tab');
        for (var index = 0; index < buttons.length; index++) {
          if (buttons[index].getAttribute('data-tab') === name) {
            select(index, false);
            break;
          }
        }
      });
    });

    function fromHash() {
      var id = window.location.hash.slice(1);
      panels.forEach(function (panel, index) {
        if (panel && panel.id === id) select(index, false);
      });
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);
  });

  /* ---------- Mobile drawer --------------------------------------------- */
  var toggle = $('[data-drawer-toggle]');
  var sidebar = $('#sidebar');
  var scrim = $('[data-scrim]');
  var closer = $('[data-drawer-close]');
  var opener = null;

  function drawerOpen() {
    return document.body.classList.contains('is-drawer-open');
  }

  function openDrawer() {
    if (!sidebar) return;
    opener = document.activeElement;
    document.body.classList.add('is-drawer-open', 'is-locked');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    var first = sidebar.querySelector('.sb__link') || sidebar.querySelector('a[href], button');
    if (first) first.focus({ preventScroll: true });
    document.addEventListener('keydown', onDrawerKey);
  }

  function closeDrawer(returnFocus) {
    document.body.classList.remove('is-drawer-open', 'is-locked');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onDrawerKey);
    if (returnFocus && opener && opener.focus) opener.focus({ preventScroll: true });
  }

  function onDrawerKey(event) {
    if (event.key === 'Escape') {
      closeDrawer(true);
      return;
    }
    if (event.key !== 'Tab' || !sidebar) return;
    var items = $$('a[href], button:not([disabled])', sidebar).filter(function (element) {
      return element.offsetParent !== null;
    });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      if (drawerOpen()) closeDrawer(true);
      else openDrawer();
    });
  }
  if (closer) closer.addEventListener('click', function () { closeDrawer(true); });
  if (scrim) scrim.addEventListener('click', function () { closeDrawer(true); });
  if (sidebar) {
    $$('.sb__link', sidebar).forEach(function (link) {
      link.addEventListener('click', function () {
        if (drawerOpen()) closeDrawer(false);
      });
    });
  }

  var wide = window.matchMedia('(min-width: 1021px)');
  function onWide(event) {
    if (event.matches && drawerOpen()) closeDrawer(false);
  }
  if (wide.addEventListener) wide.addEventListener('change', onWide);
  else if (wide.addListener) wide.addListener(onWide);

  /* ---------- Reading progress + scroll spy ------------------------------- */
  var sections = $$('[data-spy]');
  var navLinks = $$('[data-nav]');
  var tocLinks = $$('[data-toc]');
  var progress = $('[data-progress]');

  function setActive(id) {
    navLinks.forEach(function (link) {
      if (link.getAttribute('data-nav') === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    tocLinks.forEach(function (link) {
      var on = link.getAttribute('data-toc') === id;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function updateSpy() {
    if (!sections.length) return;
    var active = sections[0].id;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= 120) active = section.id;
    });
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) {
      active = sections[sections.length - 1].id;
    }
    setActive(active);
  }

  function updateProgress() {
    if (!progress) return;
    var max = root.scrollHeight - root.clientHeight;
    var value = max > 0 ? Math.min(1, Math.max(0, root.scrollTop / max)) : 0;
    progress.style.setProperty('--p', value.toFixed(4));
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateProgress();
      updateSpy();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ------------------------------------------- */
  var revealables = $$('[data-reveal]');

  function show(element) {
    element.classList.add('is-in');
  }

  if (reduce || !('IntersectionObserver' in window)) {
    root.classList.remove('anim');
    revealables.forEach(show);
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealables.forEach(function (element) { revealObserver.observe(element); });
  }

  /* ---------- GSAP: hero intro (optional enhancement) -------------------- */
  function heroIntro() {
    if (reduce || !window.gsap) return;
    var gsap = window.gsap;

    var copy = $$('.hero__copy > *');
    if (copy.length) {
      gsap.from(copy, {
        y: 16,
        autoAlpha: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.07,
        delay: 0.05,
        clearProps: 'all'
      });
    }

    var panel = $('.hero__panel .term');
    if (panel) {
      gsap.from(panel, {
        y: 20,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: 0.2,
        clearProps: 'all'
      });
    }
  }

  heroIntro();

  /* ---------- Contact form --------------------------------------------- */
  var form = $('[data-contact-form]');
  if (form) {
    var nameInput = $('#name', form);
    var emailInput = $('#email', form);
    var topicInput = $('#topic', form);
    var messageInput = $('#message', form);
    var status = $('[data-form-status]', form);
    var statusText = $('[data-status-text]', form);
    var statusIcon = $('[data-status-icon]', form);
    var submit = form.querySelector('button[type="submit"]');

    var fields = [
      {
        input: nameInput,
        valid: function (value) { return value.trim().length >= 2; }
      },
      {
        input: emailInput,
        valid: function (value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()); }
      },
      {
        input: topicInput,
        valid: function (value) { return value !== ''; }
      },
      {
        input: messageInput,
        valid: function (value) { return value.trim().length >= 20; }
      }
    ];

    fields = fields.filter(function (field) { return field.input; });
    fields.forEach(function (field) { field.box = field.input.closest('.field'); });

    function check(field, report) {
      var ok = field.valid(field.input.value);
      if (report) field.box.classList.toggle('has-error', !ok);
      else if (ok) field.box.classList.remove('has-error');
      field.input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }

    function showStatus(kind, text) {
      if (!status || !statusText) return;
      status.classList.add('is-visible');
      status.classList.toggle('is-ok', kind === 'ok');
      status.classList.toggle('is-bad', kind === 'bad');
      statusText.textContent = text;
      var icon = statusIcon ? statusIcon.querySelector('use') : null;
      if (icon) icon.setAttribute('href', kind === 'ok' ? '#i-check-circle' : '#i-alert');
    }

    fields.forEach(function (field) {
      var live = function () {
        if (field.box.classList.contains('has-error')) check(field, false);
      };
      field.input.addEventListener('input', live);
      field.input.addEventListener('change', live);
      field.input.addEventListener('blur', function () {
        if (field.input.value !== '') check(field, true);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var firstBad = null;
      var badCount = 0;

      fields.forEach(function (field) {
        if (!check(field, true)) {
          badCount += 1;
          if (!firstBad) firstBad = field;
        }
      });

      if (firstBad) {
        showStatus('bad', badCount > 1
          ? 'Check the ' + badCount + ' highlighted fields and send again.'
          : 'Check the highlighted field and send again.');
        firstBad.input.focus();
        return;
      }

      var action = form.getAttribute('action') || '';
      if (action.indexOf('REPLACE_FORM_ID') !== -1) {
        var topic = topicInput ? topicInput.value : 'Message';
        var subject = 'Obscura MCP — ' + topic;
        var body = 'Name: ' + (nameInput ? nameInput.value : '') +
          '\nEmail: ' + (emailInput ? emailInput.value : '') +
          '\nTopic: ' + topic +
          '\n\n' + (messageInput ? messageInput.value : '');
        window.location.href = 'mailto:aksharbhesaniya@gmail.com?subject=' +
          encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        showStatus('ok', 'Your email app should open with the message ready. If it does not, email aksharbhesaniya@gmail.com.');
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Sending…';
      }
      showStatus('ok', 'Sending your message…');

      window.fetch(action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      }).then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        form.reset();
        showStatus('ok', 'Thanks — your message is on its way. Expect a reply within a few days.');
      }).catch(function () {
        showStatus('bad', 'The message did not send. Email aksharbhesaniya@gmail.com directly instead.');
      }).then(function () {
        if (submit) {
          submit.disabled = false;
          submit.textContent = 'Send message';
        }
      });
    });
  }

  /* ---------- Apply syntax styling last -------------------------------- */
  $$('[data-code] code').forEach(paint);
})();
