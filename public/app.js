import { properties, project, services } from './catalog.mjs';

const company = 'MRN Premier Realty & Construction';
const adviceLabel = 'Get Expert Advice';
const mainNavigation = [
  ['#properties/sale', 'Properties'],
  ['#services', 'Services'],
  ['#projects', 'Projects'],
];
const navigationLinks = mainNavigation.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');
const markets = { sale: 'For sale', lease: 'For lease' };
const types = { all: 'All property types', house: 'House', condo: 'Condominium', commercial: 'Commercial' };
const app = document.querySelector('#app');

const arrow = '<span class="arrow" aria-hidden="true"></span>';
const mobileNavigationLinks = mainNavigation.map(([href, label]) =>
  `<a class="mobile-nav__link" href="${href}"><span class="editorial">${label}</span>${arrow}</a>`).join('');
// Tabler map-pin outline. See NOTICE.txt for the MIT license.
const pin = `<svg class="pin" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
  <path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0" />
</svg>`;

function picture(item, options = {}) {
  const { className = '', eager = false } = options;
  return `<img class="${className}" src="media/${escapeText(item.image)}" alt="${escapeText(item.alt)}"${eager ? '' : ' loading="lazy"'}>`;
}

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function action(href, label, variant = '') {
  return `<a class="button ${variant}" href="${href}">${label}${arrow}</a>`;
}

function listingUrl(market, type = 'all') {
  return `#properties/${market}${type === 'all' ? '' : `?type=${type}`}`;
}

function detailUrl(item, type = 'all') {
  return `#property/${item.id}${type === 'all' ? '' : `?type=${type}`}`;
}

function brand() {
  return `<a class="brand" href="#home" aria-label="${company}, home">
    <span class="brand-name"><span class="brand-initials">MRN</span> Premier</span>
    <span class="brand-description">Realty &amp; Construction</span>
  </a>`;
}

function siteHeader(isHome) {
  return `<header class="site-header${isHome ? ' site-header--home' : ''}">
    <div class="frame header-content">
      ${brand()}
      <nav class="desktop-nav" aria-label="Main">${navigationLinks}</nav>
      <a class="header-contact" href="#inquiry">${adviceLabel}</a>
      <details class="mobile-menu">
        <summary>
          <span class="menu-open-label">Menu</span><span class="menu-close-label">Close</span>
          <span class="menu-icon" aria-hidden="true"></span>
        </summary>
        <nav class="mobile-nav" aria-label="Main">
          ${mobileNavigationLinks}
          <a class="mobile-nav__contact" href="#inquiry"><span class="editorial">${adviceLabel}</span>${arrow}</a>
        </nav>
      </details>
    </div>
  </header>`;
}

function siteFooter() {
  return `<footer class="site-footer"><div class="frame footer-content">
    <div>${brand()}<p>Building Dreams. Delivering Excellence.</p></div>
    <nav aria-label="Footer">${navigationLinks}<a href="#inquiry">Contact</a></nav>
    <p class="footer-note">Photographs are illustrative. Sample listings and projects are labeled.</p>
  </div></footer>`;
}

function propertyCard(item, type = 'all', heading = 'h2') {
  return `<article class="property-card">
    <a class="property-link" href="${detailUrl(item, type)}">
      <div class="media-frame">${picture(item, { className: 'listing-photo' })}</div>
      <div class="card-body">
        <div class="card-meta"><span>${markets[item.market]}</span>${item.sample ? '<span>Sample listing</span>' : ''}</div>
        <${heading} class="card-title"><span>${escapeText(item.title)}</span>${arrow}</${heading}>
        <p class="card-type">${types[item.type]}</p>
      </div>
    </a>
  </article>`;
}

