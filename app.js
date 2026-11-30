// Set the company counter ID only when it is cleared for production use.
const METRICA_ID = 0;
document.documentElement.classList.remove('no-js');
const allowedEvents = new Set([
  'catalog_filter', 'solution_open', 'project_open', 'brief_cta', 'brief_start',
  'brief_details', 'lead_draft', 'lead_email_click', 'contact_click', 'career_click', 'section_view', 'materials_open'
]);
const allowedLabels = new Set([
  'all', 'envelope', 'entry', 'special', 'header', 'hero', 'brief_phone',
  'primary_phone', 'secondary_phone', 'email', 'map', 'engineer', 'manager', 'assistant',
  'solutions', 'projects', 'brief', 'career',
  ...solutions.map(item => item.id), ...projects.map(item => item.id)
]);

if (METRICA_ID > 0) {
  window.ym = window.ym || function () { (window.ym.a ||= []).push(arguments); };
  window.ym.l = Date.now();
  const script = document.createElement('script');
  script.src = 'https://mc.yandex.ru/metrika/tag.js';
  script.async = true;
  document.head.append(script);
  window.ym(METRICA_ID, 'init', {clickmap: false, webvisor: false, trackLinks: false});
}

function track(event, label) {
  if (!allowedEvents.has(event)) return;
  const key = allowedLabels.has(label) ? event + ':' + label : event;
  try {
    const counts = JSON.parse(sessionStorage.getItem('alfatek-funnel-v1') || '{}');
    counts[key] = (counts[key] || 0) + 1;
    sessionStorage.setItem('alfatek-funnel-v1', JSON.stringify(counts));
  } catch { /* Analytics must not interrupt the site. */ }
  if (METRICA_ID > 0) {
    if (allowedLabels.has(label)) window.ym(METRICA_ID, 'reachGoal', event, { section: label });
    else window.ym(METRICA_ID, 'reachGoal', event);
  }
}

const solutionGrid = document.querySelector('#solution-grid');
const projectGrid = document.querySelector('#project-grid');
const dialog = document.querySelector('#detail-dialog');
const detail = document.querySelector('#detail-content');
const brief = document.querySelector('#brief');
const form = document.querySelector('#request-form');
const solutionInput = document.querySelector('#solution-input');
let returnFocus;
let started = false;
let stage = 'object';

solutionGrid.innerHTML = solutions.map((item) => `
  <article class="solution-card" data-group="${item.group}">
    <div class="card-media"><img src="assets/${item.image}" alt="${item.alt}" loading="lazy" width="640" height="400"></div>
    <div class="card-body">
      <p class="eyebrow">${item.category}</p><h3>${item.title}</h3>
      <p>${item.description}</p>
      <button class="button button-light" data-solution="${item.id}" aria-label="Подробнее: ${item.title}">Подробнее</button>
    </div>
  </article>`).join('');
projectGrid.innerHTML = projects.map((item) => `
  <article class="project-card">
    <img src="assets/${item.image}" alt="${item.alt}" loading="lazy" width="640" height="720">
    <div class="card-body"><p class="eyebrow">${item.category}</p><h3>${item.title}</h3>
      <button class="button button-outline" data-project="${item.id}" aria-label="Смотреть объект: ${item.title}">Смотреть объект</button>
    </div>
  </article>`).join('');

for (const item of solutions) solutionInput.add(new Option(item.title, item.id));
solutionInput.add(new Option('Нужна консультация инженера', 'consultation'));

function showDetail(item, trigger) {
  const isSolution = Boolean(item.advantages);
  detail.innerHTML = `
    <img src="assets/${item.image}" alt="${item.alt}">
    <div class="detail-body">
      <p class="eyebrow">${item.category}</p><h2 id="detail-title">${item.title}</h2><p>${item.description}</p>
      ${isSolution ? `<p><strong>Применение</strong><br>${item.use}</p><ul>${item.advantages.map(note => `<li>${note}</li>`).join('')}</ul>` : ''}
      <a class="credit" href="${item.source}">${item.credit}</a>
      <button class="button button-accent" id="detail-brief">Запросить расчёт</button>
    </div>`;
  returnFocus = trigger;
  dialog.showModal();
  track(isSolution ? 'solution_open' : 'project_open', item.id);
  detail.querySelector('#detail-brief').addEventListener('click', () => {
    track('brief_cta', item.id);
    if (isSolution) solutionInput.value = item.id;
    returnFocus = undefined;
    dialog.close();
    showStage('object', false);
    history.pushState(null, '', '#brief');
    brief.scrollIntoView();
    solutionInput.focus({preventScroll: true});
  });
}

dialog.addEventListener('close', () => returnFocus?.focus());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

