(() => {
  const L = globalThis.MealLogic, { RECIPES } = globalThis.MealData;
  const $ = id => document.getElementById(id);
  const KEY = 'suvie-meal-prep';
  const blank = { filters: {}, count: 5, servings: 2, meals: [], swaps: {}, qty: {}, have: {}, storeId: '' };
  let state = { ...blank };
  try { state = { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }
  state.meals = state.meals.filter(id => L.byId[id]);
  let lastUrl = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window */ } };

  // Text always goes in as text, never as HTML.
  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k in node) node[k] = v; else node.setAttribute(k, v);
    }
    node.append(...kids);
    return node;
  }
  const option = (r, selected) => el('option', { value: r.id, selected }, r.name);
  // The meal list, grouped by main food so a long list is easy to scan.
  const grouped = (meals, id) => [...new Set(meals.map(r => r.group))].map(g =>
    el('optgroup', { label: g[0].toUpperCase() + g.slice(1) }, ...meals.filter(r => r.group === g).map(r => option(r, r.id === id))));

  function dietText(d) {
    return [d.vegan ? 'Vegan' : d.vegetarian ? 'Vegetarian' : '', d.glutenFree ? 'Gluten free' : ''].filter(Boolean).join(', ');
  }

  function renderWeek() {
    const found = L.findMeals(state.filters);
    $('matchCount').textContent = found.length ? `${found.length} of ${RECIPES.length} meals match` : 'No meals match. Try less protein, more calories or fewer diet limits.';
    $('matchCount').className = found.length ? '' : 'warn';
    $('week').replaceChildren(...state.meals.map((id, i) => {
      const r = L.byId[id], n = L.nutrition(r), fits = L.matches(r, state.filters);
      const choices = fits ? found : [r, ...found];
      const select = el('select', { 'aria-label': `Meal for ${L.DAYS[i]}`, onchange: e => { state.meals[i] = e.target.value; update(); } }, ...grouped(choices, id));
      const stats = el('span', { className: 'stats' }, `~${n.kcal} kcal, ${n.protein} g protein`, el('br'), fits ? [L.buyLabel(r), dietText(L.diet(r))].filter(Boolean).join(', ') : el('span', { className: 'warn' }, 'Does not match your filters'));
      const swap = el('button', { type: 'button', className: 'small', disabled: !found.some(f => f.id !== id), 'aria-label': `Swap ${L.DAYS[i]}`, onclick: () => {
        const others = found.filter(f => f.id !== id), fresh = others.filter(f => !state.meals.includes(f.id));
        const pool = fresh.length ? fresh : others;
        state.meals[i] = pool[Math.floor(Math.random() * pool.length)].id; update();
      } }, 'Swap');
      const remove = el('button', { type: 'button', className: 'small', 'aria-label': `Remove ${L.DAYS[i]}`, onclick: () => { state.meals.splice(i, 1); update(); } }, 'Remove');
      return el('div', { className: 'day' }, el('b', {}, L.DAYS[i]), select, stats, el('span', { className: 'btns' }, swap, remove));
    }));
  }

  function renderCart() {
    const list = L.shoppingList(state.meals, state.servings, state);
    $('list').replaceChildren(...list.map(l => el('tr', { className: l.have ? 'have' : '' },
      el('td', {}, el('input', { type: 'checkbox', checked: l.have, 'aria-label': `I have ${l.name}`, onchange: e => { state.have[l.id] = e.target.checked; update(); } })),
      el('td', {}, el('a', { href: 'https://www.walmart.com/ip/' + l.item, target: '_blank', rel: 'noopener' }, l.product), ...(l.swapped ? [el('br'), `for ${l.name}`] : [])),
      el('td', {}, `${L.amountText(l.need)} ${L.unitText(l.need, l.unit)}`),
      el('td', {}, el('input', { type: 'number', min: 1, max: 50, value: l.packs, 'aria-label': `Packages of ${l.name}`, onchange: e => {
        const n = Math.min(50, Math.floor(Number(e.target.value)));
        if (n >= 1) state.qty[l.id] = n; else delete state.qty[l.id];
        update();
      } })),
      el('td', {}, l.cost === null ? 'See Walmart' : '$' + l.cost.toFixed(2)),
      el('td', {}, el('button', { type: 'button', className: 'small', 'aria-label': `Change product for ${l.name}`, onclick: () => change(l) }, 'Change'))
    )));
    const buying = list.filter(l => !l.have), unknown = buying.some(l => l.cost === null);
    $('total').textContent = buying.length ? `About $${buying.reduce((n, l) => n + (l.cost || 0), 0).toFixed(2)} for ${buying.length} products${unknown ? ', plus your own picks' : ''}` : 'You have everything.';
    const url = L.cartUrl(list, state.storeId);
    $('fill').disabled = !url;
    if (url !== lastUrl) $('cartMsg').textContent = '';
    $('fill').onclick = () => {
      if (url === lastUrl && !confirm('You already added this list. Adding it again will double everything in your cart. Add it again?')) return;
      lastUrl = url;
      window.open(url, '_blank', 'noopener');
      $('cartMsg').textContent = 'Opened in a new tab. Check the cart, then place the order yourself when you are ready.';
    };
  }

  function change(l) {
    const text = prompt(`Paste the Walmart link or item number to use for ${l.name}.\nLeave it empty to go back to the suggested product.`, l.swapped ? l.item : '');
    if (text === null) return;
    if (!text.trim()) delete state.swaps[l.id];
    else {
      const item = L.parseItem(text);
      if (!item) { alert('That does not look like a Walmart product link or item number.'); return; }
      state.swaps[l.id] = item;
    }
    delete state.qty[l.id];
    update();
  }

  function renderCards() {
    $('cards').replaceChildren(...state.meals.map((id, i) => {
      const c = L.card(id, state.servings), diet = dietText(c.diet);
      const zone = (label, z) => el('div', {}, el('h4', {}, label), el('div', { className: 'set' }, z.title), el('small', {}, z.food));
      return el('article', { className: 'card' },
        el('header', {}, el('div', {}, el('div', { className: 'dayname' }, L.DAYS[i]), el('h3', {}, c.name)),
          el('div', { className: 'nums' }, el('b', {}, `~${c.kcal} kcal/person`), el('br'), `${c.protein} g protein, ${c.servings} servings`, ...(diet ? [el('br'), diet] : []))),
        el('div', { className: 'body' },
          el('h4', {}, `Ingredients • total for ${c.servings === 4 ? 'four' : 'two'}`), el('p', {}, c.ingredients),
          el('h4', {}, 'Freezer prep'), el('p', {}, c.prep),
          el('div', { className: 'zones' }, zone('Bottom zone', c.bottom), zone('Top zone', c.top)),
          el('p', {}, el('b', {}, 'MyCook · From Frozen: YES. '), ['Remove packaging.', c.cook, c.safety, c.finish, c.fullPan].filter(Boolean).join(' ')),
          el('p', { className: 'ref' }, 'Closest Suvie meal: ', el('a', { href: c.ref.url, target: '_blank', rel: 'noopener' }, c.ref.title), `. Suvie's own settings: ${c.ref.settings}.`)));
    }));
  }

  function update() {
    save();
    renderWeek();
    $('cartSection').hidden = $('cardSection').hidden = !state.meals.length;
    if (state.meals.length) { renderCart(); renderCards(); }
  }

  function readFilters() {
    const num = id => Math.max(0, Number($(id).value) || 0);
    state.filters = { minProtein: num('minProtein'), maxCalories: num('maxCalories') };
    for (const id of L.DIETS) state.filters[id] = $(id).checked;
    state.count = Number($('count').value);
    if (state.servings !== Number($('servings').value)) { state.servings = Number($('servings').value); state.qty = {}; }
  }

  $('count').append(...[1, 2, 3, 4, 5, 6, 7].map(n => el('option', {}, String(n))));
  for (const id of ['minProtein', 'maxCalories']) $(id).value = state.filters[id] || '';
  for (const id of L.DIETS) $(id).checked = Boolean(state.filters[id]);
  $('count').value = state.count; $('servings').value = state.servings; $('storeId').value = state.storeId;
  $('filters').addEventListener('input', () => { readFilters(); update(); });
  $('filters').addEventListener('submit', e => { e.preventDefault(); readFilters(); state.meals = L.pickWeek(state.filters, state.count); state.qty = {}; update(); });
  $('storeId').addEventListener('input', e => { state.storeId = e.target.value.replace(/\D/g, ''); update(); });
  $('print').onclick = () => window.print();
  update();
})();
