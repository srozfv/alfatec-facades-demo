const groups = [
  {key: 'project', items: projects, section: 'projects', back: 'К объектам'},
  {key: 'solution', items: solutions, section: 'solutions', back: 'К решениям'},
  {key: 'service', items: services, section: 'services', back: 'К услугам'}
];
const params = new URLSearchParams(location.search);
const group = groups.find(entry => params.has(entry.key));
const item = group?.items.find(entry => entry.id === params.get(group.key));
const main = document.querySelector('#detail-main');

if (item) {
  const isSolution = group.key === 'solution';
  const isProject = group.key === 'project';
  const back = document.querySelector('#detail-back');
  const quote = 'index.html?' + group.key + '=' + encodeURIComponent(item.id) + '#brief';
  back.href = 'index.html#' + group.section;
  back.textContent = group.back;
  document.title = item.title + ' — АльфаТэк';

  const context = detailContext[item.id];
  const photos = isProject || isSolution ? [
    {image:item.image, alt:item.alt, source:item.source, credit:item.credit},
    ...(item.gallery || []).map(photo => ({source:item.source, credit:item.credit, ...photo})),
    ...context.photos
  ] : [];
  const sections = (isSolution ? item.advantages : item.highlights).map(line => `<li>${line}</li>`).join('');
  const details = isSolution
    ? `<h3>Что подготовить для расчёта</h3><ul>${solutionSpecs[item.id].map(line => `<li>${line}</li>`).join('')}</ul>`
    : isProject
      ? '<h3>Об объекте</h3><p>Объект указан в портфолио компании. Описание относится к архитектуре здания. Состав работ можно уточнить у «АльфаТэк».</p>'
      : '<h3>Исходные данные</h3><p>Подготовьте описание объекта, стадию проекта и имеющиеся чертежи. По ним можно обсудить объём работ и следующий шаг.</p>';

  main.innerHTML = `
    <section class="detail-hero"><div class="shell detail-hero-grid">
      <div>
        <p class="eyebrow">${item.category}</p><h1>${item.title}</h1>
        <p>${item.description}</p>
        <div class="actions"><a class="button button-accent" id="detail-quote" href="${quote}">Запросить расчёт</a>
        ${photos.length ? '<a class="button button-outline" href="#gallery">Смотреть фотографии</a>' : ''}</div>
      </div>
      <figure><img src="assets/${item.image}" alt="${item.alt}" fetchpriority="high"><figcaption>${isProject || isSolution ? `<a href="${item.source}">${item.credit}</a>` : 'Пример фасадного решения'}</figcaption></figure>
    </div></section>
    <section class="section shell detail-copy">
      <div><p class="eyebrow">${isSolution ? 'Решение' : isProject ? 'Архитектура' : 'Этапы работы'}</p><h2>${isSolution ? 'Применение' : isProject ? 'Особенности фасада' : 'Что входит в услугу'}</h2>
      ${isSolution ? `<p>${item.use}</p>` : ''}<ul>${sections}</ul>
      <div class="detail-context"><h3>${context.title}</h3>${context.paragraphs.map(paragraph => `<p>${paragraph}</p>`).join('')}</div>
      ${group.key === 'service' ? `<a href="${item.source}">${item.credit}</a>` : ''}</div>
      <aside class="detail-note">${details}</aside>
    </section>
    ${photos.length ? `<section class="section shell detail-gallery" id="gallery"><h2>${isProject ? 'Фотографии объекта' : 'Примеры применения'}</h2><div class="detail-gallery-grid">${photos.map(photo => `
      <figure><a href="assets/${photo.image}" target="_blank" rel="noopener" aria-label="Открыть крупнее: ${photo.alt}"><img src="assets/${photo.image}" alt="${photo.alt}" loading="lazy"></a>
      <figcaption><a href="${photo.source}">${photo.credit}</a></figcaption></figure>`).join('')}</div></section>` : ''}
    `;
  track(group.key + '_open', item.id);
  document.querySelector('#detail-quote').addEventListener('click', () => track('brief_cta', item.id));
} else {
  main.innerHTML = '<section class="section shell"><h1>Страница не найдена</h1><p><a href="index.html#solutions">Перейти к каталогу решений</a></p></section>';
}
