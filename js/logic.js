// All the decisions live here with no page code, so they can be tested.
(() => {
  const { INGREDIENTS, REFERENCES, RECIPES } = globalThis.MealData;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const DIETS = ['vegan', 'vegetarian', 'glutenFree', 'dairyFree', 'nutFree', 'noPork', 'noBeef', 'noFish', 'noShellfish'];
  const CART_URL = 'https://www.walmart.com/sc/cart/addToCart';
  const byId = Object.fromEntries(RECIPES.map(r => [r.id, r]));

  const parts = recipe => Object.entries(recipe.use).map(([id, amount]) => ({ id, amount, ...INGREDIENTS[id] }));

  // Per person. Recipe amounts are for two.
  function nutrition(recipe) {
    const sum = key => parts(recipe).reduce((n, p) => n + p.amount * p[key], 0) / 2;
    return { kcal: Math.round(sum('kcal') / 10) * 10, protein: Math.round(sum('pro')) };
  }

  // Diet is worked out from the ingredients, never typed in by hand on a recipe.
  function diet(recipe) {
    const all = parts(recipe);
    return {
      vegan: all.every(p => p.diet === 'vegan'),
      vegetarian: all.every(p => p.diet !== 'meat'),
      glutenFree: all.every(p => p.gf),
      noFish: all.every(p => p.seafood !== 'fish'),
      noShellfish: all.every(p => p.seafood !== 'shellfish'),
      nutFree: all.every(p => !p.nuts),
      dairyFree: all.every(p => !p.dairy),
      noPork: all.every(p => !(p.meats || []).includes('pork')),
      noBeef: all.every(p => !(p.meats || []).includes('beef'))
    };
  }

  // Fresh meat is fine here; only items that need pressing or draining count against a meal.
  const freezerReady = recipe => !parts(recipe).some(p => p.prep);
  const buyLabel = recipe => !freezerReady(recipe) ? 'Some prep' : parts(recipe).some(p => p.fresh) ? 'Fresh meat, rest frozen' : 'All frozen';

  function matches(recipe, filters) {
    const n = nutrition(recipe), d = diet(recipe);
    return (!filters.minProtein || n.protein >= filters.minProtein) &&
      (!filters.maxCalories || n.kcal <= filters.maxCalories) &&
      DIETS.every(key => !filters[key] || d[key]);
  }

  const findMeals = filters => RECIPES.filter(r => matches(r, filters));

  // Fills `count` slots: no repeats unless it must, freezer-ready meals first, then a mix of proteins.
  function pickWeek(filters, count, random = Math.random) {
    const pool = findMeals(filters);
    const picked = [];
    if (!pool.length) return picked;
    while (picked.length < count) {
      const uses = r => picked.filter(id => id === r.id).length;
      const groupUses = r => picked.filter(id => byId[id].group === r.group).length;
      const last = picked.length ? byId[picked[picked.length - 1]].group : null;
      const scored = pool.map(r => ({ r, s: uses(r) * 1000 + (freezerReady(r) ? 0 : 100) + groupUses(r) * 10 + (r.group === last ? 5 : 0) + random() }));
      scored.sort((a, b) => a.s - b.s);
      picked.push(scored[0].r.id);
    }
    return picked;
  }

  // mealIds may repeat. swaps = { ingredientId: walmartItemId }, qty = { ingredientId: number }, have = { ingredientId: true }
  function shoppingList(mealIds, servings, { swaps = {}, qty = {}, have = {} } = {}) {
    const need = {};
    for (const id of mealIds) {
      for (const p of parts(byId[id])) need[p.id] = (need[p.id] || 0) + p.amount * servings / 2;
    }
    return Object.entries(need).map(([id, amount]) => {
      const ing = INGREDIENTS[id];
      const swapped = Boolean(swaps[id]);
      const packs = qty[id] || Math.max(1, Math.ceil(amount / ing.pack - 1e-6));
      return { id, need: amount, unit: ing.unit, name: ing.name, product: swapped ? 'Your product #' + swaps[id] : ing.product,
        item: swaps[id] || ing.item, packs, swapped, have: Boolean(have[id]), cost: swapped ? null : packs * ing.price };
    });
  }

  // Walmart's documented add-to-cart link. It can only add items; it cannot check out.
  function cartUrl(list, storeId) {
    const merged = {};
    for (const l of list) if (!l.have) merged[l.item] = (merged[l.item] || 0) + l.packs;
    const items = Object.entries(merged).map(([item, n]) => n === 1 ? item : item + '_' + n);
    if (!items.length) return null;
    return CART_URL + '?items=' + items.join(',') + (/^\d{1,6}$/.test(storeId || '') ? '&storeId=' + storeId : '');
  }

  // Accepts a bare item number or a walmart.com/ip/... link.
  function parseItem(text) {
    const s = String(text || '').trim();
    if (/^\d{5,14}$/.test(s)) return s;
    const m = s.match(/^(?:https?:\/\/)?(?:www\.)?walmart\.com\/ip\/(?:[^/?#]+\/)?(\d{5,14})(?:[/?#]|$)/i);
    return m ? m[1] : null;
  }

  function amountText(n) {
    const whole = Math.floor(n), rest = Math.round((n - whole) * 100) / 100;
    if (rest === 0.5) return (whole || '') + '½';
    return String(Math.round(n * 10) / 10);
  }

  const unitText = (n, unit) => unit === 'packet' && n > 1 ? 'packets' : unit;

  function card(recipeId, servings) {
    const r = byId[recipeId], ref = REFERENCES[r.ref], i = servings === 4 ? 1 : 0;
    const all = parts(r), raw = all.find(p => p.raw);
    const zoneText = z => `Roast ${z.f}°F · ${z.t[i]} min`;
    const refText = z => `${z[0]}°F for ${z[1 + i]} min`;
    const n = nutrition(r);
    let prep = r.prep;
    if (servings === 4) prep = prep.replace('two single portions', 'four single portions').replace('two pieces', 'four pieces');
    return {
      name: r.name, kcal: n.kcal, protein: n.protein, servings, diet: diet(r),
      ingredients: all.map(p => `${amountText(p.amount * servings / 2)} ${unitText(p.amount * servings / 2, p.unit)} ${p.name}`).join('; ') + '.',
      prep, bottom: { title: zoneText(r.bottom), food: r.bottom.food }, top: { title: zoneText(r.top), food: r.top.food },
      cook: r.cook, finish: r.finish,
      safety: raw ? `${raw.id[0].toUpperCase() + raw.id.slice(1)}: ${raw.safe}°F in the thickest part and rest 3 min; cooked sides: 165°F.` : 'Heat everything to 165°F.',
      fullPan: servings === 4 ? 'Pans are full at 4 servings: stir halfway and add 5 to 10 min if the middle is not hot.' : '',
      ref: { title: ref.title, url: ref.url, settings: `bottom ${refText(ref.bottom)}, top ${refText(ref.top)}` }
    };
  }

  globalThis.MealLogic = { DAYS, DIETS, byId, parts, nutrition, diet, freezerReady, buyLabel, matches, findMeals, pickWeek, shoppingList, cartUrl, parseItem, amountText, unitText, card };
})();
