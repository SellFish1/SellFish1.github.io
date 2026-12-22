/**
 * script.js — Guia de Montagem de PC
 * Purpose : Interactivity layer for the PC building guide website.
 * Features:
 *   1. Mobile hamburger menu toggle
 *   2. Active nav link highlighting (scroll position)
 *   3. Close mobile menu on nav link click
 *   4. Page-load reveal animation (stagger sections into view)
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
    widthNames:    { normal: 'standard', wide: 'wide', wider: 'extra wide' }
  } : {
    copyLinkLabel: 'Copiar link desta seção',
    copyLink:      'Copiar link',
    copied:        'Copiado!',
    copyError:     'Erro ao copiar',
    toDark:        'Mudar para o modo escuro',
    toLight:       'Mudar para o modo claro',
    width:         'Largura do texto',
    widthNames:    { normal: 'padrão', wide: 'larga', wider: 'extra larga' }
  };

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
     3. ACTIVE NAV LINK — scroll position
        Highlights the nav item whose section is currently
        most visible in the viewport.
     ------------------------------------------------------- */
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
     4. PAGE-LOAD STAGGER REVEAL
        Each .doc-article fades and slides up once it enters
        the viewport, staggered by a small delay relative to
        sibling order. Pure CSS animation would work for
        above-the-fold content; JS-triggered class addition
        handles off-screen elements correctly.
     ------------------------------------------------------- */
  const revealStyle = document.createElement('style');
  revealStyle.textContent = [
    '.reveal-target {',
    '  opacity: 0;',
    '  transform: translateY(18px);',
    '  transition: opacity 0.45s ease, transform 0.45s ease;',
    '}',
    '.reveal-target.revealed {',
    '  opacity: 1;',
    '  transform: translateY(0);',
    '}'
  ].join('\n');
  document.head.appendChild(revealStyle);

  const revealItems = document.querySelectorAll('.doc-article, .callout-card, .gargalo-item, .pressure-card');

  if ('IntersectionObserver' in window) {
    // Give items their base class immediately (prevents FOUC on slow connections)
    revealItems.forEach(function (el) {
      el.classList.add('reveal-target');
    });

    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            // Slight stagger based on sibling index among adjacent cards
            const siblings = Array.from(
              entry.target.parentElement ? entry.target.parentElement.children : []
            );
            const idx = siblings.indexOf(entry.target);
            entry.target.style.transitionDelay = Math.min(idx * 60, 300) + 'ms';

            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );

    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    // Fallback: make everything visible immediately
    revealItems.forEach(function (el) { el.style.opacity = '1'; });
  }

  /* -------------------------------------------------------
     5. ANCHOR COPY-LINK BUTTONS
        Appends an inline '#' button to every h2/h3/h4 that
        has an id attribute. Clicking copies the direct URL
        to that heading into the clipboard.
     ------------------------------------------------------- */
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

      // Modern async clipboard (HTTPS / localhost)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(onSuccess).catch(fallback);
      } else {
        fallback();
      }

      // execCommand fallback — works on http:// and older browsers
      function fallback() {
        try {
          var ta       = document.createElement('textarea');
          ta.value     = url;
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
          btn.setAttribute('data-tip', T.copyError);
          setTimeout(function () {
            btn.setAttribute('data-tip', T.copyLink);
          }, 2000);
        }
      }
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
        document.querySelectorAll('main h2, main h3, main h4, main p, main li, main img')
      ).find(function (el) { return el.getBoundingClientRect().bottom > headerBottom; });
      var before = reading && reading.getBoundingClientRect().top;

      var next = WIDTHS[(WIDTHS.indexOf(currentWidth()) + 1) % WIDTHS.length];
      html.setAttribute('data-width', next);
      labelWidthButton();
      try { localStorage.setItem('width', next); } catch (e) { /* private browsing */ }

      if (reading) {
        window.scrollBy({ top: reading.getBoundingClientRect().top - before, behavior: 'instant' });
      }
    });
  }

})();
