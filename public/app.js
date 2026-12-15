import { properties, project, services } from './catalog.mjs';
import { bindPropertyFilter } from './property-filter.js';

const company = 'MRN Premier Realty & Construction';
const adviceLabel = 'Get Expert Advice';
const mainNavigation = [
  ['#home', 'Home'],
  ['#properties/sale', 'Buy'],
  ['#properties/lease', 'Lease'],
  ['#services', 'Build'],
  ['#projects', 'Projects'],
];
const markets = { sale: 'For sale', lease: 'For lease' };
const types = { all: 'All types', house: 'House', condo: 'Condominium', commercial: 'Commercial' };
const app = document.querySelector('#app');

const arrow = '<span class="arrow" aria-hidden="true"></span>';
const elevation = '<img class="elevation" src="media/elevation.svg" alt="">';

// The same silhouettes identify each path from the home page to its inquiry.
const symbols = {
  '#home': '<path d="M3 29h26M6 29V13a10 10 0 0 1 20 0v16M10 29V13a6 6 0 0 1 12 0v16M10 14h12m-4 7h1"/>',
  '#properties/sale': '<path d="M2 15 16 3l14 12M5 12.5V28h22V12.5M13 28V17h6v11M22 8V5h4v6"/>',
  '#properties/lease': '<path d="M15 16a8.5 8.5 0 1 1 4 3.7L16 23h-4v4H8v2H3v-5Z"/><circle cx="23" cy="9" r="2.3"/>',
  '#services': '<circle cx="16" cy="8" r="3.5"/><path d="M16 1.5v3m-2.2 6.3L5 28.5M18.2 10.8 27 28.5M4 16a15 15 0 0 0 24 0M16 19v6"/>',
  '#projects': '<path d="M2 28h28M5 28V11l10-5v22m0-15 7-4v19m0-12 5-2v14M10 13v2m0 4v2m9-6v2m0 4v2"/>',
  '#inquiry': '<rect x="3" y="6" width="26" height="20" rx="1"/><path d="m4 8 12 10L28 8"/>',
};

function sectionMark(href) {
  if (!Object.hasOwn(symbols, href)) return '';
  return `<svg class="section-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbols[href]}</svg>`;
}

function navigationLinks(active, mobile = false) {
  return mainNavigation.map(([href, label]) => {
    const current = href === active ? ' aria-current="location"' : '';
    const mark = mobile || (current && href !== '#home') ? sectionMark(href) : '';
    const content = mobile ? `<span class="editorial">${label}</span>${arrow}` : label;
    return `<a href="${href}"${mobile ? ' class="mobile-nav__link"' : ''}${current}>${mark}${content}</a>`;
  }).join('');
}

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

function inquiryUrl(kind, item, type = 'all') {
  return `#inquiry/${kind}/${item.id}${type === 'all' ? '' : `?type=${type}`}`;
}

function brand() {
  return `<a class="brand" href="#home" aria-label="${company}, home">
    <span class="brand-name"><span class="brand-initials">MRN</span> Premier</span>
    <span class="brand-description">Realty &amp; Construction</span>
  </a>`;
}

function siteHeader(active, contact) {
  const isHome = active === '#home';
  return `<header class="site-header${isHome ? ' site-header--home' : ''}">
    <div class="frame header-content">
      ${brand()}
      <nav class="desktop-nav" aria-label="Main">${navigationLinks(active)}</nav>
      ${contact ? `<a class="header-contact" href="${contact}">${adviceLabel}</a>` : ''}
      <details class="mobile-menu">
        <summary>
          <span class="menu-open-label">Menu</span><span class="menu-close-label">Close</span>
          <span class="menu-icon" aria-hidden="true"></span>
        </summary>
        <nav class="mobile-nav" aria-label="Main">
          ${navigationLinks(active, true)}
          ${contact ? `<a class="mobile-nav__contact" href="${contact}"><span class="editorial">${adviceLabel}</span>${arrow}</a>` : ''}
        </nav>
      </details>
    </div>
  </header>`;
}

function siteFooter(active, contact) {
  return `<footer class="site-footer"><div class="frame footer-content">
    <div>${brand()}<p>Building Dreams. Delivering Excellence.</p></div>
    <nav aria-label="Footer">${navigationLinks(active)}${contact ? `<a href="${contact}">${adviceLabel}</a>` : ''}</nav>
    <p class="footer-note">Photographs are illustrative. Sample listings and projects are labeled.</p>
  </div></footer>`;
}

