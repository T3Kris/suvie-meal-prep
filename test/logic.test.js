import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/data.js';
import '../js/logic.js';
const { INGREDIENTS, REFERENCES, RECIPES } = globalThis.MealData;
const L = globalThis.MealLogic;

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
  const d = id => L.diet(L.byId[id]);
  assert.deepEqual(d('honey-dijon-pork'), { vegan: false, vegetarian: false, glutenFree: true });
  assert.deepEqual(d('penne-marinara'), { vegan: false, vegetarian: true, glutenFree: false });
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

test('a week has no repeats when there is enough choice, and repeats when there is not', () => {
  assert.equal(new Set(L.pickWeek({}, 7)).size, 7);
  assert.equal(L.pickWeek({ vegan: true, minProtein: 30 }, 7).length, 7);
  assert.deepEqual(L.pickWeek({ minProtein: 500 }, 7), []);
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
