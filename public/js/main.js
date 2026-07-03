// public/js/main.js
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============ Blueprint scroll-driven hero ============ */
  (function heroBlueprint() {
    const heroSection = document.getElementById('hero');
    if (!heroSection) return;

    const layers = [
      { id: 'layer-mech', start: 0.06, end: 0.30 },
      { id: 'layer-elec', start: 0.28, end: 0.52 },
      { id: 'layer-plumb', start: 0.50, end: 0.74 },
      { id: 'layer-fire', start: 0.72, end: 0.96 },
    ];

    const pathData = [];
    layers.forEach((layer) => {
      const group = document.getElementById(layer.id);
      if (!group) return;
      group.querySelectorAll('path.draw-path').forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = reduceMotion ? 0 : len;
        pathData.push({ el: p, len, layer });
      });
    });

    const structureGroup = document.getElementById('layer-structure');
    const statusText = document.getElementById('statusText');

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function applyStaticHero() {
      structureGroup && structureGroup.classList.add('on');
      pathData.forEach(({ el }) => { el.style.strokeDashoffset = 0; });
      document.querySelectorAll('.mark').forEach((m) => (m.style.opacity = 1));
      document.querySelectorAll('.layer-label').forEach((l) => (l.style.opacity = 1));
      if (statusText) {
        statusText.textContent = 'APPROVED';
        statusText.classList.add('approved');
      }
    }

    const mobileMq = window.matchMedia('(max-width: 860px)');

    function update() {
      if (mobileMq.matches || reduceMotion) {
        applyStaticHero();
        return;
      }

      const rect = heroSection.getBoundingClientRect();
      const total = heroSection.offsetHeight - window.innerHeight;
      const scrolled = -rect.top;
      const progress = clamp(scrolled / total, 0, 1);

      structureGroup && structureGroup.classList.toggle('on', progress > 0.01);

      pathData.forEach(({ el, len, layer }) => {
        const local = clamp((progress - layer.start) / (layer.end - layer.start), 0, 1);
        el.style.strokeDashoffset = len * (1 - local);
      });

      layers.forEach((layer) => {
        const group = document.getElementById(layer.id);
        if (!group) return;
        const local = clamp((progress - layer.start) / (layer.end - layer.start), 0, 1);
        const markOpacity = local > 0.75 ? (local - 0.75) / 0.25 : 0;
        group.querySelectorAll('.mark').forEach((m) => (m.style.opacity = markOpacity));
        group.querySelectorAll('.layer-label').forEach((l) => (l.style.opacity = markOpacity));
      });

      if (statusText) {
        const approved = progress > 0.95;
        statusText.textContent = approved ? 'APPROVED' : progress > 0.05 ? 'IN PROGRESS' : 'DRAFT';
        statusText.classList.toggle('approved', approved);
      }
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => { update(); ticking = false; });
        ticking = true;
      }
    });
    window.addEventListener('resize', update);
    mobileMq.addEventListener('change', update);
    update();
  })();

  /* ============ Scroll progress bar ============ */
  (function scrollProgress() {
    const bar = document.querySelector('.scroll-progress');
    if (!bar || reduceMotion) return;

    function update() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = docHeight > 0 ? (scrollTop / docHeight) * 100 + '%' : '0%';
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  })();

  /* ============ Header scroll state ============ */
  (function headerScroll() {
    const header = document.getElementById('siteHeader');
    const hero = document.getElementById('hero');
    if (!header) return;

    function update() {
      if (!hero) {
        header.classList.toggle('scrolled', window.scrollY > 40);
        return;
      }
      const heroRect = hero.getBoundingClientRect();
      const headerOverHero = heroRect.top <= 0 && heroRect.bottom > 72;
      header.classList.toggle('scrolled', !headerOverHero);
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* ============ Mobile navigation ============ */
  (function mobileNav() {
    const toggle = document.getElementById('navToggle');
    const nav = document.getElementById('siteNav');
    const backdrop = document.getElementById('navBackdrop');
    if (!toggle || !nav) return;

    function closeNav() {
      nav.classList.remove('open');
      toggle.classList.remove('open');
      backdrop && backdrop.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
    }

    function openNav() {
      nav.classList.add('open');
      toggle.classList.add('open');
      backdrop && backdrop.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('nav-open');
      document.body.style.overflow = 'hidden';
    }

    toggle.addEventListener('click', () => {
      if (nav.classList.contains('open')) closeNav();
      else openNav();
    });

    if (backdrop) {
      backdrop.addEventListener('click', closeNav);
    }

    nav.querySelectorAll('.nav-link, .nav-footer a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
  })();

  /* ============ Active nav link on scroll ============ */
  (function navHighlight() {
    const nav = document.getElementById('siteNav');
    if (!nav) return;

    const links = [...nav.querySelectorAll('.nav-link[href^="#"]')];
    const sections = links
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    if (!sections.length) return;

    function update() {
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      let current = sections[0];

      sections.forEach((sec) => {
        if (sec.offsetTop <= scrollPos) current = sec;
      });

      links.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + current.id);
      });
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  })();

  /* ============ Scroll-reveal for sections ============ */
  (function scrollReveal() {
    const items = document.querySelectorAll('.reveal:not(.stagger-group .reveal)');
    const groups = document.querySelectorAll('.stagger-group');

    if (reduceMotion) {
      items.forEach((el) => el.classList.add('in'));
      groups.forEach((g) => g.classList.add('in'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => io.observe(el));

    groups.forEach((group) => {
      const children = group.children;
      [...children].forEach((child, i) => {
        child.style.setProperty('--stagger-delay', i * 0.08 + 's');
      });
      io.observe(group);
    });
  })();

  /* ============ Accordion (services + FAQ — independent groups) ============ */
  (function accordionGroups() {
    function initAccordion(container, openFirst) {
      if (!container) return;
      const items = container.querySelectorAll('.faq-item');
      if (!items.length) return;

      function setExpanded(item, expanded) {
        const head = item.querySelector('.service-head');
        if (head) head.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }

      items.forEach((item) => {
        const head = item.querySelector('.service-head');
        if (!head) return;

        head.addEventListener('click', () => {
          const wasOpen = item.classList.contains('open');
          items.forEach((s) => {
            s.classList.remove('open');
            setExpanded(s, false);
          });
          if (!wasOpen) {
            item.classList.add('open');
            setExpanded(item, true);
          }
        });
      });

      if (openFirst) {
        items[0].classList.add('open');
        setExpanded(items[0], true);
      }
    }

    initAccordion(document.getElementById('services'), true);
    initAccordion(document.getElementById('faqList'), false);
  })();

  /* ============ Sticky mobile contact CTA ============ */
  (function stickyCta() {
    const cta = document.getElementById('stickyCta');
    const hero = document.getElementById('hero');
    const contact = document.getElementById('contact');
    if (!cta || !hero) return;

    const mobileMq = window.matchMedia('(max-width: 860px)');

    function update() {
      if (!mobileMq.matches) {
        cta.classList.remove('is-visible');
        return;
      }
      const pastHero = hero.getBoundingClientRect().bottom < 0;
      const atContact = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.85;
      cta.classList.toggle('is-visible', pastHero && !atContact);
    }

    window.addEventListener('scroll', update, { passive: true });
    mobileMq.addEventListener('change', update);
    update();
  })();

  /* ============ Secure contact form submission ============ */
  (function contactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const statusEl = document.getElementById('formStatus');
    const submitBtn = form.querySelector('.form-submit');
    const emailInput = form.querySelector('#email');

    if (emailInput) {
      emailInput.addEventListener('blur', () => {
        if (!emailInput.value) {
          emailInput.setCustomValidity('');
          return;
        }
        emailInput.setCustomValidity(
          emailInput.checkValidity() ? '' : 'Please enter a valid email address.'
        );
      });
    }

    function getCookie(name) {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? decodeURIComponent(match[2]) : null;
    }

    async function ensureCsrfToken() {
      let token = getCookie('amanah_csrf');
      if (!token) {
        try {
          const res = await fetch('/api/csrf-token', { credentials: 'same-origin' });
          if (!res.ok) return null;
          const data = await res.json();
          token = data.csrfToken;
        } catch {
          return null;
        }
      }
      return token;
    }

    function mailtoFallback(payload) {
      const lines = [
        'Name: ' + payload.fullName,
        payload.company ? 'Company: ' + payload.company : '',
        'Email: ' + payload.email,
        payload.phone ? 'Phone: ' + payload.phone : '',
        payload.projectType ? 'Project type: ' + payload.projectType : '',
        '',
        payload.message,
      ].filter(Boolean);
      const subject = encodeURIComponent(
        'Website Enquiry' + (payload.projectType ? ' – ' + payload.projectType : '')
      );
      const body = encodeURIComponent(lines.join('\n'));
      window.location.href = 'mailto:info@amanaheng.com?subject=' + subject + '&body=' + body;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.textContent = '';
      statusEl.className = 'form-status';

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      try {
        const payload = Object.fromEntries(new FormData(form).entries());
        const csrfToken = await ensureCsrfToken();

        if (!csrfToken) {
          mailtoFallback(payload);
          statusEl.textContent = 'Opening your email app to send this enquiry…';
          statusEl.classList.add('ok');
          return;
        }

        const res = await fetch('/api/contact', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': csrfToken,
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          statusEl.textContent = data.message || 'Enquiry sent successfully.';
          statusEl.classList.add('ok');
          form.reset();
        } else {
          const detail = Array.isArray(data.details) ? data.details.join(' ') : data.error;
          statusEl.textContent = detail || 'Something went wrong. Please try again.';
          statusEl.classList.add('err');
        }
      } catch (err) {
        statusEl.textContent = 'Network error — please try again.';
        statusEl.classList.add('err');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Enquiry';
      }
    });
  })();
})();
