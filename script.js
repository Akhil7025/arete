const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
const disclosureAnimations = new WeakMap();

document.querySelectorAll('[data-case-toggle]').forEach((button) => {
  const detailsId = button.getAttribute('aria-controls');
  const details = detailsId ? document.getElementById(detailsId) : null;
  const label = button.querySelector('.case-study-toggle__label');

  if (!details || !label) return;

  button.addEventListener('click', () => {
    const isExpanded = button.getAttribute('aria-expanded') === 'true';
    const nextExpanded = !isExpanded;
    const currentAnimation = disclosureAnimations.get(details);
    const startHeight = details.hidden ? 0 : details.getBoundingClientRect().height;
    const parsedOpacity = Number.parseFloat(window.getComputedStyle(details).opacity);
    const startOpacity = details.hidden ? 0 : (Number.isFinite(parsedOpacity) ? parsedOpacity : 1);

    currentAnimation?.cancel();
    disclosureAnimations.delete(details);
    button.setAttribute('aria-expanded', String(nextExpanded));
    label.textContent = nextExpanded ? 'Close Case Study' : 'Explore Case Study';

    const canAnimate = !motionPreference?.matches && typeof details.animate === 'function';
    if (!canAnimate) {
      details.hidden = !nextExpanded;
      details.style.removeProperty('overflow');
      return;
    }

    details.hidden = false;
    details.style.overflow = 'hidden';
    const targetHeight = nextExpanded ? details.getBoundingClientRect().height : 0;
    const animation = details.animate(
      [
        { height: `${startHeight}px`, opacity: startOpacity },
        { height: `${targetHeight}px`, opacity: nextExpanded ? 1 : 0 }
      ],
      {
        duration: nextExpanded ? 560 : 420,
        easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)'
      }
    );

    disclosureAnimations.set(details, animation);
    animation.onfinish = () => {
      if (disclosureAnimations.get(details) !== animation) return;
      if (!nextExpanded) details.hidden = true;
      details.style.removeProperty('overflow');
      disclosureAnimations.delete(details);
    };
  });
});


const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
const navigationSections = navLinks
  .map((link) => document.getElementById(link.hash.slice(1)))
  .filter(Boolean);

