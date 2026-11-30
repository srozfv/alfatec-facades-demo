const solutionGrid = document.querySelector('#solution-grid');
const projectGrid = document.querySelector('#project-grid');
const form = document.querySelector('#request-form');
const solutionInput = document.querySelector('#solution-input');
let started = false;
let stage = 'object';

solutionGrid.innerHTML = solutions.map((item) => `
  <article class="solution-card" data-group="${item.group}">
    <div class="card-media"><img src="assets/${item.image}" alt="${item.alt}" loading="lazy" width="640" height="400"></div>
    <div class="card-body">
      <p class="eyebrow">${item.category}</p><h3>${item.title}</h3>
      <p>${item.description}</p>
      <a class="button button-light" href="detail.html?solution=${item.id}" aria-label="Подробнее: ${item.title}">Подробнее</a>
    </div>
  </article>`).join('');
projectGrid.innerHTML = projects.map((item) => `
  <article class="project-card">
    <img src="assets/${item.image}" alt="${item.alt}" loading="lazy" width="640" height="720">
    <div class="card-body"><p class="eyebrow">${item.category}</p><h3>${item.title}</h3>
      <a class="button button-outline" href="detail.html?project=${item.id}" aria-label="Смотреть объект: ${item.title}">Смотреть объект</a>
    </div>
  </article>`).join('');

for (const item of solutions) solutionInput.add(new Option(item.title, item.id));
solutionInput.add(new Option('Нужна консультация инженера', 'consultation'));

const requestParams = new URLSearchParams(location.search);
const requestedSolution = solutions.find(item => item.id === requestParams.get('solution'));
const requestedProject = projects.find(item => item.id === requestParams.get('project'));
const requestedService = services.find(item => item.id === requestParams.get('service'));
if (requestedSolution) solutionInput.value = requestedSolution.id;
if (requestedProject || requestedService) {
  form.elements.namedItem('details').value = requestedProject
    ? 'Ориентир — ' + requestedProject.title
    : 'Интересует услуга: ' + requestedService.title;
}

const previousProject = document.querySelector('#projects-prev');
const nextProject = document.querySelector('#projects-next');
function updateProjectControls() {
  previousProject.disabled = projectGrid.scrollLeft <= 1;
  nextProject.disabled = projectGrid.scrollLeft + projectGrid.clientWidth >= projectGrid.scrollWidth - 1;
}
function stepProjects(direction) {
  const [first, second] = projectGrid.children;
  const step = second.offsetLeft - first.offsetLeft;
  projectGrid.scrollBy({
    left: direction * step,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  });
}
previousProject.addEventListener('click', () => stepProjects(-1));
nextProject.addEventListener('click', () => stepProjects(1));
projectGrid.addEventListener('scroll', updateProjectControls, {passive: true});
window.addEventListener('resize', updateProjectControls);
updateProjectControls();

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
