import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/data.js';
import '../js/logic.js';
const { INGREDIENTS, REFERENCES, RECIPES } = globalThis.MealData;
const L = globalThis.MealLogic;

// Packets are often named after the dish. "(no beef in it)" on a product says the word is only a name.
const labelText = i => {
  const m = i.product.match(/\(no (\w+) in it\)/);
  const text = i.product + ' ' + i.name;
  return m ? text.replace(new RegExp(m[1], 'gi'), '') : text;
};

test('every recipe uses known ingredients and a real Suvie reference', () => {
  assert.equal(new Set(RECIPES.map(r => r.id)).size, RECIPES.length);
  for (const r of RECIPES) {
    assert.ok(REFERENCES[r.ref], r.id);
    for (const id of Object.keys(r.use)) assert.ok(INGREDIENTS[id], `${r.id}: ${id}`);
  }
  for (const ref of Object.values(REFERENCES)) assert.match(ref.url, /^https:\/\/blog\.suvie\.com\/[a-z0-9-]+$/);
});

test('SAFETY: no zone is cooler or shorter than the Suvie meal it is based on', () => {
  for (const r of RECIPES) for (const zone of ['bottom', 'top']) {
    const [f, t2, t4] = REFERENCES[r.ref][zone];
    assert.ok(r[zone].f >= f, `${r.id} ${zone} temperature`);
    assert.ok(r[zone].t[0] >= t2, `${r.id} ${zone} 2 servings`);
    assert.ok(r[zone].t[1] >= t4, `${r.id} ${zone} 4 servings`);
  }
});

test('SAFETY: raw meat and fish print the right temperature', () => {
  for (const r of RECIPES) {
    const raw = L.parts(r).filter(p => p.raw);
    const text = L.card(r.id, 2).safety;
    for (const p of raw) assert.ok(text.includes(p.safe + '°F in the thickest part'), r.id);
    if (!raw.length) assert.match(text, /165°F/);
  }
  assert.equal(INGREDIENTS.chicken.safe, 165);
});

test('diet labels come from ingredients', () => {
  const d = id => { const { vegan, vegetarian, glutenFree } = L.diet(L.byId[id]); return { vegan, vegetarian, glutenFree }; };
  assert.deepEqual(d('honey-dijon-pork'), { vegan: false, vegetarian: false, glutenFree: true });
  assert.deepEqual(d('cheese-tortellini'), { vegan: false, vegetarian: true, glutenFree: false });
  assert.deepEqual(d('teriyaki-tofu'), { vegan: true, vegetarian: true, glutenFree: true });
  for (const r of RECIPES) if (r.group === 'vegan') assert.ok(L.diet(r).vegan, r.id);
});

test('filters are respected, alone and together', () => {
  const f = { minProtein: 25, maxCalories: 650, vegan: true, glutenFree: true };
  const found = L.findMeals(f);
  assert.ok(found.length >= 2);
  for (const r of found) {
    const n = L.nutrition(r);
    assert.ok(n.protein >= 25 && n.kcal <= 650 && L.diet(r).vegan && L.diet(r).glutenFree);
  }
  assert.equal(L.findMeals({ minProtein: 500 }).length, 0);
  assert.equal(L.findMeals({}).length, RECIPES.length);
});

test('no fish, no shellfish and nut free leave out the right meals', () => {
  const uses = (filters, id) => L.findMeals(filters).some(r => id in r.use);
  for (const id of ['salmon', 'cod']) {
    assert.ok(!uses({ noFish: true }, id), id);
    assert.ok(uses({ noShellfish: true }, id), id);
  }
  assert.ok(uses({ noFish: true }, 'shrimp'));
  assert.ok(!uses({ noShellfish: true }, 'shrimp'));
  assert.ok(L.findMeals({ noFish: true, noShellfish: true }).every(r => !L.parts(r).some(p => p.seafood)));
  assert.ok(!uses({ nutFree: true }, 'coconutMilk'));
  for (const [id, i] of Object.entries(INGREDIENTS)) {
    const text = labelText(i);
    if (/salmon|cod\b|tuna|tilapia|pollock|fish/i.test(text)) assert.equal(i.seafood, 'fish', id);
    if (/shrimp|crab|lobster|scallop/i.test(text)) assert.equal(i.seafood, 'shellfish', id);
    if (/peanut|almond|cashew|walnut|pecan|pistachio|hazelnut|coconut|macadamia/i.test(text)) assert.ok(i.nuts, id);
  }
  assert.equal(L.pickWeek(Object.fromEntries(L.DIETS.map(k => [k, true])), 7).length, 7);
});