function pagePath(active, current, { back, backLabel, parent } = {}) {
  const section = mainNavigation.find(([href]) => href === active);
  const mark = sectionMark(active || '#inquiry');
  const links = [['#home', 'Home']];
  if (section && current !== section[1]) links.push(section);
  if (parent) links.push(parent);
  return `<div class="frame page-path">
    <nav class="crumb" aria-label="Breadcrumb">
      ${links.map(([href, label]) => `<a href="${href}">${escapeText(label)}</a>`).join('')}
      <span aria-current="page">${!back ? mark : ''}${escapeText(current)}</span>
    </nav>
    ${back ? `<a class="back-link" href="${back}" data-return>${arrow}${backLabel}</a>
      <span class="mobile-location">${mark}${section?.[1] ?? 'Inquiry'}</span>` : ''}
  </div>`;
}

function listingFacts(item) {
  const priceLabel = item.market === 'sale' ? 'Asking price' : 'Lease rate';
  if (!item.location && !item.area && !item.price) {
    return `<p class="listing-facts">Location, floor area and pricing ${item.sample ? 'pending' : 'on request'}</p>`;
  }
  return `<dl class="listing-facts">
    <div><dt>Location</dt><dd>${pin}${escapeText(item.location || 'Location on request')}</dd></div>
    <div><dt>Floor area</dt><dd>${escapeText(item.area || 'Size on request')}</dd></div>
    <div><dt>${priceLabel}</dt><dd>${escapeText(item.price || 'Price on request')}</dd></div>
  </dl>`;
}

function propertyCard(item, type = 'all', featured = false) {
  const heading = featured ? 'h3' : 'h2';
  const caption = featured ? `${sectionMark(listingUrl(item.market))}${markets[item.market]} · ${types[item.type]}` : types[item.type];
  return `<article class="property-card">
    <a class="property-link" href="${detailUrl(item, type)}">
      <div class="media-frame">${picture(item, { className: 'listing-photo' })}</div>
      <div class="card-body">
        <div class="card-meta"><span>${caption}</span>${item.sample ? '<span>Sample listing</span>' : ''}</div>
        <${heading} class="card-title"><span>${escapeText(item.title)}</span>${arrow}</${heading}>
        ${listingFacts(item)}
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
        <p>Find a home to buy or lease, or plan a new build or renovation.</p>
        <a class="text-link" href="#inquiry">${adviceLabel} ${arrow}</a>
      </div>
    </div>
  </section>
  <nav class="frame entry-panel" aria-label="Buy, lease or build">
    <a href="#properties/sale">${sectionMark('#properties/sale')}<span class="entry-title editorial">Buy</span><span>Properties for sale</span>${arrow}</a>
    <a href="#properties/lease">${sectionMark('#properties/lease')}<span class="entry-title editorial">Lease</span><span>Properties for lease</span>${arrow}</a>
    <a href="#services">${sectionMark('#services')}<span class="entry-title editorial">Build</span><span>Construction &amp; renovation</span>${arrow}</a>
  </nav>
  <section class="frame home-featured" aria-labelledby="featured-heading">
    <h2 id="featured-heading" class="editorial">Featured properties</h2>
    <div class="property-grid">${properties.filter(item => item.featured).map(item => propertyCard(item, 'all', true)).join('')}</div>
  </section>
  <section class="home-project" aria-labelledby="home-project-heading">
    <div class="frame home-project__layout">
      <div class="home-project__copy">
        <h2 id="home-project-heading" class="editorial">From plans to built spaces.</h2>
        <p>Explore construction and renovation.</p>
        <a class="text-link" href="#project/${project.id}">${sectionMark('#projects')}View project ${arrow}</a>
      </div>
      <figure>
        ${picture(project)}
        <figcaption>Illustrative project photography</figcaption>
      </figure>
    </div>
  </section>`;
}

function matchingProperties(market, type = 'all') {
  return properties.filter(item => item.market === market && (type === 'all' || item.type === type));
}