document.addEventListener('click', (event) => {
  const target = event.target.closest('button, a');
  if (!target) return;
  if (target.dataset.event) track(target.dataset.event, target.dataset.value);
  if (target.dataset.filter) {
    const filter = target.dataset.filter;
    for (const button of document.querySelectorAll('[data-filter]')) button.setAttribute('aria-pressed', String(button === target));
    for (const card of solutionGrid.children) card.hidden = filter !== 'all' && card.dataset.group !== filter;
    track('catalog_filter', filter);
  }
  const item = target.dataset.solution ? solutions.find(entry => entry.id === target.dataset.solution)
    : projects.find(entry => entry.id === target.dataset.project);
  if (item) showDetail(item, target);
});

const steps = {
  object: document.querySelector('#step-object'),
  contact: document.querySelector('#step-contact'),
  result: document.querySelector('#request-result')
};
const fields = form.elements;
const draft = document.querySelector('#draft');
const copyStatus = document.querySelector('#copy-status');
const method = fields.namedItem('method');
const contact = fields.namedItem('contact');

function showStage(next, focus = true) {
  stage = next;
  for (const [key, element] of Object.entries(steps)) {
    element.hidden = key !== next;
    if (key !== 'result') {
      for (const input of element.querySelectorAll('input, select, textarea')) input.disabled = key !== next;
    }
  }
  const isFirst = next === 'object';
  const labels = document.querySelectorAll('.step-indicator span');
  labels[0].classList.toggle('active', isFirst);
  labels[1].classList.toggle('active', !isFirst);
  document.querySelector('#step-status').textContent = next === 'result' ? 'Письмо готово' : 'Шаг ' + (isFirst ? '1' : '2') + ' из 2';
  if (focus) (next === 'result' ? draft : steps[next].querySelector('input, select')).focus({preventScroll: true});
}

showStage('object', false);
form.addEventListener('input', () => {
  if (!started) track('brief_start');
  started = true;
});

function nextStep() {
  if (!form.reportValidity()) return;
  track('brief_details', solutionInput.value);
  showStage('contact');
}

document.querySelector('#next-step').addEventListener('click', nextStep);
document.querySelector('#previous-step').addEventListener('click', () => showStage('object'));
document.querySelector('#edit-draft').addEventListener('click', () => showStage('contact'));
method.addEventListener('change', () => {
  const isPhone = method.value === 'phone';
  document.querySelector('#contact-label').textContent = isPhone ? 'Номер телефона' : 'Электронная почта';
  contact.type = isPhone ? 'tel' : 'email';
  contact.autocomplete = isPhone ? 'tel' : 'email';
  if (isPhone) contact.setAttribute('pattern', '[+0-9 \\(\\)\\-]{7,30}');
  else contact.removeAttribute('pattern');
  contact.value = '';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (stage === 'object') return nextStep();
  if (stage !== 'contact') return;
  const value = (name) => fields.namedItem(name).value.trim();
  const content = [
    'Здравствуйте! Хотим обсудить расчёт по объекту.',
    'Направление: ' + solutionInput.selectedOptions[0].textContent,
    'Город или объект: ' + value('object'),
    value('area') ? 'Площадь: ' + value('area') + ' м²' : '',
    value('details') ? 'Детали: ' + value('details') : '',
    'Контактное лицо: ' + value('name'),
    (method.value === 'phone' ? 'Телефон: ' : 'Электронная почта: ') + contact.value.trim()
  ].filter(Boolean).join('\r\n');
  draft.value = content;
  copyStatus.textContent = '';
  document.querySelector('#email-draft').href = 'mailto:alphatec@yandex.ru?subject=' + encodeURIComponent('Запрос на расчёт фасада') + '&body=' + encodeURIComponent(content);
  track('lead_draft');
  showStage('result');
});

document.querySelector('#copy-draft').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    copyStatus.textContent = 'Письмо скопировано.';
  } catch {
    draft.focus();
    draft.select();
    copyStatus.textContent = 'Текст выделен, его можно скопировать.';
  }
});

const menu = document.querySelector('.menu-button');
const nav = document.querySelector('#navigation');
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  menu.setAttribute('aria-expanded', String(open));
});

document.querySelector('.materials').addEventListener('toggle', (event) => {
  if (event.currentTarget.open) track('materials_open');
});

if ('IntersectionObserver' in window) {
  const sectionViews = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      track('section_view', entry.target.closest('section').id);
      sectionViews.unobserve(entry.target);
    }
  }, {threshold: .4});
  for (const heading of document.querySelectorAll('#solutions h2, #projects h2, #brief h2, #career h2')) sectionViews.observe(heading);
}
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    nav.classList.remove('is-open');
    menu.setAttribute('aria-expanded', 'false');
  }
});

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('reveal-ready');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, {threshold: .12});
  for (const element of document.querySelectorAll('[data-reveal]')) observer.observe(element);
}