const updateCurrentSection = () => {
  if (!navigationSections.length) return;
  const referenceY = window.innerHeight * 0.37;
  let activeSection = navigationSections[0];
  navigationSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= referenceY) activeSection = section;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    activeSection = navigationSections[navigationSections.length - 1];
  }
  navLinks.forEach((link) => {
    const isCurrent = link.hash === `#${activeSection.id}`;
    link.classList.toggle('is-current', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
};

let currentSectionFrame = 0;
const scheduleCurrentSectionUpdate = () => {
  if (currentSectionFrame) return;
  currentSectionFrame = window.requestAnimationFrame(() => {
    currentSectionFrame = 0;
    updateCurrentSection();
  });
};
updateCurrentSection();
window.addEventListener('scroll', scheduleCurrentSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleCurrentSectionUpdate);

if ('IntersectionObserver' in window) {  if (!motionPreference?.matches) {
    const singleSelectors = [
      '.about__intro',
      '.about-profile',
      '.expertise__header',
      '.expertise-map-panel',
      '.expertise-toolkit',
      '.projects__header',
      '.experience__header',
      '.certifications__header',
      '.contact__panel'
    ];
    const staggeredSelectors = [
      '.about__copy > p',
      '.expertise-card',
      '.project-dashboard',
      '.experience-item',
      '.certification-card'
    ];
    const revealTargets = new Set();

    singleSelectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((element) => revealTargets.add(element));
    });

    staggeredSelectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((element, index) => {
        element.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 75}ms`);
        revealTargets.add(element);
      });
    });

    revealTargets.forEach((element) => {
      element.dataset.reveal = '';
      if (!element.style.getPropertyValue('--reveal-delay')) {
        element.style.setProperty('--reveal-delay', '0ms');
      }
    });

    document.documentElement.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.dataset.revealed = 'true';
        observer.unobserve(entry.target);
      });
    }, {
      rootMargin: '0px 0px -6% 0px',
      threshold: 0.08
    });
    revealTargets.forEach((element) => revealObserver.observe(element));
  }
}
/* Header navigation and local portfolio search */
(() => {
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.site-menu');
  const menuToggle = menu?.querySelector('.site-menu__toggle');
  const panel = document.querySelector('#portfolio-search');
  const form = panel?.querySelector('.search-form');
  const trigger = document.querySelector('.search-trigger');
  const input = document.querySelector('#portfolio-search-input');
  const close = document.querySelector('.search-close');
  const results = document.querySelector('.search-results');
  const hint = document.querySelector('.search-hint');
  if (!header || !menu || !menuToggle || !panel || !form || !trigger || !input || !close || !results || !hint) return;

  const isMobileMenu = () => window.matchMedia('(max-width: 700px)').matches;
  const closeMenu = () => {
    menu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation menu');
  };
  const setMenuOpen = (open) => {
    const isOpen = Boolean(open && isMobileMenu());
    menu.classList.toggle('is-open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  };
  const index = Array.from(document.querySelectorAll('main > section[id]')).map((section) => {
    const title = section.querySelector('h1, h2')?.textContent.trim() || section.id;
    const text = section.innerText || '';
    return { id: section.id, title, normalized: `${title} ${text}`.toLocaleLowerCase() };
  });
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!query) { hint.textContent = 'Search portfolio content'; return; }
    const matches = index.filter((entry) => entry.normalized.includes(query)).slice(0, 8);
    hint.textContent = matches.length ? `${matches.length} result${matches.length === 1 ? '' : 's'}` : 'No matching portfolio content';
    matches.forEach((entry) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      const title = document.createElement('span');
      const section = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = entry.title;
      section.className = 'search-result-section';
      section.textContent = entry.id.charAt(0).toUpperCase() + entry.id.slice(1);
      link.href = `#${entry.id}`;
      link.append(title, section);
      li.append(link);
      results.append(li);
    });
  };
  const closePanel = (restoreFocus = true) => {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  };

  menuToggle.addEventListener('click', () => setMenuOpen(!menu.classList.contains('is-open')));
  window.addEventListener('resize', () => { if (!isMobileMenu()) closeMenu(); }, { passive: true });
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    trigger.setAttribute('aria-expanded', String(opening));
    if (opening) { render(); input.focus(); }
  });
  close.addEventListener('click', () => closePanel());
  form.addEventListener('submit', (event) => event.preventDefault());
  input.addEventListener('input', render);
  results.addEventListener('click', (event) => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) closePanel();
    else if (event.key === 'Escape' && isMobileMenu() && menu.classList.contains('is-open')) {
      closeMenu();
      menuToggle.focus();
    }
  });
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    if (isMobileMenu()) closeMenu();
  }));
  document.addEventListener('click', (event) => {
    if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) closePanel(false);
  });
  const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
})();

