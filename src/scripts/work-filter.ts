const group = document.querySelector<HTMLElement>('[data-filter-group]');
if (group) start(group);

function start(group: HTMLElement) {
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const items = [...document.querySelectorAll<HTMLElement>('[data-category]')];
  const status = document.querySelector<HTMLElement>('[data-count]')!;
  const languages = document.querySelectorAll<HTMLAnchorElement>('[data-language]');

  function show(wanted: string) {
    const category = buttons.some((button) => button.dataset.filter === wanted) ? wanted : 'all';
    let count = 0;
    for (const item of items) {
      item.hidden = category !== 'all' && item.dataset.category !== category;
      if (!item.hidden) count++;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    status.textContent = `${count} ${count === 1 ? status.dataset.one : status.dataset.many}`;

    const search = category === 'all' ? '' : `?category=${category}`;
    if (search !== location.search) history.replaceState(history.state, '', location.pathname + search);
    for (const link of languages) link.search = search;
  }

  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.filter!));
  group.hidden = false;
  show(new URLSearchParams(location.search).get('category') ?? 'all');
}
