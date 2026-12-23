/**
 * script.js — Guia de Montagem de PC
 * Purpose : Interactivity layer for the PC building guide website.
 * Features:
 *   1. Mobile hamburger menu toggle
 *   2. Close mobile menu on nav link click
 *   3. In-section index + highlighting of where the reader is
 *   4. Reveal on scroll
 *   5. Copy-link buttons and copy buttons for commands
 *   6. Dark / light theme
 *   7. Text width
 *   8. Step checklists with saved progress
 *   9. Enlarge pictures that are shown small
 */

(function () {
  'use strict';

  /* -------------------------------------------------------
     0. UI STRINGS — picked from <html lang>, so the same
        script serves both the PT-BR and EN pages.
     ------------------------------------------------------- */
  var isEnglish = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var T = isEnglish ? {
    copyLinkLabel: 'Copy link to this section',
    copyLink:      'Copy link',
    copied:        'Copied!',
    copyError:     'Copy failed',
    toDark:        'Switch to dark mode',
    toLight:       'Switch to light mode',
    width:         'Text width',
    widthNames:    { normal: 'standard', wide: 'wide', wider: 'extra wide' },
    inSection:     'In this section',
    copyCommand:   'Copy',
    stepsHint:     'Tick each step as you go. Your progress is saved in this browser.',
    stepsDone:     '{n} of {total} steps done',
    stepLabel:     'Step {n} done',
    startOver:     'Start over',
    enlarge:       'Enlarge picture',
    close:         'Close'
  } : {
    copyLinkLabel: 'Copiar link desta seção',
    copyLink:      'Copiar link',
    copied:        'Copiado!',
    copyError:     'Erro ao copiar',
    toDark:        'Mudar para o modo escuro',
    toLight:       'Mudar para o modo claro',
    width:         'Largura do texto',
    widthNames:    { normal: 'padrão', wide: 'larga', wider: 'extra larga' },
    inSection:     'Nesta seção',
    copyCommand:   'Copiar',
    stepsHint:     'Marque cada passo ao concluir. O progresso fica salvo neste navegador.',
    stepsDone:     '{n} de {total} passos concluídos',
    stepLabel:     'Passo {n} concluído',
    startOver:     'Recomeçar',
    enlarge:       'Ampliar imagem',
    close:         'Fechar'
  };

  function element(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    if (tag === 'button') el.type = 'button';
    return el;
  }

  /* Language switch: carry the current #section over to the other language
     (both pages use the same heading ids). */
  var langToggle = document.querySelector('.lang-toggle');
  if (langToggle) {
    langToggle.addEventListener('click', function () {
      langToggle.href = langToggle.getAttribute('href').split('#')[0] + window.location.hash;
    });
  }

  /* -------------------------------------------------------
     1. HAMBURGER MENU TOGGLE
     ------------------------------------------------------- */
  const toggle  = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  if (toggle && mainNav) {
    toggle.addEventListener('click', function () {
      const isOpen = mainNav.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!mainNav.contains(e.target) && !toggle.contains(e.target)) {
        mainNav.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* -------------------------------------------------------
     2. CLOSE MOBILE MENU ON NAV LINK CLICK
     ------------------------------------------------------- */
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      if (mainNav) mainNav.classList.remove('nav-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* -------------------------------------------------------
     3. WHERE THE READER IS
        Builds an index of each section from its h3/h4 titles, then
        highlights the current section in the menu and the current
        topic in the index while scrolling.
     ------------------------------------------------------- */
  const tocLinks = []; // { heading, link, topic } in page order

  document.querySelectorAll('main section[id]').forEach(function (section, i) {
    const nav    = element('nav', 'section-toc');
    const box    = element('div', 'toc-box');
    const button = element('button', 'toc-toggle', T.inSection);
    const list   = element('ol', 'toc-list');
    let topic, sub;

    section.querySelectorAll('h3[id], h4[id]').forEach(function (heading) {
      const item = element('li');
      const link = element('a', '', heading.textContent.trim());
      link.href = '#' + heading.id;
      item.appendChild(link);
      if (heading.tagName === 'H3') {
        topic = item;
        sub = null;
        list.appendChild(item);
      } else {
        if (!sub) {
          sub = element('ol', 'toc-sub');
          topic.appendChild(sub);
        }
        sub.appendChild(item);
      }
      tocLinks.push({ heading: heading, link: link, topic: topic });
    });

    list.id = 'toc-' + (i + 1);
    nav.setAttribute('aria-label', T.inSection);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', list.id);
    button.addEventListener('click', function () {
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    });
    box.append(button, element('p', 'toc-title', T.inSection), list);
    nav.appendChild(box);
    section.querySelector('.section-header').after(nav);
  });

  // Beside the text when the margin has room for it, otherwise under the section title
  function placeToc() {
    const textWidth = parseFloat(getComputedStyle(document.querySelector('.section-inner')).maxWidth);
    document.documentElement.classList.toggle('toc-side', (window.innerWidth - textWidth) / 2 >= 236);
  }
  placeToc();
  window.addEventListener('resize', placeToc);

  function updateToc(line, atBottom) {
    let current = null, currentTop = -Infinity;
    tocLinks.forEach(function (t) {
      const top = t.heading.getBoundingClientRect().top;
      const linked = '#' + t.heading.id === window.location.hash;
      // Cards side by side share the same top: the one the reader followed a link to wins
      const passed = top <= line && (top > currentTop || (top === currentTop && linked));
      // The last topics may never reach the line: at the end of the page, take the linked or last one
      const reachedEnd = atBottom && top > line && top < window.innerHeight &&
                         !(current && '#' + current.heading.id === window.location.hash);
      if (passed || reachedEnd) {
        current = t;
        currentTop = top;
      }
    });
    tocLinks.forEach(function (t) {
      if (t === current) t.link.setAttribute('aria-current', 'true');
      else t.link.removeAttribute('aria-current');
      t.topic.classList.toggle('topic-open', !!current && t.topic === current.topic);
    });
  }

  /* The active section is the LAST one whose top has scrolled up to the
     "reading line" — the same offset nav links scroll to (scroll-padding-top).
     The old "first section intersecting a band" rule picked the previous
     section, because its last few pixels were still inside the band after a
     nav-link jump. */
  const sections = document.querySelectorAll('section[id]');

  if (sections.length) {
    let ticking = false;

    function readingLine() {
      // Matches where anchor jumps land (html { scroll-padding-top }), plus a little slack
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 84;
      return pad + 16;
    }

    function updateActiveLink() {
      ticking = false;
      const line = readingLine();
      let activeId = null;

      sections.forEach(function (s) {
        if (s.getBoundingClientRect().top <= line) activeId = s.id;
      });

      // At the very bottom the last section may never reach the line: select it anyway
      const atBottom = window.innerHeight + window.scrollY >=
                       document.documentElement.scrollHeight - 2;
      if (atBottom) activeId = sections[sections.length - 1].id;

      navLinks.forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + activeId);
      });

      updateToc(line, atBottom);
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActiveLink);
      }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('hashchange', requestUpdate);
    updateActiveLink();
  }

  /* -------------------------------------------------------
     4. REVEAL ON SCROLL
        Blocks fade in as they enter the screen (styles.css,
        "MOTION"). Without IntersectionObserver nothing is hidden.
     ------------------------------------------------------- */
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    });

    document.querySelectorAll('.doc-article, .callout-card, .gargalo-item, .pressure-card').forEach(function (el) {
      el.classList.add('reveal-target');
      revealObserver.observe(el);
    });
  }

  /* -------------------------------------------------------
     5. ANCHOR COPY-LINK BUTTONS
        Appends an inline '#' button to every h2/h3/h4 that
        has an id attribute. Clicking copies the direct URL
        to that heading into the clipboard. Commands get their
        own copy button.
     ------------------------------------------------------- */
  function copyText(text, onSuccess, onError) {
    // Modern async clipboard (HTTPS / localhost)
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(fallback);
    } else {
      fallback();
    }

    // execCommand fallback — works on http:// and older browsers
    function fallback() {
      try {
        var ta       = document.createElement('textarea');
        ta.value     = text;
        // Keep it off-screen but visible enough for select() to work
        ta.style.cssText = [
          'position:fixed',
          'top:0',
          'left:0',
          'width:1px',
          'height:1px',
          'padding:0',
          'border:none',
          'outline:none',
          'box-shadow:none',
          'background:transparent'
        ].join(';');
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        onSuccess();
      } catch (err) {
        onError();
      }
    }
  }

  document.querySelectorAll('.command').forEach(function (command) {
    var btn = element('button', 'small-btn', T.copyCommand);
    function say(text) {
      btn.textContent = text;
      setTimeout(function () { btn.textContent = T.copyCommand; }, 2000);
    }
    btn.addEventListener('click', function () {
      copyText(command.querySelector('code').textContent,
               function () { say(T.copied); }, function () { say(T.copyError); });
    });
    command.appendChild(btn);
  });

  document.querySelectorAll('h2[id], h3[id], h4[id]').forEach(function (heading) {
    var btn = document.createElement('button');
    btn.className   = 'anchor-btn';
    btn.type        = 'button';
    btn.textContent = '#';
    btn.setAttribute('aria-label', T.copyLinkLabel);
    btn.setAttribute('data-tip',   T.copyLink);

    btn.addEventListener('click', function (e) {
      // Stop the click bubbling to any parent scroll/toggle handlers
      e.stopPropagation();

      var url = window.location.href.split('#')[0] + '#' + heading.id;

      function onSuccess() {
        btn.setAttribute('data-tip', T.copied);
        btn.classList.add('copied');
        setTimeout(function () {
          btn.setAttribute('data-tip', T.copyLink);
          btn.classList.remove('copied');
        }, 2000);
      }

      copyText(url, onSuccess, function () {
        btn.setAttribute('data-tip', T.copyError);
        setTimeout(function () {
          btn.setAttribute('data-tip', T.copyLink);
        }, 2000);
      });
    });

    // Keep the button on the same line as the last word: wrapping on its own
    // would leave an empty row under the title.
    var last = heading.lastChild;
    if (last.nodeType === Node.TEXT_NODE) {
      var keep = document.createElement('span');
      keep.className = 'anchor-keep';
      keep.appendChild(last.splitText(last.data.trimEnd().lastIndexOf(' ') + 1));
      keep.appendChild(btn);
      heading.appendChild(keep);
    } else {
      heading.appendChild(btn);
    }
  });

  /* -------------------------------------------------------
     6. DARK / LIGHT THEME TOGGLE
        Reads: localStorage('theme') → OS preference → 'light'
        Writes: data-theme on <html> + localStorage on click.
        The initial theme is already applied by the anti-FOUC
        inline <script> in <head>; this block wires up the
        button and the OS-change listener.
     ------------------------------------------------------- */
  var html        = document.documentElement;
  var themeBtn    = document.getElementById('themeToggle');

  function applyTheme(theme) {
    html.setAttribute('data-theme', theme);
    if (themeBtn) {
      themeBtn.setAttribute(
        'aria-label',
        theme === 'dark' ? T.toLight : T.toDark
      );
    }
  }

  // Sync button label with whatever theme the anti-FOUC script set
  applyTheme(html.getAttribute('data-theme') || 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) { /* private browsing */ }
    });
  }

  // Respect live OS-level changes only when the user has no saved preference
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (!localStorage.getItem('theme')) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }

  /* -------------------------------------------------------
     7. TEXT WIDTH OPTION
        Cycles standard → wide → extra wide. The widths live in
        styles.css ([data-width]); the inline <script> in <head>
        applies the saved choice before first paint.
     ------------------------------------------------------- */
  var widthBtn = document.getElementById('widthToggle');
  var WIDTHS   = ['normal', 'wide', 'wider'];

  function currentWidth() {
    var w = html.getAttribute('data-width');
    return WIDTHS.indexOf(w) === -1 ? 'normal' : w;
  }

  function labelWidthButton() {
    var label = T.width + ': ' + T.widthNames[currentWidth()];
    widthBtn.setAttribute('aria-label', label);
    widthBtn.title = label;
  }

  if (widthBtn) {
    labelWidthButton();
    widthBtn.addEventListener('click', function () {
      // Re-wrapping the text changes the page height, so note what is being
      // read (first block below the header) and put it back in the same spot.
      var headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
      var reading = window.scrollY > 0 && Array.from(
        document.querySelectorAll('.section-title, .doc-article :is(h3, h4, p, li, img)')
      ).find(function (el) { return el.getBoundingClientRect().bottom > headerBottom; });
      var before = reading && reading.getBoundingClientRect().top;

      var next = WIDTHS[(WIDTHS.indexOf(currentWidth()) + 1) % WIDTHS.length];
      html.setAttribute('data-width', next);
      placeToc();
      labelWidthButton();
      try { localStorage.setItem('width', next); } catch (e) { /* private browsing */ }

      if (reading) {
        window.scrollBy({ top: reading.getBoundingClientRect().top - before, behavior: 'instant' });
      }
    });
  }

  /* -------------------------------------------------------
     8. STEP CHECKLISTS
        <ol class="steps"> gets a checkbox per step. Progress is
        saved per list (same ids in both languages) as
        "<number of steps>:<done steps>", so it is ignored if the
        guide later gains or loses a step.
     ------------------------------------------------------- */
  document.querySelectorAll('.steps').forEach(function (list) {
    var key    = 'steps:' + list.previousElementSibling.id;
    var items  = Array.from(list.children);
    var bar    = element('div', 'steps-bar');
    var status = element('span');
    var reset  = element('button', 'small-btn', T.startOver);
    var saved  = '';
    try { saved = localStorage.getItem(key) || ''; } catch (e) { /* private browsing */ }
    var done   = saved.split(':')[0] === String(items.length) ? saved.split(':')[1].split(',') : [];

    var checks = items.map(function (item, i) {
      var check = element('input', 'step-check');
      check.type = 'checkbox';
      check.checked = done.indexOf(String(i + 1)) !== -1;
      check.setAttribute('aria-label', T.stepLabel.replace('{n}', i + 1));
      check.addEventListener('change', update);
      item.prepend(check);
      return check;
    });

    function update() {
      var ticked = [];
      checks.forEach(function (check, i) {
        items[i].classList.toggle('done', check.checked);
        if (check.checked) ticked.push(i + 1);
      });
      status.textContent = ticked.length
        ? T.stepsDone.replace('{n}', ticked.length).replace('{total}', items.length)
        : T.stepsHint;
      reset.hidden = !ticked.length;
      try {
        if (ticked.length) localStorage.setItem(key, items.length + ':' + ticked.join(','));
        else localStorage.removeItem(key);
      } catch (e) { /* private browsing */ }
    }

    reset.addEventListener('click', function () {
      checks.forEach(function (check) { check.checked = false; });
      update();
      checks[0].focus();
    });

    status.setAttribute('aria-live', 'polite');
    bar.append(status, reset);
    list.classList.add('has-checks');
    list.before(bar);
    update();
  });

  /* -------------------------------------------------------
     9. ENLARGE PICTURES
        Offered only while a picture is shown at less than 80%
        of its real size (mostly phones), where labels get tiny.
     ------------------------------------------------------- */
  var lightbox = element('dialog', 'lightbox');
  if (lightbox.showModal) {
    var bigPicture = element('img');
    lightbox.append(bigPicture, element('button', 'small-btn', T.close));
    // Any click closes it: the button, the picture or the space around it
    lightbox.addEventListener('click', function () { lightbox.close(); });
    document.body.appendChild(lightbox);

    document.querySelectorAll('.doc-article img').forEach(function (img) {
      var btn = element('button', 'small-btn zoom-btn', T.enlarge);
      function check() {
        img.classList.toggle('can-zoom', img.clientWidth < img.naturalWidth * 0.8);
      }
      function open() {
        if (!img.classList.contains('can-zoom')) return;
        bigPicture.src = img.src;
        bigPicture.alt = img.alt;
        lightbox.showModal();
      }
      img.after(btn);
      img.addEventListener('click', open);
      btn.addEventListener('click', open);
      img.addEventListener('load', check);
      window.addEventListener('resize', check);
      check();
    });
  }

})();