function homePage() {
  const heroPhoto = { image: 'hero.webp', alt: 'Modern house with a timber and masonry facade' };
  return `<section class="photo-panel home-hero">
    ${picture(heroPhoto, { className: 'panel-image', eager: true })}
    <div class="frame home-hero__content">
      <h1 tabindex="-1"><span>Building Dreams.</span> <span class="editorial">Delivering Excellence.</span></h1>
      <div class="home-hero__support">
        <p>Your trusted partner in property acquisition, leasing, construction, and renovation services.</p>
        <a class="text-link" href="#inquiry">${adviceLabel} ${arrow}</a>
      </div>
    </div>
  </section>
  <nav class="frame entry-panel" aria-label="Buy, lease or build">
    <a href="#properties/sale"><span class="entry-title editorial">Buy</span><span>Properties for sale</span>${arrow}</a>
    <a href="#properties/lease"><span class="entry-title editorial">Lease</span><span>Spaces for lease</span>${arrow}</a>
    <a href="#services"><span class="entry-title editorial">Build</span><span>Construction and renovation</span>${arrow}</a>
  </nav>
  <section class="frame home-featured" aria-labelledby="featured-heading">
    <div class="section-heading"><h2 id="featured-heading" class="editorial">Featured properties</h2><a class="text-link" href="#properties/sale">Browse properties ${arrow}</a></div>
    <div class="property-grid">${properties.filter(item => item.featured).map(item => propertyCard(item, 'all', 'h3')).join('')}</div>
  </section>
  <section class="home-project" aria-labelledby="home-project-heading">
    <div class="frame home-project__layout">
      <div class="home-project__copy">
        <h2 id="home-project-heading" class="editorial">From plans to built spaces.</h2>
        <p>Explore construction and renovation.</p>
        <a class="text-link" href="#project/${project.id}">View project ${arrow}</a>
      </div>
      <figure>
        ${picture(project)}
        <figcaption>Illustrative project photography</figcaption>
      </figure>
    </div>
  </section>`;
}

