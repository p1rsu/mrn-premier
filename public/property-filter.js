// A select-only combobox. Keep focus on the trigger and apply a choice only
// when it is confirmed, so exploring the list never changes the results.
export function bindPropertyFilter(page, onChange) {
  const trigger = page.querySelector('#property-type');
  const list = page.querySelector('#property-options');
  const enabled = [...list.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
  let selected = list.querySelector('[aria-selected="true"]');
  let active;

  function showValue() {
    trigger.value = selected.dataset.type;
    trigger.textContent = selected.textContent.trim();
  }

  function highlight(option) {
    active?.removeAttribute('data-active');
    active = option;
    active.setAttribute('data-active', '');
    trigger.setAttribute('aria-activedescendant', active.id);
    // Scroll the list alone. Scrolling the document here can move the trigger
    // off a short screen when the menu opens upwards.
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  function open() {
    trigger.focus({ preventScroll: true });
    trigger.setAttribute('aria-expanded', 'true');
    list.hidden = false;

    // On shorter screens, use the space above the trigger if it fits better.
    const bounds = trigger.getBoundingClientRect();
    const above = bounds.top - Math.max(0, document.querySelector('.site-header').getBoundingClientRect().bottom);
    const below = document.documentElement.clientHeight - bounds.bottom;
    const upward = list.scrollHeight + 12 > below && above > below;
    list.classList.toggle('filter-list--above', upward);
    list.style.maxHeight = `${Math.max(96, (upward ? above : below) - 12)}px`;
    highlight(enabled.includes(selected) ? selected : enabled[0]);
  }

  function close() {
    active?.removeAttribute('data-active');
    trigger.removeAttribute('aria-activedescendant');
    trigger.setAttribute('aria-expanded', 'false');
    list.hidden = true;
  }

  function choose(option) {
    close();
    if (option === selected) return;
    selected.setAttribute('aria-selected', 'false');
    selected = option;
    selected.setAttribute('aria-selected', 'true');
    showValue();
    onChange(trigger.value);
  }

  showValue();
  trigger.addEventListener('click', () => list.hidden ? open() : close());
  trigger.addEventListener('blur', close);
  // Clicking an option must not blur the trigger before the click arrives.
  list.addEventListener('mousedown', event => event.preventDefault());
  list.addEventListener('click', event => {
    const option = event.target.closest('[role="option"]');
    if (enabled.includes(option)) choose(option);
  });
  trigger.addEventListener('keydown', event => {
    const { key } = event;
    if (key === 'Tab') {
      if (!list.hidden) choose(active);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === 'Escape') {
      if (!list.hidden) {
        event.preventDefault();
        close();
      }
      return;
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      if (list.hidden) open();
      else choose(active);
      return;
    }
    const match = key.length === 1 && enabled.find(option =>
      option.textContent.trim().toLowerCase().startsWith(key.toLowerCase()));
    if (!match && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    const wasClosed = list.hidden;
    if (wasClosed) open();
    if (match) highlight(match);
    else if (key === 'Home') highlight(enabled[0]);
    else if (key === 'End') highlight(enabled.at(-1));
    else if (!wasClosed) {
      const index = enabled.indexOf(active) + (key === 'ArrowDown' ? 1 : -1);
      if (enabled[index]) highlight(enabled[index]);
    }
  });

  page.querySelector('#property-results').addEventListener('click', event => {
    if (!event.target.closest('#clear-filter')) return;
    choose(enabled[0]);
    trigger.focus();
  });
}