function browsePage(market, type) {
  const tabs = Object.entries(markets).map(([key, label]) =>
    `<a href="${listingUrl(key, type)}"${key === market ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const choices = Object.entries(types).map(([key, label]) => {
    const count = matchingProperties(market, key).length;
    const unavailable = !count && key !== 'all';
    return `<li class="filter-option" id="type-${key}" role="option" data-type="${key}"
      aria-selected="${key === type}"${unavailable ? ' aria-disabled="true"' : ''}>
      <span>${label} <span class="filter-count">(${count})</span></span></li>`;
  }).join('');

  return `<section class="frame browse-page" data-market="${market}">
    <div class="browse-intro">
      <h1 tabindex="-1">Properties <span class="editorial">${markets[market].toLowerCase()}</span></h1>
      <p id="results-count" class="results-count" role="status" aria-live="polite"></p>
    </div>
    <div class="browse-toolbar">
      <nav class="market-nav" aria-label="Property listing type">${tabs}</nav>
      <label class="filter-label" id="property-type-label" for="property-type">Property type</label>
      <div class="property-filter">
        <button id="property-type" class="filter-toggle" type="button" role="combobox"
          aria-labelledby="property-type-label" aria-expanded="false" aria-controls="property-options"
          aria-haspopup="listbox"></button>
        <ul class="filter-list" role="listbox" aria-labelledby="property-type-label" id="property-options" hidden>${choices}</ul>
      </div>
    </div>
    <div id="property-results" class="property-grid"></div>
  </section>`;
}

function showResults(market, type) {
  const matches = matchingProperties(market, type);
  document.querySelector('#results-count').textContent = `${matches.length} ${matches.length === 1 ? 'property' : 'properties'}`;
  document.querySelector('#property-results').innerHTML = matches.length
    ? matches.map(item => propertyCard(item, type)).join('')
    : `<div class="empty-results"><h2>No properties match this filter.</h2>
        <button type="button" class="text-link" id="clear-filter">Show all property types ${arrow}</button></div>`;
}

function propertyDetail(item, type) {
  const priceLabel = item.market === 'sale' ? 'Asking price' : 'Lease rate';
  const hasDetails = item.price || item.location || item.area;
  return `<section class="frame detail-page" data-market="${item.market}">
    <div class="detail-layout">
      <div class="detail-title"><h1 class="editorial" tabindex="-1">${escapeText(item.title)}</h1>
        <p class="item-label">${markets[item.market]}${item.sample ? ' · Sample listing' : ''}</p></div>
      <figure class="detail-photo">${picture(item, { eager: true })}<figcaption>Illustrative photography</figcaption></figure>
      <div class="detail-specs">
        <h2>Property details</h2>
        <dl class="facts">
          <div><dt>Property type</dt><dd>${types[item.type]}</dd></div>
          ${hasDetails ? `<div><dt>${priceLabel}</dt><dd>${escapeText(item.price || 'On inquiry')}</dd></div>
          <div><dt>${pin} Location</dt><dd>${escapeText(item.location || 'On inquiry')}</dd></div>
          <div><dt>Floor area</dt><dd>${escapeText(item.area || 'On inquiry')}</dd></div>` : ''}
        </dl>
        ${hasDetails ? '' : `<p>Ask about the ${item.market === 'sale' ? 'price' : 'lease rate'}, location and floor area.</p>`}
        ${action(inquiryUrl('property', item, type), item.market === 'sale' ? 'Ask about buying' : 'Ask about leasing')}
      </div>
    </div>
  </section>`;
}

function servicesPage() {
  const exterior = { image: 'services-construction.webp', alt: 'Exposed concrete floors and formwork on a building under construction' };

  return `<section class="frame service-spread">
    <h1 tabindex="-1">Build <span class="editorial">&amp; renovate</span></h1>
    ${elevation}
    <div class="service-offerings">
      ${services.map(service => `<section class="service-offering" aria-labelledby="${service.id}-heading">
        <h2 id="${service.id}-heading" class="editorial">${service.title}</h2>
        <p>${service.description}</p>
        <a class="text-link" href="${inquiryUrl('service', service)}">Discuss ${service.title.toLowerCase()}${arrow}</a>
      </section>`).join('')}
    </div>
    <a class="service-photo photo-panel" href="#projects">
      ${picture(exterior, { className: 'panel-image', eager: true })}
      <span class="text-link">${sectionMark('#projects')}View projects ${arrow}</span>
    </a>
  </section>`;
}

function projectsPage() {
  return `<section class="frame projects-page">
    <div class="section-heading projects-heading">
      <h1 tabindex="-1">Project <span class="editorial">gallery</span></h1>
      <a class="text-link" href="#services">Plan a build or renovation ${arrow}</a>
    </div>
    <a class="project-feature" href="#project/${project.id}" aria-labelledby="project-feature-title"${project.sample ? ' aria-describedby="project-feature-label"' : ''}>
      ${picture(project, { className: 'project-feature-photo', eager: true })}
      <div class="project-feature-caption">
        <h2 id="project-feature-title" class="card-title"><span>${escapeText(project.title)}</span></h2>
        <p id="project-feature-label" class="project-feature-credit">${project.sample ? 'Sample project · ' : ''}Illustrative photography</p>
        <span class="text-link">View project ${arrow}</span>
      </div>
    </a>
  </section>`;
}

function projectDetail() {
  return `<section class="frame project-hero">
    <h1 tabindex="-1" class="editorial">${escapeText(project.title)}</h1>
    <figure>${picture(project, { eager: true })}<figcaption>Illustrative project photography</figcaption></figure>
    ${action(inquiryUrl('project', project), 'Discuss your project', 'button--light')}
  </section>
  <section class="frame project-overview">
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
      kind, item, title: item.market === 'sale' ? 'Purchase inquiry' : 'Lease inquiry',
      prompt: item.market === 'sale' ? 'Ask about the price, a viewing or the next steps to buy.' : 'Ask about the lease terms or share your preferred move-in date.',
      context: `${markets[item.market]} · ${types[item.type]}`,
      active: listingUrl(item.market), parent: [detailUrl(item, type), item.title],
      back: detailUrl(item, type), backLabel: 'Back to property', submitLabel: 'Send inquiry',
      afterSubmit: listingUrl(item.market, type), afterSubmitLabel: 'Back to results',
    };
  }
  if (kind === 'project') {
    return {
      kind, item, title: 'Discuss your project', context: 'Project consultation',
      prompt: 'Tell us what you’d like to do and which parts of this project caught your eye.',
      active: '#projects', parent: [`#project/${item.id}`, item.title],
      back: `#project/${item.id}`, backLabel: 'Back to project',
    };
  }
  if (kind === 'service') {
    return {
      kind, item, title: `Discuss ${item.title.toLowerCase()}`, context: 'Service consultation',
      prompt: item.description,
      active: '#services', back: '#services', backLabel: 'Back to services',
    };
  }
  const from = history.state?.from;
  const previous = mainNavigation.find(([href]) => href === from?.split('?')[0]);
  if (previous && previous[0] !== '#home') {
    const [active] = previous;
    const listings = active.startsWith('#properties/');
    const backLabel = listings ? 'Back to results' : active === '#services' ? 'Back to services' : 'Back to projects';
    return { title: adviceLabel, active, back: escapeText(from), backLabel };
  }
  return { title: adviceLabel, back: '#home', backLabel: 'Back to home' };
}