function browsePage(market, type) {
  const tabs = Object.entries(markets).map(([key, label]) =>
    `<a href="${listingUrl(key)}"${key === market ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const choices = Object.entries(types).map(([key, label]) =>
    `<option value="${key}"${key === type ? ' selected' : ''}>${label}</option>`).join('');

  return `<section class="frame browse-page" data-market="${market}">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#home">Home</a><span aria-hidden="true">/</span><span>Properties</span></nav>
    <div class="browse-intro">
      <h1 tabindex="-1">Properties <span class="editorial">${markets[market].toLowerCase()}</span></h1>
      <p>Sample listings with illustrative photography.</p>
    </div>
    <div class="browse-toolbar">
      <nav class="market-nav" aria-label="Property listing type">${tabs}</nav>
      <label class="filter-label" for="property-type">Property type</label>
      <select id="property-type">${choices}</select>
    </div>
    <p id="results-count" class="results-count" role="status" aria-live="polite"></p>
    <div id="property-results" class="property-grid"></div>
  </section>`;
}

function showResults(market, type) {
  const matches = properties.filter(item => item.market === market && (type === 'all' || item.type === type));
  document.querySelector('#results-count').textContent = `${matches.length} ${matches.length === 1 ? 'property' : 'properties'}`;
  document.querySelector('#property-results').innerHTML = matches.length
    ? matches.map(item => propertyCard(item, type)).join('')
    : `<div class="empty-results"><h2>No properties match this filter.</h2>
        <button type="button" class="text-link" id="clear-filter">Show all property types ${arrow}</button></div>`;
}

function propertyDetail(item, type) {
  const query = type === 'all' ? '' : `?type=${type}`;
  const priceLabel = item.market === 'sale' ? 'Asking price' : 'Lease rate';
  return `<section class="frame detail-page">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#home">Home</a><span aria-hidden="true">/</span><a href="${listingUrl(item.market, type)}">${markets[item.market]}</a></nav>
    <div class="detail-layout">
      <div class="detail-title"><p class="item-label">${markets[item.market]}${item.sample ? ' · Sample listing' : ''}</p><h1 class="editorial" tabindex="-1">${escapeText(item.title)}</h1></div>
      <figure class="detail-photo">${picture(item, { eager: true })}<figcaption>Illustrative photography</figcaption></figure>
      <div class="detail-specs">
        <h2>Property details</h2>
        <dl class="facts">
          <div><dt>Property type</dt><dd>${types[item.type]}</dd></div>
          <div><dt>${priceLabel}</dt><dd>${escapeText(item.price || 'On inquiry')}</dd></div>
          <div><dt>${pin} Location</dt><dd>${escapeText(item.location || 'On inquiry')}</dd></div>
          <div><dt>Floor area</dt><dd>${escapeText(item.area || 'On inquiry')}</dd></div>
        </dl>
        ${action(`#inquiry/property/${item.id}${query}`, 'Inquire about this property')}
      </div>
    </div>
  </section>`;
}

function servicesPage() {
  const exterior = { image: 'services-construction.webp', alt: 'Exposed concrete floors and formwork on a building under construction' };
  const interior = { image: 'services-interior.webp', alt: 'A finished sitting room framed by a hallway and doorway' };

  return `<section class="frame photo-panel services-hero">
    ${picture(exterior, { className: 'panel-image', eager: true })}
    <div class="frame hero-content">
      <h1 tabindex="-1">Construction <span class="editorial">&amp; renovation</span></h1>
      <a class="text-link" href="#projects">View projects ${arrow}</a>
    </div>
  </section>
  <div class="frame service-spread">
    <div class="service-offerings">
      ${services.map(service => `<section class="service-offering" aria-labelledby="${service.id}-heading">
        <h2 id="${service.id}-heading" class="editorial">${service.title}</h2>
        <p>${service.description}</p>
        ${action(`#inquiry/service/${service.id}`, `Discuss ${service.title.toLowerCase()}`)}
      </section>`).join('')}
    </div>
    <figure class="service-photo">
      ${picture(interior)}<figcaption>Illustrative interior photography</figcaption>
    </figure>
  </div>`;
}

function projectsPage() {
  return `<section class="frame projects-page">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#home">Home</a><span aria-hidden="true">/</span><span aria-current="page">Projects</span></nav>
    <div class="section-heading projects-heading">
      <h1 tabindex="-1">Projects</h1>
      <a class="text-link" href="#services">Explore construction and renovation ${arrow}</a>
    </div>
    <a class="project-feature" href="#project/${project.id}" aria-labelledby="project-feature-title"${project.sample ? ' aria-describedby="project-feature-label"' : ''}>
      ${picture(project, { className: 'project-feature-photo', eager: true })}
      <div class="project-feature-caption">
        ${project.sample ? '<p id="project-feature-label">Sample project</p>' : ''}
        <h2 id="project-feature-title" class="card-title"><span>${escapeText(project.title)}</span>${arrow}</h2>
        <p class="project-feature-credit">Illustrative photography</p>
      </div>
    </a>
  </section>`;
}

function projectDetail() {
  return `<section class="frame photo-panel project-hero">
    ${picture(project, { className: 'panel-image', eager: true })}
    <div class="frame hero-content">
      <h1 tabindex="-1" class="editorial">${escapeText(project.title)}</h1>
      <p>Illustrative project photography</p>
      ${action(`#inquiry/project/${project.id}`, 'Discuss your project', 'button--light')}
    </div>
  </section>
  <section class="frame project-overview">
    <nav class="crumb project-breadcrumb" aria-label="Breadcrumb"><a href="#projects">All projects</a></nav>
    <div><h2>Project overview</h2><p>${escapeText(project.description ?? 'Sample project. Scope and location are pending confirmation.')}</p></div>
    <dl class="facts">
      <div><dt>Service</dt><dd>${escapeText(project.service || 'Construction')}</dd></div>
      <div><dt>Project scope</dt><dd>${escapeText(project.scope || 'On inquiry')}</dd></div>
      <div><dt>${pin} Location</dt><dd>${escapeText(project.location || 'On inquiry')}</dd></div>
    </dl>
  </section>`;
}

function field(name, label, { type = 'text', optional = false, wide = false, limit, autocomplete } = {}) {
  const emailPattern = type === 'email' ? ' pattern="[^\\s@]+@[^\\s@]+\\.[^\\s@]+"' : '';
  const input = type === 'textarea'
    ? `<textarea id="${name}" name="${name}" rows="5" maxlength="${limit}" required></textarea>`
    : `<input id="${name}" name="${name}" type="${type}" maxlength="${limit}" autocomplete="${autocomplete}"${emailPattern}${optional ? '' : ' required'}>`;
  return `<div class="field${wide ? ' field--wide' : ''}">
    <label for="${name}">${label}</label>${input}<p class="field-error" id="${name}-error" hidden></p>
  </div>`;
}

function inquiryDetails(kind, item, type) {
  if (kind === 'property') {
    return {
      kind, item, title: 'Inquire about this property', context: 'Property inquiry',
      back: detailUrl(item, type), backLabel: 'Back to property', submitLabel: 'Send inquiry',
      afterSubmit: listingUrl(item.market, type), afterSubmitLabel: 'Back to properties',
    };
  }
  if (kind === 'project') {
    return {
      kind, item, title: 'Discuss your project', context: 'Project consultation',
      back: `#project/${item.id}`, backLabel: 'Back to project',
    };
  }
  if (kind === 'service') {
    return {
      kind, item, title: `Discuss ${item.title.toLowerCase()}`, context: 'Service consultation',
      back: '#services', backLabel: 'Back to services',
    };
  }
  return { title: adviceLabel, back: '#home', backLabel: 'Back to home' };
}

function inquiryPage({ kind, item, title, context, back, backLabel, submitLabel = adviceLabel }) {
  return `<section class="frame inquiry-page">
    <nav class="crumb" aria-label="Breadcrumb"><a href="${back}">${backLabel}</a></nav>
    <h1 tabindex="-1">${title}</h1>
    <p class="inquiry-note" id="inquiry-note">Tell us what you’re looking for and how we can reach you.</p>
    <div class="inquiry-layout">
      ${item ? `<aside class="selection" aria-label="Selected ${kind}">
        ${item.image ? `<figure>${picture(item)}<figcaption>Illustrative photography</figcaption></figure>` : ''}
        <div class="selection-label"><p>${context}</p><p class="editorial">${escapeText(item.title)}</p></div>
      </aside>` : ''}
      <form class="inquiry-form" id="inquiry-form" action="/api/inquiries" method="post" novalidate aria-describedby="inquiry-note">
        <fieldset class="form-grid">
          ${field('name', 'Name', { limit: 100, autocomplete: 'name' })}
          ${field('email', 'Email', { type: 'email', limit: 254, autocomplete: 'email' })}
          ${field('phone', 'Phone (optional)', { type: 'tel', optional: true, limit: 40, autocomplete: 'tel' })}
          ${field('message', 'Your message', { type: 'textarea', wide: true, limit: 4000 })}
          <div hidden><label for="website">Leave this field blank</label><input id="website" name="website" autocomplete="off" tabindex="-1"></div>
        </fieldset>
        <button type="submit" class="button">${submitLabel}${arrow}</button>
        <p class="form-status" role="status"></p>
      </form>
    </div>
  </section>`;
}

function showConfirmation(form, delivery, back, backLabel) {
  const local = delivery === 'local';
  form.innerHTML = `<div class="confirmation" role="status">
    <h2 tabindex="-1">${local ? 'Test inquiry saved' : 'Thank you for your inquiry'}</h2>
    <p>${local ? 'Your inquiry was saved to the local test inbox.' : 'Your inquiry was submitted. MRN Premier can follow up using your contact details.'}</p>
    ${action(back, backLabel)}
  </div>`;
  form.querySelector('h2').focus();
}

function bindInquiry({ kind = 'general', item, back, backLabel, afterSubmit = back, afterSubmitLabel = backLabel }) {
  const form = document.querySelector('#inquiry-form');
  const fieldset = form.querySelector('fieldset');
  const submit = form.querySelector('button');
  const label = submit.firstChild;
  const idleLabel = label.textContent;
  const status = form.querySelector('.form-status');
  const messages = { name: 'Enter your name.', email: 'Enter a valid email address.', message: 'Enter your message.' };
  const fields = Object.keys(messages).map(name => form.elements.namedItem(name));
  let lastAttempt;

  function setError(input, message) {
    const error = document.querySelector(`#${input.id}-error`);
    error.textContent = message;
    error.hidden = !message;
    if (!message) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    } else {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    }
  }

  function validate(input) {
    const valid = Boolean(input.value.trim()) && input.validity.valid;
    setError(input, valid ? '' : (messages[input.name] || 'Check this field.'));
    return valid;
  }

  form.addEventListener('input', event => {
    if (event.target.getAttribute('aria-invalid') !== 'true') return;
    if (event.target.name === 'phone') setError(event.target, '');
    else validate(event.target);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    status.textContent = '';
    const invalid = fields.filter(input => !validate(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    const payload = JSON.stringify({ ...values, kind, reference: item?.id ?? '' });
    let fieldToFocus;
    submit.disabled = fieldset.disabled = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending…';
    try {
      if (lastAttempt?.payload !== payload) lastAttempt = { payload, key: crypto.randomUUID() };
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': lastAttempt.key },
        body: payload,
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!form.isConnected) return;
      if (response.ok && (result.delivery === 'local' || result.delivery === 'email')) {
        showConfirmation(form, result.delivery, afterSubmit, afterSubmitLabel);
        return;
      }
      status.textContent = result.message || 'We couldn’t confirm receipt. Please try again.';
      if (response.status === 409) lastAttempt = undefined;
      for (const name of ['name', 'email', 'phone', 'message']) {
        if (typeof result.errors?.[name] !== 'string') continue;
        const input = form.elements.namedItem(name);
        setError(input, result.errors[name]);
        fieldToFocus ??= input;
      }
    } catch {
      if (form.isConnected) status.textContent = 'We couldn’t confirm receipt. Your details are still here so you can try again.';
    } finally {
      submit.disabled = fieldset.disabled = false;
      form.removeAttribute('aria-busy');
      label.textContent = idleLabel;
      if (fieldToFocus) fieldToFocus.focus();
      else if (submit.isConnected && document.activeElement === document.body) submit.focus();
    }
  });
}

function bindBrowse(market, initialType) {
  const selector = document.querySelector('#property-type');

  function filter(type) {
    const url = listingUrl(market, type);
    // Keep the current browse state in browser history when the visitor opens a listing.
    history.replaceState(null, '', url);
    showResults(market, type);
  }

  selector.addEventListener('change', () => filter(selector.value));
  document.querySelector('#property-results').addEventListener('click', event => {
    if (!event.target.closest('#clear-filter')) return;
    selector.value = 'all';
    filter('all');
    selector.focus();
  });
  showResults(market, initialType);
}

function notFound() {
  return `<section class="frame missing-page"><h1 tabindex="-1">Page unavailable</h1>
    ${action('#properties/sale', 'Browse properties')}</section>`;
}

function render(focusHeading = false) {
  const [path, query = ''] = window.location.hash.slice(1).split('?');
  const [section, segment, id, extra] = path.split('/');
  const requestedType = new URLSearchParams(query).get('type') ?? 'all';
  const type = Object.hasOwn(types, requestedType) ? requestedType : 'all';
  const property = properties.find(item => item.id === (section === 'inquiry' ? id : segment));
  const isHome = (!section || section === 'home') && !segment;

  let title = company;
  let markup = notFound();
  let ready;

  if (isHome) {
    markup = homePage();
  } else if (section === 'properties' && Object.hasOwn(markets, segment) && !id) {
    title = `Properties ${markets[segment].toLowerCase()}`;
    markup = browsePage(segment, type);
    ready = () => bindBrowse(segment, type);
  } else if (section === 'property' && property && !id) {
    title = property.title;
    markup = propertyDetail(property, type);
  } else if (section === 'services' && !segment) {
    title = 'Construction and renovation';
    markup = servicesPage();
  } else if (section === 'projects' && !segment) {
    title = 'Projects';
    markup = projectsPage();
  } else if (section === 'project' && segment === project.id && !id) {
    title = project.title;
    markup = projectDetail();
  } else if (section === 'inquiry' && !extra) {
    let item;
    if (segment === 'project' && id === project.id) item = project;
    if (segment === 'property') item = property;
    if (segment === 'service') item = services.find(service => service.id === id);

    if (item || (!segment && !id)) {
      const inquiry = inquiryDetails(segment, item, type);
      title = 'Inquiry';
      markup = inquiryPage(inquiry);
      ready = () => bindInquiry(inquiry);
    }
  }

  document.title = title === company ? company : `${title} | MRN Premier`;
  const routeClass = focusHeading && !isHome ? ' class="route-enter"' : '';
  app.innerHTML = `${siteHeader(isHome)}<main id="main-content" tabindex="-1"${routeClass}>${markup}</main>${siteFooter()}`;
  ready?.();

  if (focusHeading) {
    window.scrollTo(0, 0);
    document.querySelector('h1').focus({ preventScroll: true });
  }
}

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main-content').focus();
});
document.addEventListener('click', event => {
  const menu = app.querySelector('.mobile-menu[open]');
  if (!menu) return;

  const link = event.target.closest('.mobile-nav a');
  if (link || !menu.contains(event.target)) menu.open = false;
  if (link?.hash === window.location.hash) menu.querySelector('summary').focus();
});
app.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = event.target.closest('.mobile-menu[open]');
  if (!menu) return;

  event.preventDefault();
  menu.open = false;
  menu.querySelector('summary').focus();
});
app.addEventListener('focusout', event => {
  const menu = event.target.closest('.mobile-menu[open]');
  if (menu && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
});
window.addEventListener('hashchange', () => render(true));
render();
