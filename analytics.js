// Set the company counter ID only when it is cleared for production use.
const METRICA_ID = 0;
document.documentElement.classList.remove('no-js');
const allowedEvents = new Set([
  'catalog_filter', 'solution_open', 'project_open', 'brief_cta', 'brief_start',
  'brief_details', 'lead_draft', 'lead_email_click', 'contact_click', 'career_click', 'section_view', 'materials_open', 'service_open'
]);
const allowedLabels = new Set([
  'all', 'envelope', 'entry', 'special', 'header', 'hero', 'brief_phone',
  'primary_phone', 'secondary_phone', 'email', 'map', 'engineer', 'manager', 'assistant',
  'solutions', 'projects', 'brief', 'career',
  ...solutions.map(item => item.id), ...projects.map(item => item.id), ...services.map(item => item.id)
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