function inquiryPage({ kind, item, title, context, prompt, submitLabel = adviceLabel }) {
  return `<section class="frame inquiry-page">
    <h1 tabindex="-1">${title}</h1>
    <p class="inquiry-note" id="inquiry-note">${escapeText(prompt || 'Tell us what you’re looking for. We’ll use your contact details to reply.')}</p>
    <div class="inquiry-layout">
      ${item ? `<aside class="selection" aria-label="Selected ${kind}">
        ${item.image ? `<figure>${picture(item, { eager: true })}<figcaption>Illustrative photography</figcaption></figure>` : ''}
        ${kind === 'service' ? elevation : ''}
        <div class="selection-label"><p class="editorial">${escapeText(item.title)}</p><p>${context}</p></div>
      </aside>` : ''}
      <form class="inquiry-form" id="inquiry-form" action="/api/inquiries" method="post" novalidate aria-describedby="inquiry-note">
        <fieldset class="form-grid">
          ${field('name', 'Name', { limit: 100, autocomplete: 'name' })}
          ${field('email', 'Email', { type: 'email', limit: 254, autocomplete: 'email' })}
          ${field('phone', 'Phone (optional)', { type: 'tel', optional: true, limit: 40, autocomplete: 'tel' })}
          ${field('message', 'Your message', { type: 'textarea', wide: true, limit: 4000 })}
          <div hidden><label for="website">Leave this field blank</label><input id="website" name="website" autocomplete="off" tabindex="-1"></div>
        </fieldset>
        <div class="form-actions">
          <button type="submit" class="button">${submitLabel}${arrow}</button>
          <button type="reset" class="discard-draft" hidden>Discard draft</button>
        </div>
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

// A visitor can check the details and return without retyping. Keep the
// unfinished form in this tab's memory only, never in a URL or browser storage.
const drafts = new Map();

function bindInquiry({ kind = 'general', item, back, backLabel, afterSubmit = back, afterSubmitLabel = backLabel }) {
  const form = document.querySelector('#inquiry-form');
  const fieldset = form.querySelector('fieldset');
  const submit = form.querySelector('[type="submit"]');
  const discard = form.querySelector('[type="reset"]');
  const label = submit.firstChild;
  const idleLabel = label.textContent;
  const status = form.querySelector('.form-status');
  const messages = { name: 'Enter your name.', email: 'Enter a valid email address.', message: 'Enter your message.' };
  const fields = Object.keys(messages).map(name => form.elements.namedItem(name));
  const topic = `${kind}/${item?.id ?? ''}`;
  let currentDraft = drafts.get(topic) ?? { values: {} };
  for (const [name, value] of Object.entries(currentDraft.values)) {
    form.elements.namedItem(name).value = value;
  }
  discard.hidden = !drafts.has(topic);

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

  form.addEventListener('reset', event => {
    if (!window.confirm('Discard this inquiry draft?')) {
      event.preventDefault();
      return;
    }
    drafts.delete(topic);
    currentDraft = { values: {} };
    discard.hidden = true;
    status.textContent = '';
    for (const input of form.querySelectorAll('[aria-invalid]')) setError(input, '');
    fields[0].focus();
  });
  form.addEventListener('input', event => {
    // A response to an earlier submission must not clear a newer edit.
    currentDraft = { ...currentDraft, values: Object.fromEntries(new FormData(form)) };
    discard.hidden = !Object.values(currentDraft.values).some(Boolean);
    if (discard.hidden) drafts.delete(topic);
    else drafts.set(topic, currentDraft);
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
    currentDraft.values = values;
    drafts.set(topic, currentDraft);
    const payload = JSON.stringify({ ...values, kind, reference: item?.id ?? '' });
    let fieldToFocus;
    submit.disabled = discard.disabled = fieldset.disabled = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending…';
    try {
      if (currentDraft.attempt?.payload !== payload) currentDraft.attempt = { payload, key: crypto.randomUUID() };
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': currentDraft.attempt.key },
        body: payload,
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (response.ok && (result.delivery === 'local' || result.delivery === 'email')) {
        if (drafts.get(topic) === currentDraft) drafts.delete(topic);
        if (form.isConnected) showConfirmation(form, result.delivery, afterSubmit, afterSubmitLabel);
        return;
      }
      if (!form.isConnected) return;
      status.textContent = result.message || 'We couldn’t confirm receipt. Please try again.';
      if (response.status === 409) currentDraft.attempt = undefined;
      for (const name of ['name', 'email', 'phone', 'message']) {
        if (typeof result.errors?.[name] !== 'string') continue;
        const input = form.elements.namedItem(name);
        setError(input, result.errors[name]);
        fieldToFocus ??= input;
      }
    } catch {
      if (form.isConnected) status.textContent = 'We couldn’t confirm receipt. Your details are still here so you can try again.';
    } finally {
      submit.disabled = discard.disabled = fieldset.disabled = false;
      form.removeAttribute('aria-busy');
      label.textContent = idleLabel;
      if (fieldToFocus) fieldToFocus.focus();
      else if (submit.isConnected && document.activeElement === document.body) submit.focus();
    }
  });
}

function updateMarketLinks(type) {
  for (const link of app.querySelectorAll('a[href^="#properties/"]')) {
    const market = link.hash.split('?')[0].split('/')[1];
    link.href = listingUrl(market, matchingProperties(market, type).length ? type : 'all');
  }
}

function bindBrowse(market, initialType) {
  bindPropertyFilter(document.querySelector('.browse-page'), type => {
    const url = listingUrl(market, type);
    // Keep the current browse state in browser history when the visitor opens a listing.
    history.replaceState(history.state, '', url);
    updateMarketLinks(type);
    showResults(market, type);
  });
  showResults(market, initialType);
}

function notFound() {
  return `<section class="frame missing-page"><h1 tabindex="-1">Page unavailable</h1>
    ${action('#home', 'Return home')}</section>`;
}

function render(focusHeading = false) {
  const [path, query = ''] = window.location.hash.slice(1).split('?');
  const [section, segment, id, extra] = path.split('/');
  const filterQuery = section === 'inquiry' && !segment ? history.state?.from?.split('?')[1] : query;
  const requestedType = new URLSearchParams(filterQuery).get('type') ?? 'all';
  const type = Object.hasOwn(types, requestedType) ? requestedType : 'all';
  const property = properties.find(item => item.id === (section === 'inquiry' ? id : segment));
  const isHome = (!section || section === 'home') && !segment;

  let title = company;
  let markup = notFound();
  let active;
  let trail = '';
  let contact = '#inquiry';
  let ready;

  if (isHome) {
    active = '#home';
    markup = homePage();
  } else if (section === 'properties' && Object.hasOwn(markets, segment) && !id) {
    active = listingUrl(segment);
    trail = pagePath(active, segment === 'sale' ? 'Buy' : 'Lease');
    title = `Properties ${markets[segment].toLowerCase()}`;
    markup = browsePage(segment, type);
    ready = () => bindBrowse(segment, type);
  } else if (section === 'property' && property && !id) {
    active = listingUrl(property.market);
    contact = inquiryUrl('property', property, type);
    const featured = history.state?.from === '#home';
    trail = pagePath(active, property.title, {
      back: featured ? '#home' : listingUrl(property.market, type),
      backLabel: featured ? 'Featured properties' : 'Back to results',
    });
    title = property.title;
    markup = propertyDetail(property, type);
  } else if (section === 'services' && !segment) {
    active = '#services';
    trail = pagePath(active, 'Build');
    title = 'Construction and renovation';
    markup = servicesPage();
  } else if (section === 'projects' && !segment) {
    active = '#projects';
    trail = pagePath(active, 'Projects');
    title = 'Projects';
    markup = projectsPage();
  } else if (section === 'project' && segment === project.id && !id) {
    active = '#projects';
    contact = inquiryUrl('project', project);
    const fromHome = history.state?.from === '#home';
    trail = pagePath(active, project.title, {
      back: fromHome ? '#home' : '#projects', backLabel: fromHome ? 'Back to home' : 'Back to projects',
    });
    title = project.title;
    markup = projectDetail();
  } else if (section === 'inquiry' && !extra) {
    let item;
    if (segment === 'project' && id === project.id) item = project;
    if (segment === 'property') item = property;
    if (segment === 'service') item = services.find(service => service.id === id);

    if (item || (!segment && !id)) {
      const inquiry = inquiryDetails(segment, item, type);
      active = inquiry.active;
      contact = null;
      trail = pagePath(active, 'Inquiry', inquiry);
      title = item ? `Inquiry · ${item.title}` : adviceLabel;
      markup = inquiryPage(inquiry);
      ready = () => bindInquiry(inquiry);
    }
  }

  document.title = title === company ? company : `${title} | MRN Premier`;
  const position = history.state?.position;
  const switchingMarket = section === 'properties' && history.state?.from?.startsWith('#properties/');
  const routeClass = focusHeading && !position && !isHome && !switchingMarket ? 'route-enter' : '';
  const gallery = active === '#projects' && section !== 'inquiry';
  app.innerHTML = `${siteHeader(active, contact)}<main id="main-content" tabindex="-1" class="${routeClass}${gallery ? ' gallery' : ''}">${trail}${markup}</main>${siteFooter(active, contact)}`;
  if (type !== 'all' && active?.startsWith('#properties/')) updateMarketLinks(type);
  ready?.();

  if (focusHeading) {
    const previous = position && app.querySelectorAll('a')[position.index];
    const target = previous?.hash === position?.link && previous?.getBoundingClientRect().width
      ? previous : document.querySelector('h1');
    target.focus({ preventScroll: true });
    window.scrollTo(0, position?.y ?? 0);
  }
}

// Restore the exact result, service or featured card when retracing a visit.
history.scrollRestoration = 'manual';
app.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.hash === location.hash) {
    event.preventDefault();
    if (!link.closest('.market-nav')) window.scrollTo(0, 0);
    return;
  }
  if (link.matches('[data-return], .crumb a') && link.hash === history.state?.from) {
    event.preventDefault();
    history.back();
    return;
  }
  const index = Array.from(app.querySelectorAll('a')).indexOf(link);
  const position = { y: window.scrollY, link: link.hash, index };
  history.replaceState({ ...history.state, position }, '');
  // Keep the switch under the pointer, including when the toolbar is scrolled up.
  if (link.closest('.market-nav')) {
    event.preventDefault();
    history.pushState({ from: location.hash, position }, '', link.hash);
    render(true);
  }
});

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
window.addEventListener('hashchange', event => {
  if (!history.state) history.replaceState({ from: new URL(event.oldURL).hash || '#home' }, '');
  render(true);
});
history.replaceState(history.state ?? { from: null }, '');
render();
