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