test('no pork, no beef and dairy free leave out the right meals', () => {
  const uses = (filters, id) => L.findMeals(filters).some(r => id in r.use);
  assert.ok(!uses({ noPork: true }, 'pork') && !uses({ noPork: true }, 'meatballs'));
  assert.ok(uses({ noBeef: true }, 'pork') && !uses({ noBeef: true }, 'meatballs'));
  for (const id of ['herbButter', 'tzatziki', 'tikka', 'mozzarella', 'tortellini', 'meatballs', 'scampiMix', 'gravyMix']) assert.ok(!uses({ dairyFree: true }, id), id);
  for (const [id, i] of Object.entries(INGREDIENTS)) {
    const text = labelText(i);
    if (i.diet === 'vegan') assert.ok(!i.dairy && !i.meats && !i.seafood, id);
    if (/butter|cheese|mozzarella|tzatziki|yogurt|cream/i.test(text)) assert.ok(i.dairy, id);
    if (/\bpork|bacon|ham\b|sausage/i.test(text)) assert.ok(i.meats.includes('pork'), id);
    if (/\bbeef/i.test(text)) assert.ok(i.meats.includes('beef'), id);
  }
});

// From the real ingredient lists on walmart.com, read 2027-01-01.
test('packets and sauces with hidden wheat, milk or meat are left out', () => {
  const left = (filter, ids) => { for (const r of L.findMeals({ [filter]: true })) for (const id of ids) assert.ok(!(id in r.use), `${filter}: ${r.id} has ${id}`); };
  left('glutenFree', ['fajitaMix', 'chiliMix', 'takeoutMix', 'gravyMix', 'buffaloMix', 'plantSteak', 'tortellini', 'meatballs', 'tzatziki']);
  left('vegan', ['bbq', 'honeyDijon', 'scampiMix', 'gravyMix', 'tzatziki']);
  left('vegetarian', ['gravyMix', 'tzatziki']);
  left('noPork', ['gravyMix', 'tzatziki']);
  left('noBeef', ['gravyMix', 'tzatziki']);
});

test('seasoning packets: half for two servings, whole for four', () => {
  const withPacket = RECIPES.filter(r => L.parts(r).some(p => p.unit === 'packet'));
  assert.ok(withPacket.length >= 15);
  assert.match(L.card('taco-chicken-bowl', 2).ingredients, /½ packet taco seasoning/);
  assert.match(L.card('taco-chicken-bowl', 4).ingredients, /1 packet taco seasoning/);
  const [mix] = L.shoppingList(['taco-chicken-bowl', 'taco-cod-bowl', 'taco-shrimp'], 2).filter(l => l.id === 'tacoMix');
  assert.equal(mix.packs, 2);
  assert.equal(L.unitText(mix.need, mix.unit), 'packets');
});

test('a week has no repeats when there is enough choice, and repeats when there is not', () => {
  assert.equal(new Set(L.pickWeek({}, 7)).size, 7);
  assert.equal(L.pickWeek({ vegan: true, minProtein: 30 }, 7).length, 7);
  assert.deepEqual(L.pickWeek({ minProtein: 500 }, 7), []);
});