/* Recruiter-facing CV enquiry form (client-side mailto workflow) */
(() => {
  const CONTACT_EMAIL = 'cakhil7025@gmail.com';
  const EMAIL_SUBJECT = 'Arété – CV Enquiry';
  const MAX_MAILTO_URL_LENGTH = 2000;
  const form = document.querySelector('#cv-request-form');
  if (!form) return;
  const submitButton = document.querySelector('#cv-request-submit');
  const status = document.querySelector('#cv-request-status');
  if (!submitButton || !status) return;

  submitButton.disabled = false;

  const clearFallbackBox = () => {
    const existing = form.querySelector('#cv-enquiry-fallback');
    if (existing) existing.remove();
  };

  const showClipboardFallback = (formattedEmail) => {
    clearFallbackBox();
    const wrapper = document.createElement('div');
    wrapper.id = 'cv-enquiry-fallback';
    wrapper.style.width = '100%';
    wrapper.style.maxWidth = '34rem';
    wrapper.style.display = 'grid';
    wrapper.style.gap = '0.45rem';

    const label = document.createElement('label');
    label.htmlFor = 'cv-enquiry-fallback-text';
    label.textContent = 'Copy your complete enquiry below (Ctrl+C / Cmd+C):';
    label.style.fontSize = '0.76rem';
    label.style.color = 'var(--color-text-muted)';

    const box = document.createElement('textarea');
    box.id = 'cv-enquiry-fallback-text';
    box.readOnly = true;
    box.rows = 8;
    box.value = formattedEmail;
    box.style.width = '100%';
    box.style.border = '1px solid rgba(255, 255, 255, 0.13)';
    box.style.borderRadius = '0.5rem';
    box.style.padding = '0.75rem 0.85rem';
    box.style.background = 'rgba(8, 8, 8, 0.72)';
    box.style.color = 'var(--color-text)';
    box.style.font = 'inherit';
    box.style.fontSize = '0.82rem';
    box.style.lineHeight = '1.5';

    wrapper.append(label, box);
    status.insertAdjacentElement('afterend', wrapper);
    box.focus();
    box.select();
  };

  const setStatus = (message, state, options = {}) => {
    const { mailtoHref = '', formattedEmail = '' } = options;
    clearFallbackBox();
    status.replaceChildren();
    status.append(document.createTextNode(message));

    if (mailtoHref) {
      const link = document.createElement('a');
      link.href = mailtoHref;
      link.textContent = CONTACT_EMAIL;
      link.style.textDecoration = 'underline';
      link.style.fontWeight = '600';
      status.append(link, document.createTextNode('.'));
    }

    if (formattedEmail) {
      const actions = document.createElement('span');
      actions.style.display = 'flex';
      actions.style.flexWrap = 'wrap';
      actions.style.alignItems = 'center';
      actions.style.gap = '0.6rem';
      actions.style.marginTop = '0.55rem';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.id = 'cv-copy-enquiry';
      copyBtn.className = 'button button--small button--outline';
      copyBtn.textContent = 'Copy Enquiry Email';

      const copyNote = document.createElement('span');
      copyNote.id = 'cv-copy-note';
      copyNote.style.color = 'var(--color-text-muted)';

      copyBtn.addEventListener('click', async () => {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(formattedEmail);
            clearFallbackBox();
            copyNote.textContent = 'Complete enquiry copied. Paste it into an email to complete your request.';
            copyNote.style.color = 'var(--color-accent-cyan)';
            return;
          } catch {
            // Fall through to manual selection fallback.
          }
        }
        copyNote.textContent = 'Automatic clipboard access is unavailable. Copy the selected enquiry below.';
        copyNote.style.color = '#ffaaaa';
        showClipboardFallback(formattedEmail);
      });

      actions.append(copyBtn, copyNote);
      status.append(actions);
    }

    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  };

  const clearFieldErrors = () => {
    form.querySelectorAll('[data-field-error-for]').forEach((error) => {
      error.textContent = '';
      error.hidden = true;
      const field = form.elements.namedItem(error.getAttribute('data-field-error-for'));
      if (field) field.removeAttribute('aria-invalid');
    });
  };

  const showFieldErrors = (errors) => {
    const allowedFields = ['fullName', 'email', 'company', 'jobTitle', 'reason'];
    let firstInvalidField = null;
    allowedFields.forEach((fieldName) => {
      const message = errors && typeof errors[fieldName] === 'string' ? errors[fieldName] : '';
      if (!message) return;
      const field = form.elements.namedItem(fieldName);
      const error = form.querySelector('[data-field-error-for="' + fieldName + '"]');
      if (!field || !error) return;
      field.setAttribute('aria-invalid', 'true');
      error.textContent = message;
      error.hidden = false;
      if (!firstInvalidField) firstInvalidField = field;
    });
    firstInvalidField?.focus();
  };

  const cleanSingleLine = (value, maxLength) => {
    if (typeof value !== 'string') return '';
    const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
    return cleaned && Array.from(cleaned).length <= maxLength ? cleaned : '';
  };

  const cleanMultiline = (value, maxLength) => {
    if (typeof value !== 'string') return '';
    const cleaned = value
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
    return cleaned && Array.from(cleaned).length <= maxLength ? cleaned : '';
  };

  const isValidEmail = (value) => {
    if (typeof value !== 'string') return false;
    const email = value.trim();
    if (!email || email.length > 254 || !/^[\x21-\x7E]+$/.test(email)) return false;
    const atIndex = email.indexOf('@');
    if (atIndex < 1 || atIndex !== email.lastIndexOf('@')) return false;
    const local = email.slice(0, atIndex);
    const domain = email.slice(atIndex + 1).toLowerCase();
    if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
    const labels = domain.split('.');
    if (
      domain.length > 253 ||
      labels.length < 2 ||
      labels.some((label) => !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
      labels[labels.length - 1].length < 2
    ) {
      return false;
    }
    return true;
  };

  form.querySelectorAll('input:not([type="hidden"]), textarea').forEach((field) => {
    field.addEventListener('input', () => {
      const error = form.querySelector('[data-field-error-for="' + field.name + '"]');
      field.removeAttribute('aria-invalid');
      if (error) { error.textContent = ''; error.hidden = true; }
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFieldErrors();

    const formData = new FormData(form);
    const fullName = cleanSingleLine(formData.get('fullName'), 120);
    const rawEmail = typeof formData.get('email') === 'string' ? formData.get('email').trim() : '';
    const company = cleanSingleLine(formData.get('company'), 160);
    const jobTitle = cleanSingleLine(formData.get('jobTitle'), 160);
    const reason = cleanMultiline(formData.get('reason'), 2000);

    const errors = {};
    if (!fullName) errors.fullName = 'Enter your full name (up to 120 characters).';
    if (!isValidEmail(rawEmail)) errors.email = 'Enter a valid email address (up to 254 characters).';
    if (!company) errors.company = 'Enter your company (up to 160 characters).';
    if (!jobTitle) errors.jobTitle = 'Enter your job title or designation (up to 160 characters).';
    if (!reason) errors.reason = 'Please add a few details about your enquiry (up to 2,000 characters).';

    if (Object.keys(errors).length) {
      showFieldErrors(errors);
      setStatus('Please complete the highlighted fields to prepare your email enquiry.', 'error');
      return;
    }

    const body = [
      'Hello Akhil,',
      '',
      'I would like to request access to your CV via Arété.',
      '',
      `Full name: ${fullName}`,
      `Professional email: ${rawEmail}`,
      `Company: ${company}`,
      `Job title or designation: ${jobTitle}`,
      '',
      'Enquiry details:',
      reason
    ].join('\n');

    const formattedEmail = [
      `To: ${CONTACT_EMAIL}`,
      `Subject: ${EMAIL_SUBJECT}`,
      '',
      body
    ].join('\n');

    const baseMailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(EMAIL_SUBJECT)}`;
    const fullMailtoUrl = `${baseMailtoUrl}&body=${encodeURIComponent(body)}`;

    if (fullMailtoUrl.length > MAX_MAILTO_URL_LENGTH) {
      setStatus(
        'Your enquiry is too long for automatic mailto pre-filling, so nothing was truncated. Copy the complete enquiry below and send it to ',
        'success',
        { mailtoHref: baseMailtoUrl, formattedEmail }
      );
      return;
    }

    try {
      window.location.href = fullMailtoUrl;
      setStatus(
        'Your email application should open with a pre-filled enquiry draft—please send that email to complete your request. If nothing opened, use Copy Enquiry Email or email ',
        'success',
        { mailtoHref: fullMailtoUrl, formattedEmail }
      );
    } catch {
      setStatus(
        'Your browser could not open an email application automatically. Use Copy Enquiry Email or send your enquiry to ',
        'error',
        { mailtoHref: baseMailtoUrl, formattedEmail }
      );
    }
  });
})();