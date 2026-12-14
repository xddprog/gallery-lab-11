const byId = id => document.getElementById(id);
const form = document.querySelector('.add-form');
const fields = [byId('artifact-title'), byId('artifact-category'), byId('artifact-image')];
const gallery = byId('gallery');
const tabs = byId('tabs');
const search = byId('search');
const favorites = byId('favorites');
const banner = byId('banner');
const dialog = document.querySelector('dialog');
let category = '';
let onlyFavorites = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.classList.add(className);
  return node;
}

// Вкладки строятся по существующим карточкам, включая скрытые фильтром.
function updateTabs() {
  const categories = new Map([['', 'Все']]);
  for (const card of gallery.children) {
    const key = card.dataset.category;
    if (!categories.has(key)) categories.set(key, card.dataset.label);
  }
  if (!categories.has(category)) category = '';
  tabs.replaceChildren();
  categories.forEach((label, key) => {
    const button = element('button', label);
    button.dataset.key = key;
    button.addEventListener('click', () => {
      category = key;
      search.value = '';
      filterCards();
    });
    tabs.append(button);
  });
  filterCards();
}

function filterCards() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of gallery.children) {
    const key = card.dataset.category;
    card.hidden = (category !== '' && key !== category) ||
      !key.includes(query) || (onlyFavorites && !card.classList.contains('favorite'));
    if (!card.hidden) visible++;
  }
  for (const tab of tabs.children) {
    tab.setAttribute('aria-pressed', String(tab.dataset.key === category));
  }
  favorites.setAttribute('aria-pressed', String(onlyFavorites));
  const total = gallery.childElementCount;
  byId('counter').textContent = visible + ' из ' + total;
  byId('empty').hidden = visible > 0;
  byId('empty').textContent = total ? 'По выбранным фильтрам ничего не найдено.' : 'Добавьте первый артефакт.';
}

search.addEventListener('input', filterCards);
favorites.addEventListener('click', () => {
  onlyFavorites = !onlyFavorites;
  filterCards();
});

function addCard(title, label, url) {
  const card = element('article', '', 'card');
  card.tabIndex = 0;
  card.dataset.label = label;
  card.dataset.category = label.toLowerCase();
  const image = document.createElement('img');
  image.alt = title;
  image.width = 960;
  image.height = 600;
  image.loading = gallery.childElementCount === 0 ? 'eager' : 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => {
    image.src = fallback;
    image.alt = 'Изображение недоступно';
  }, { once: true });
  image.src = url;

  const info = element('div', '', 'info');
  const actions = element('div', '', 'actions');
  const heart = element('button', '♡ В избранное', 'heart');
  heart.setAttribute('aria-pressed', 'false');
  const remove = element('button', 'Удалить', 'delete');
  actions.append(heart, remove);
  info.append(element('p', label, 'category'), element('h3', title), actions);
  card.append(image, info);
  gallery.appendChild(card);

  heart.addEventListener('click', () => {
    if (card.classList.contains('favorite')) {
      card.classList.remove('favorite');
      heart.textContent = '♡ В избранное';
    } else {
      card.classList.add('favorite');
      heart.textContent = '♥ В избранном';
    }
    heart.setAttribute('aria-pressed', String(card.classList.contains('favorite')));
    filterCards();
  });
  remove.addEventListener('click', () => {
    card.remove();
    updateTabs();
  });
  card.addEventListener('mouseover', () => card.classList.add('highlight'));
  card.addEventListener('mouseleave', () => card.classList.remove('highlight'));

  function showDetails() {
    byId('detail-title').textContent = title;
    byId('detail-category').textContent = 'Категория: ' + label;
    byId('detail-status').textContent = card.classList.contains('favorite') ? '♥ В избранном' : 'Не в избранном';
    byId('detail-image').src = image.src;
    byId('detail-image').alt = image.alt;
    dialog.showModal();
  }
  card.addEventListener('click', event => {
    if (!event.target.closest('button')) showDetails();
  });
  card.addEventListener('keydown', event => {
    if (event.target === card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      showDetails();
    }
  });
}

byId('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => byId('detail-image').removeAttribute('src'));
byId('theme').addEventListener('click', event => {
  const dark = document.body.classList.toggle('dark-theme');
  event.currentTarget.textContent = dark ? '☀ Светлая тема' : '☾ Тёмная тема';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});

function showError(field, message) {
  banner.textContent = message;
  banner.hidden = false;
  field.setAttribute('aria-invalid', 'true');
  field.focus();
}
form.addEventListener('input', event => {
  banner.hidden = true;
  event.target.removeAttribute('aria-invalid');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const empty = fields.find(field => !field.value.trim());
  if (empty) {
    showError(empty, 'Заполните название, категорию и URL изображения.');
    return;
  }
  const [title, label, url] = fields.map(field => field.value.trim());
  if (!/^https?:\/\//i.test(url) || !fields[2].validity.valid) {
    showError(fields[2], 'Введите ссылку на изображение с http:// или https://.');
    return;
  }
  addCard(title, label, url);
  form.reset();
  banner.hidden = true;
  // После добавления новая карточка видна даже при ранее выбранном фильтре.
  search.value = '';
  category = '';
  onlyFavorites = false;
  updateTabs();
  fields[0].focus();
});


// Vite заменяет пути к изображениям при сборке.
const fallback = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><text x="320" y="210" font-size="26" text-anchor="middle" fill="#888">Изображение недоступно</text></svg>'
);
addCard('Тихая бухта', 'Пейзажи', new URL('./images/bay.webp', import.meta.url).href);
addCard('Солнечный двор', 'Архитектура', new URL('./images/court.webp', import.meta.url).href);
addCard('Синий перевал', 'Пейзажи', new URL('./images/mountains.webp', import.meta.url).href);
updateTabs();