test('FROZEN FIRST: main foods are bought frozen and nothing needs boiling', () => {
  const pantry = ['marinara', 'tikka', 'coconutMilk', 'tomatoes', 'mozzarella', 'enchilada'];
  for (const [id, i] of Object.entries(INGREDIENTS)) {
    if (i.prep || i.fresh || pantry.includes(id) || ['tbsp', 'tsp', 'packet'].includes(i.unit)) continue;
    assert.match(i.product, /\(Frozen\)/, id);
  }
  for (const r of RECIPES) assert.doesNotMatch(r.prep, /\bboil (the|pasta|penne|rice)/i, r.id);
  for (let n = 0; n < 50; n++) assert.ok(L.pickWeek({}, 7).every(id => L.freezerReady(L.byId[id])));
  const pork = L.byId['honey-dijon-pork'];
  assert.equal(L.buyLabel(pork), 'Fresh meat, rest frozen');
  assert.ok(Array.from({ length: 50 }, () => L.pickWeek({}, 7)).flat().some(id => L.byId[id].group === 'pork'));
  const vegan = L.pickWeek({ vegan: true }, 5);
  assert.ok(vegan.slice(0, 2).every(id => L.freezerReady(L.byId[id])));
  assert.equal(new Set(vegan).size, 5);
});

test('nutrition is believable and matches the sample card', () => {
  assert.equal(L.nutrition(L.byId['honey-dijon-pork']).kcal, 650);
  for (const r of RECIPES) {
    const n = L.nutrition(r);
    assert.ok(n.kcal >= 250 && n.kcal <= 800, `${r.id} ${n.kcal}`);
    assert.ok(n.protein >= 15 && n.protein <= 65, `${r.id} ${n.protein}`);
  }
});

test('shopping list combines meals and rounds up to whole packages', () => {
  const list = L.shoppingList(['honey-dijon-pork', 'honey-dijon-chicken'], 2);
  const get = id => list.find(l => l.id === id);
  assert.equal(get('sweetPotato').need, 30);
  assert.equal(get('sweetPotato').packs, 3);
  assert.equal(get('honeyDijon').packs, 1);
  assert.equal(L.shoppingList(['honey-dijon-pork'], 4).find(l => l.id === 'pork').packs, 2);
});

test('cart link only adds items, skips what you have, and uses swaps', () => {
  const list = L.shoppingList(['honey-dijon-pork'], 2, { have: { herbButter: true }, swaps: { greenBeans: '54049486' }, qty: { pork: 3 } });
  const url = new URL(L.cartUrl(list, '5435'));
  assert.equal(url.origin + url.pathname, 'https://www.walmart.com/sc/cart/addToCart');
  const items = url.searchParams.get('items').split(',');
  assert.ok(items.includes('895966481_3') && items.includes('106137651_2') && items.includes('54049486'));
  assert.ok(!items.some(i => i.startsWith(INGREDIENTS.herbButter.item)));
  assert.equal(url.searchParams.get('storeId'), '5435');
  assert.doesNotMatch(url.href, /checkout|buynow/i);
  assert.equal(L.cartUrl([], ''), null);
  assert.ok(L.cartUrl(L.shoppingList(RECIPES.map(r => r.id), 4)).length < 2000);
});

test('product links are read strictly', () => {
  assert.equal(L.parseItem('https://www.walmart.com/ip/Great-Value-Edamame/328567678?x=1'), '328567678');
  assert.equal(L.parseItem('walmart.com/ip/328567678'), '328567678');
  assert.equal(L.parseItem(' 328567678 '), '328567678');
  for (const bad of ['', 'edamame', 'https://evil.example/ip/328567678', 'javascript:alert(1)']) assert.equal(L.parseItem(bad), null);
});

test('cards scale for four servings', () => {
  const two = L.card('honey-dijon-pork', 2), four = L.card('honey-dijon-pork', 4);
  assert.match(two.ingredients, /^16 oz raw plain pork/);
  assert.match(four.ingredients, /^32 oz raw plain pork/);
  assert.equal(two.bottom.title, 'Roast 400°F · 30 min');
  assert.equal(two.top.title, 'Roast 325°F · 30 min');
  assert.equal(two.ref.title, 'Madeira Mushroom Pork Filet');
});
