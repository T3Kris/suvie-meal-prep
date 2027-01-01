// Plain script (no imports) so index.html works when you just double-click it.
//
// INGREDIENTS
//   unit/pack : pack is how many units one Walmart package holds
//   kcal/pro  : per unit, estimates from typical labels
//   diet      : 'vegan' | 'vegetarian' | 'meat' (meat includes fish and shellfish)
//   gf        : true only when the product normally has no gluten ingredients
//   prep      : true when Walmart had no plain frozen version, so it needs pressing or draining.
//               Meals with prep items are picked last.
//   fresh     : true for meat that is rarely sold frozen. This is fine and is not picked last.
//               Every other main food must be a (Frozen) product.
//   meats     : 'pork' and/or 'beef', whenever the product may contain them
//   dairy     : true when the product contains milk, or may (some marinara has cheese)
//   seafood   : 'fish' or 'shellfish'
//   nuts      : true for peanuts, tree nuts, and coconut (not a true nut, but left out to be careful)
//   raw       : raw meat or fish. These recipes may never cook less than Suvie's own meal.
//   item      : Walmart item number. price is what walmart.com showed on 2027-01-01.
const I = (name, unit, pack, kcal, pro, diet, gf, item, price, product, extra = {}) =>
  ({ name, unit, pack, kcal, pro, diet, gf, item, price, product, ...extra });

const INGREDIENTS = {
  pork:        I('raw plain pork tenderloin', 'oz', 24, 31, 5.9, 'meat', true, '895966481', 8.57, 'Smithfield Fresh Pork Tenderloin, 2 count', { raw: true, safe: 145, fresh: true, meats: ['pork'] }),
  chicken:     I('raw frozen boneless chicken breast', 'oz', 48, 28, 6, 'meat', true, '10414680', 9.84, 'Great Value Boneless Skinless Chicken Breasts, 3 lb (Frozen)', { raw: true, safe: 165 }),
  salmon:      I('raw frozen skinless salmon', 'oz', 32, 59, 5.7, 'meat', true, '1469077193', 21.94, 'Marketside Skinless Atlantic Salmon Portions, 2 lb (Frozen)', { raw: true, safe: 145, seafood: 'fish' }),
  cod:         I('raw frozen cod fillets', 'oz', 32, 23, 5, 'meat', true, '49914105', 23.76, 'Great Value Wild Caught Skinless Cod Fillets, 2 lb (Frozen)', { raw: true, safe: 145, seafood: 'fish' }),
  shrimp:      I('frozen cooked large shrimp', 'oz', 12, 22, 5, 'meat', true, '36194994', 7.86, 'Great Value Cooked Large Tail-on Shrimp, 12 oz (Frozen)', { seafood: 'shellfish' }),
  meatballs:   I('frozen cooked Italian meatballs', 'oz', 32, 80, 4.3, 'meat', false, '14711314', 8.97, 'Great Value Fully Cooked Italian Style Meatballs, 32 oz (Frozen)', { meats: ['pork', 'beef'], dairy: true }),

  tofu:        I('extra firm tofu', 'oz', 16, 29, 3.1, 'vegan', true, '19131101402', 2.47, 'Marketside Organic Extra Firm Tofu, 16 oz', { prep: true }),
  crumbles:    I('frozen plant-based ground', 'oz', 13.7, 38, 5, 'vegan', false, '198945721', 4.92, "Gardein Plant-Based Ground Be'f, 13.7 oz (Frozen)"),
  edamame:     I('frozen shelled edamame', 'oz', 12, 35, 3.3, 'vegan', true, '328567678', 1.92, 'Great Value Edamame, 12 oz (Frozen)'),
  chickpeas:   I('drained canned chickpeas', 'oz', 9, 40, 2.1, 'vegan', true, '10534041', 0.92, 'Great Value Garbanzos Chick Peas, 15.5 oz can', { prep: true }),
  blackBeans:  I('drained canned black beans', 'oz', 9, 34, 2.2, 'vegan', true, '10534038', 0.92, 'Great Value Black Beans, 15 oz can', { prep: true }),
  kidneyBeans: I('drained canned kidney beans', 'oz', 9, 34, 2.3, 'vegan', true, '10534045', 0.92, 'Great Value Dark Red Kidney Beans, 15.5 oz can', { prep: true }),

  sweetPotato: I('Great Value frozen diced sweet potatoes', 'oz', 10, 24, 0.45, 'vegan', true, '106137651', 1.92, 'Great Value Diced Sweet Potatoes, 10 oz (Frozen)'),
  potatoes:    I('frozen diced potatoes', 'oz', 32, 23, 0.65, 'vegan', true, '10794791', 4.47, 'Ore-Ida Diced Hash Brown Potatoes, 32 oz (Frozen)'),
  greenBeans:  I('frozen green beans', 'oz', 12, 9, 0.5, 'vegan', true, '576704015', 0.98, 'Great Value Cut Green Beans, 12 oz (Frozen)'),
  broccoli:    I('frozen broccoli florets', 'oz', 12, 10, 0.8, 'vegan', true, '735585383', 1.22, 'Great Value Broccoli Florets, 12 oz (Frozen)'),
  kale:        I('frozen chopped kale', 'oz', 12, 12, 0.9, 'vegan', true, '627528064', 1.86, 'Great Value Chopped Kale, 12 oz (Frozen)'),
  peas:        I('frozen sweet peas', 'oz', 12, 22, 1.5, 'vegan', true, '443429457', 0.98, 'Great Value Sweet Peas, 12 oz (Frozen)'),
  peppers:     I('frozen pepper & onion blend', 'oz', 20, 8, 0.25, 'vegan', true, '539250805', 2.84, 'Great Value Pepper & Onion Blend, 20 oz (Frozen)'),
  santaFe:     I('frozen Santa Fe vegetable blend', 'oz', 16, 25, 1, 'vegan', true, '19967969754', 2.42, 'Great Value Santa Fe Blend, 16 oz (Frozen)'),
  cauliRice:   I('frozen riced cauliflower', 'oz', 12, 7, 0.55, 'vegan', true, '279573553', 2.24, 'Great Value Riced Cauliflower, 12 oz (Frozen)'),
  rice:        I('frozen cooked jasmine rice', 'oz', 20, 40, 0.8, 'vegan', true, '16587217949', 3.86, 'bettergoods Organic Jasmine Rice, 2 pouches, 20 oz (Frozen)'),
  tortellini:  I('frozen cheese tortellini', 'oz', 19, 82, 3.3, 'vegetarian', false, '20511545', 4.27, 'Great Value Cheese Tortellini, 19 oz (Frozen)', { dairy: true }),

  honeyDijon:  I('Great Value Honey Dijon Mustard', 'tbsp', 22, 30, 0.2, 'vegetarian', true, '326914635', 1.77, 'Great Value Honey Dijon Mustard, 12 oz'),
  herbButter:  I('garlic & herb butter', 'tbsp', 13, 80, 0, 'vegetarian', true, '32176759', 2.64, 'Land O Lakes Garlic & Herb Butter Spread, 6.5 oz', { dairy: true }),
  oliveOil:    I('olive oil', 'tbsp', 34, 120, 0, 'vegan', true, '10315102', 6.12, 'Great Value Extra Virgin Olive Oil, 17 fl oz'),
  sweetChili:  I('sweet chili sauce', 'tbsp', 18, 35, 0, 'vegan', true, '664860313', 3.92, 'Tabasco Sweet Chili Sauce, 11 oz (Gluten Free)'),
  teriyaki:    I('gluten-free teriyaki sauce', 'tbsp', 24, 5, 0.3, 'vegan', true, '351257238', 3.98, 'G Hughes Zero Sugar Teriyaki Sauce, 13 oz'),
  salsaVerde:  I('salsa verde', 'tbsp', 28, 5, 0, 'vegan', true, '10292961', 2.97, 'Herdez Salsa Verde Mild, 16 oz'),
  tahini:      I('tahini', 'tbsp', 20, 95, 3, 'vegan', true, '329202612', 5.78, 'Mighty Sesame Organic Tahini, 10.9 oz'),
  tzatziki:    I('tzatziki', 'tbsp', 30, 25, 0.4, 'vegetarian', true, '886189683', 5.96, 'Marketside Tzatziki Style Dip, 16 oz', { dairy: true }),
  tikka:       I('tikka masala sauce', 'oz', 15, 28, 0.5, 'vegetarian', true, '10420362', 4.72, "Patak's Tikka Masala Simmer Sauce, 15 oz", { dairy: true }),
  coconutMilk: I('canned coconut milk', 'fl oz', 13.66, 48, 0.5, 'vegan', true, '10309672', 4.00, 'Thai Kitchen Unsweetened Coconut Milk, 13.66 fl oz (Gluten Free)', { nuts: true }),
  tomatoes:    I('canned diced tomatoes', 'oz', 14.5, 6, 0.3, 'vegan', true, '10450990', 0.96, 'Great Value Diced Tomatoes, 14.5 oz can'),
  marinara:    I('marinara sauce', 'oz', 23, 12, 0.4, 'vegetarian', true, '952045923', 2.14, 'Great Value Marinara Pasta Sauce, 23 oz', { dairy: true }),
  mozzarella:  I('shredded mozzarella', 'oz', 8, 80, 7, 'vegetarian', true, '10452419', 1.97, 'Great Value Part-Skim Mozzarella, 8 oz', { dairy: true }),
  lemonPepper: I('lemon pepper seasoning', 'tsp', 40, 5, 0, 'vegan', true, '408264184', 1.14, 'Great Value Lemon & Pepper Seasoning, 4.25 oz'),
  cajun:       I('Cajun seasoning', 'tsp', 45, 5, 0, 'vegan', true, '14008709', 3.97, "Weber N'Orleans Cajun Seasoning, 5 oz (Gluten Free)"),
  curry:       I('curry powder', 'tsp', 28, 6, 0.2, 'vegan', true, '685605242', 2.12, 'Great Value Curry Powder, 2 oz'),
  chili:       I('chili powder', 'tsp', 32, 8, 0.3, 'vegan', true, '157643393', 1.14, 'Great Value Chili Powder, 3 oz')
};

// REFERENCES: real meal cards from blog.suvie.com, read on 2027-01-01.
// zone = [temperature F, minutes for 2 servings, minutes for 4 servings].
// Where Suvie lists several models, this is the longest time (Suvie 2.0 / 3.0).
const R = (title, slug, bottom, top, kcal, pro) => ({ title, url: 'https://blog.suvie.com/' + slug, bottom, top, kcal, pro });

const REFERENCES = {
  madeiraPork:    R('Madeira Mushroom Pork Filet', 'meal-card-madeira-mushroom-pork-filet', [350, 20, 25], [325, 25, 30], 440, 49),
  lemonHerbPork:  R('Lemon Herb Pork Tenderloin with Roasted Potatoes & Green Beans', 'lemon-herb-pork-tenderloin-with-roasted-potatoes-green-beans', [400, 15, 20], [325, 25, 30], 690, 53),
  parmPork:       R('Garlic Herb Pork Tenderloin with Garlic Parm Broccoli', 'meal-card-garlic-herb-pork-tenderloin-with-garlic-parm-broccoli', [325, 15, 20], [325, 25, 30], 510, 41),
  thaiChicken:    R('Thai Sweet Chili Chicken', 'meal-card-thai-sweet-chili-chicken', [325, 15, 20], [350, 27, 37], 490, 45),
  lemonChicken:   R('Lemon Pepper Chicken', 'meal-card-lemon-pepper-chicken', [375, 15, 20], [350, 27, 37], 610, 44),
  jerkChicken:    R('Jamaican Jerk Spiced Chicken', 'meal-card-jamaican-jerk-spiced-chicken', [325, 15, 20], [350, 27, 37], 520, 48),
  dijonChicken:   R('Crispy Dijon Chicken', 'meal-card-crispy-dijon-chicken', [350, 15, 20], [350, 34, 39], 460, 45),
  cilantroChicken:R('Cilantro Lime Chicken', 'meal-card-cilantro-lime-chicken', [350, 20, 25], [350, 27, 37], 420, 43),
  blackenedSalmon:R('Blackened Salmon with Pineapple Salsa', 'meal-card-blackened-salmon-with-pineapple-salsa', [325, 18, 25], [325, 18, 25], 670, 42),
  spicySalmon:    R('Sweet & Spicy Salmon with Cauliflower Rice', 'sweet-spicy-salmon-with-cauliflower-rice', [325, 15, 25], [325, 18, 25], 470, 37),
  orangeSalmon:   R('Orange Salmon with White Rice and Broccoli', 'meal-card-orange-salmon-with-white-rice-and-broccoli', [325, 18, 25], [325, 18, 25], 800, 41),
  teriyakiCod:    R('Teriyaki Glazed Cod with Rice and Roasted Broccoli', 'meal-card-teriyaki-glazed-cod-with-rice-and-roasted-broccoli', [325, 15, 20], [325, 13, 23], 470, 33),
  fajitaShrimp:   R('Fajita Shrimp Bowl', 'meal-card-fajita-shrimp-bowl', [325, 15, 20], [300, 10, 15], 640, 30),
  chiliShrimp:    R('Sweet Chili Glazed Shrimp', 'meal-card-sweet-chili-glazed-shrimp', [325, 15, 20], [300, 10, 15], 520, 33),
  meatballSubs:   R('Italian Meatball Subs with Green Beans', 'meal-card-italian-meatball-subs-with-green-beans', [325, 18, 25], [350, 30, 30], 650, 39),
  chana:          R('Chana Masala with Fragrant Rice', 'meal-card-chana-masala-with-fragrant-rice', [300, 7, 10], [350, 15, 25], 580, 20),
  tortelliniBake: R('Tortellini Sausage Pasta Bake', 'meal-card-tortellini-sausage-pasta-bake', [350, 10, 15], [300, 15, 25], 720, 36),
  yellowCurry:    R('Sweet Potato Yellow Curry', 'meal-card-sweet-potato-yellow-curry', [325, 10, 15], [350, 25, 30], 660, 11),
  goldenChickpea: R('Golden Chickpea Superfood Bowl', 'meal-card-golden-chickpea-superfood-bowl', [375, 15, 20], [350, 15, 20], 560, 19),
  rajma:          R('Red Bean Rajma', 'recipe-meal-card-red-bean-rajma', [325, 10, 15], [350, 15, 20], 520, 17),
  mapoTofu:       R('Mushroom Mapo Tofu with White Rice', 'meal-card-mushroom-mapo-tofu-with-white-rice', [300, 8, 40], [375, 30, 40], 480, 18),
  buddhaBowl:     R('Sweet Potato Buddha Bowl', 'meal-card-sweet-potato-buddha-bowl', [350, 20, 30], [350, 20, 30], 510, 15),
  soyChorizo:     R('Soy Chorizo Burrito Bowl', 'meal-card-soy-chorizo-burrito-bowl', [325, 15, 20], [350, 15, 20], 540, 23),
  veggieFajita:   R('Smoky Vegetarian Fajita Bowl', 'meal-card-smoky-vegetarian-fajita-bowl', [325, 15, 20], [350, 15, 20], 670, 31)
};

// RECIPES: amounts are totals for 2 servings; the app doubles them for 4.
// zone = { f: temperature, t: [minutes for 2, minutes for 4], food: what goes in that pan }
const Z = (f, t2, t4, food) => ({ f, t: [t2, t4], food });
const FISH_PREP = 'Keep two single portions (about 6 oz each) frozen; do not thaw. Bag each one with the seasoning.';
const CHICKEN_PREP = 'Pick two pieces near 6 oz and no thicker than 1 inch; keep them frozen.';

const RECIPES = [
  { id: 'honey-dijon-pork', name: 'Honey Dijon pork tenderloin', group: 'pork', ref: 'madeiraPork',
    use: { pork: 16, sweetPotato: 20, greenBeans: 8, herbButter: 2, honeyDijon: 3 },
    bottom: Z(400, 30, 35, 'Sweet potatoes + green beans'), top: Z(325, 30, 35, 'Pork + honey Dijon mustard'),
    prep: 'Cut pork into equal 8 oz pieces (about 1.5 inches thick); freeze separately with mustard. Keep sweet potatoes and beans frozen in separate bags.',
    cook: 'Spread sweet potatoes in pan; add beans for the final 15 min if you prefer firmer beans, or cook together for convenience.', finish: 'Toss vegetables with butter before serving.' },
  { id: 'lemon-pepper-pork', name: 'Lemon pepper pork & potatoes', group: 'pork', ref: 'lemonHerbPork',
    use: { pork: 16, potatoes: 14, greenBeans: 8, lemonPepper: 2, oliveOil: 1 },
    bottom: Z(400, 20, 25, 'Potatoes + green beans'), top: Z(325, 30, 35, 'Pork + lemon pepper'),
    prep: 'Cut pork into equal 8 oz pieces (about 1.5 inches thick). Rub with lemon pepper and freeze separately. Bag potatoes and beans together, frozen.',
    cook: 'Set pork on the roasting rack. Toss potatoes and beans with the oil and spread flat.', finish: 'Slice pork and spoon pan juices over the top.' },
  { id: 'garlic-butter-pork', name: 'Garlic butter pork & broccoli', group: 'pork', ref: 'parmPork',
    use: { pork: 16, broccoli: 12, cauliRice: 12, herbButter: 3 },
    bottom: Z(325, 20, 25, 'Broccoli + cauliflower rice'), top: Z(325, 30, 35, 'Pork'),
    prep: 'Cut pork into equal 8 oz pieces (about 1.5 inches thick); freeze separately. Keep broccoli and cauliflower rice frozen in one bag.',
    cook: 'Set pork on the roasting rack. Spread cauliflower rice in the pan with broccoli on top.', finish: 'Melt butter over the sliced pork and vegetables.' },

  { id: 'sweet-chili-chicken', name: 'Sweet chili chicken & broccoli', group: 'chicken', ref: 'thaiChicken',
    use: { chicken: 12, rice: 10, broccoli: 12, sweetChili: 4, oliveOil: 1 },
    bottom: Z(325, 18, 23, 'Jasmine rice + broccoli'), top: Z(350, 35, 42, 'Chicken + half the chili sauce'),
    prep: CHICKEN_PREP + ' Bag with half the sweet chili sauce. Bag rice and broccoli together.',
    cook: 'Set chicken on the roasting rack. Break up the rice, toss with broccoli and oil, and spread flat.', finish: 'Slice chicken and add the rest of the sauce (use sauce that never touched raw chicken).' },
  { id: 'lemon-pepper-chicken', name: 'Lemon pepper chicken & potatoes', group: 'chicken', ref: 'lemonChicken',
    use: { chicken: 12, potatoes: 14, greenBeans: 8, lemonPepper: 2, oliveOil: 1, herbButter: 1 },
    bottom: Z(375, 20, 25, 'Potatoes + green beans'), top: Z(350, 35, 42, 'Chicken + lemon pepper'),
    prep: CHICKEN_PREP + ' Bag with lemon pepper. Bag potatoes and beans together.',
    cook: 'Set chicken on the roasting rack. Toss potatoes and beans with the oil and spread flat.', finish: 'Toss vegetables with butter.' },
  { id: 'salsa-verde-chicken', name: 'Salsa verde chicken bowl', group: 'chicken', ref: 'jerkChicken',
    use: { chicken: 12, rice: 10, santaFe: 10, salsaVerde: 6, chili: 1, oliveOil: 1 },
    bottom: Z(325, 18, 23, 'Jasmine rice + Santa Fe blend'), top: Z(350, 35, 42, 'Chicken + chili powder'),
    prep: CHICKEN_PREP + ' Bag with chili powder. Bag rice and Santa Fe blend together.',
    cook: 'Set chicken on the roasting rack. Break up the rice, toss with vegetables and oil, and spread flat.', finish: 'Slice chicken over the rice and spoon on salsa verde.' },
  { id: 'honey-dijon-chicken', name: 'Honey Dijon chicken & peas', group: 'chicken', ref: 'dijonChicken',
    use: { chicken: 12, sweetPotato: 10, peas: 8, honeyDijon: 3, herbButter: 1 },
    bottom: Z(350, 20, 25, 'Sweet potatoes + peas'), top: Z(350, 36, 43, 'Chicken + honey Dijon mustard'),
    prep: CHICKEN_PREP + ' Bag with the mustard. Bag sweet potatoes and peas together.',
    cook: 'Set chicken on the roasting rack. Spread sweet potatoes and peas flat.', finish: 'Toss vegetables with butter.' },
  { id: 'cajun-chicken-tzatziki', name: 'Cajun chicken with tzatziki', group: 'chicken', ref: 'cilantroChicken',
    use: { chicken: 12, cauliRice: 12, greenBeans: 12, cajun: 2, oliveOil: 1, tzatziki: 4 },
    bottom: Z(350, 20, 25, 'Cauliflower rice + green beans'), top: Z(350, 35, 42, 'Chicken + Cajun seasoning'),
    prep: CHICKEN_PREP + ' Bag with Cajun seasoning. Bag cauliflower rice and beans together. Keep tzatziki in the fridge; do not freeze it.',
    cook: 'Set chicken on the roasting rack. Toss vegetables with the oil and spread flat.', finish: 'Slice chicken and top with cold tzatziki.' },

  { id: 'cajun-salmon', name: 'Cajun salmon & Santa Fe rice', group: 'fish', ref: 'blackenedSalmon',
    use: { salmon: 12, rice: 8, santaFe: 10, cajun: 2, oliveOil: 0.5 },
    bottom: Z(325, 20, 27, 'Jasmine rice + Santa Fe blend'), top: Z(325, 20, 27, 'Salmon + Cajun seasoning'),
    prep: FISH_PREP + ' Bag rice and Santa Fe blend together.',
    cook: 'Set salmon on the roasting rack. Break up the rice, toss with vegetables and oil, and spread flat.', finish: 'Add a squeeze of lemon if you have one.' },
  { id: 'sweet-chili-salmon', name: 'Sweet chili salmon & peas', group: 'fish', ref: 'spicySalmon',
    use: { salmon: 12, cauliRice: 12, peas: 6, sweetChili: 3, oliveOil: 0.5 },
    bottom: Z(325, 18, 27, 'Cauliflower rice + peas'), top: Z(325, 20, 27, 'Salmon'),
    prep: 'Keep two single portions (about 6 oz each) frozen; do not thaw. Bag cauliflower rice and peas together.',
    cook: 'Set salmon on the roasting rack and brush with the oil. Spread vegetables flat.', finish: 'Drizzle with sweet chili sauce.' },
  { id: 'teriyaki-salmon', name: 'Teriyaki salmon & broccoli', group: 'fish', ref: 'orangeSalmon',
    use: { salmon: 12, rice: 10, broccoli: 12, teriyaki: 4, oliveOil: 0.5 },
    bottom: Z(325, 20, 27, 'Jasmine rice + broccoli'), top: Z(325, 20, 27, 'Salmon + half the teriyaki'),
    prep: FISH_PREP.replace('Bag each one with the seasoning', 'Bag them with half of the teriyaki and save the rest') + ' Bag rice and broccoli together.',
    cook: 'Set salmon on the roasting rack. Break up the rice, toss with broccoli and oil, and spread flat.', finish: 'Add the rest of the teriyaki (use sauce that never touched raw fish).' },
  { id: 'teriyaki-cod', name: 'Teriyaki cod, rice & broccoli', group: 'fish', ref: 'teriyakiCod',
    use: { cod: 12, rice: 10, broccoli: 12, teriyaki: 4, oliveOil: 1 },
    bottom: Z(325, 18, 25, 'Jasmine rice + broccoli'), top: Z(325, 20, 27, 'Cod + half the teriyaki'),
    prep: FISH_PREP.replace('Bag each one with the seasoning', 'Bag them with half of the teriyaki and save the rest') + ' Bag rice and broccoli together.',
    cook: 'Set cod on the roasting rack. Break up the rice, toss with broccoli and oil, and spread flat.', finish: 'Add the rest of the teriyaki (use sauce that never touched raw fish).' },
  { id: 'cajun-cod', name: 'Light Cajun cod & green beans', group: 'fish', ref: 'teriyakiCod',
    use: { cod: 12, cauliRice: 12, greenBeans: 12, cajun: 2, herbButter: 2 },
    bottom: Z(325, 20, 27, 'Cauliflower rice + green beans'), top: Z(325, 20, 27, 'Cod + Cajun seasoning'),
    prep: FISH_PREP + ' Bag cauliflower rice and beans together.',
    cook: 'Set cod on the roasting rack. Spread vegetables flat.', finish: 'Melt butter over the fish and vegetables.' },
  { id: 'shrimp-fajita-bowl', name: 'Shrimp fajita bowl', group: 'shrimp', ref: 'fajitaShrimp',
    use: { shrimp: 12, rice: 8, santaFe: 10, cajun: 1, salsaVerde: 4, oliveOil: 1 },
    bottom: Z(325, 18, 23, 'Jasmine rice + Santa Fe blend'), top: Z(300, 12, 17, 'Cooked shrimp + Cajun seasoning'),
    prep: 'Keep shrimp frozen in its own bag with the seasoning. Bag rice and Santa Fe blend together.',
    cook: 'Spread shrimp in one layer. Break up the rice, toss with vegetables and oil, and spread flat.', finish: 'Pull off shrimp tails and spoon on salsa verde.' },
  { id: 'sweet-chili-shrimp', name: 'Sweet chili shrimp & edamame', group: 'shrimp', ref: 'chiliShrimp',
    use: { shrimp: 12, rice: 10, edamame: 6, sweetChili: 4 },
    bottom: Z(325, 18, 23, 'Jasmine rice + edamame'), top: Z(300, 12, 17, 'Cooked shrimp'),
    prep: 'Keep shrimp frozen in its own bag. Bag rice and edamame together.',
    cook: 'Spread shrimp in one layer. Break up the rice, toss with edamame, and spread flat.', finish: 'Pull off shrimp tails and drizzle with sweet chili sauce.' },
  { id: 'italian-meatballs', name: 'Italian meatballs & green beans', group: 'beef & pork', ref: 'meatballSubs',
    use: { meatballs: 10, marinara: 10, mozzarella: 2, greenBeans: 16, oliveOil: 0.5 },
    bottom: Z(325, 20, 27, 'Green beans'), top: Z(350, 30, 35, 'Meatballs + marinara'),
    prep: 'Freeze meatballs and marinara flat in one bag. Keep beans and cheese in separate bags.',
    cook: 'Spread meatballs in one layer and cover with sauce. Toss beans with the oil.', finish: 'Sprinkle on mozzarella and let it melt for 2 min.' },

  { id: 'tikka-chickpeas', name: 'Tikka masala chickpeas', group: 'vegetarian', ref: 'chana',
    use: { chickpeas: 9, tikka: 10, peas: 6, rice: 10 },
    bottom: Z(325, 12, 17, 'Jasmine rice + 1 tbsp water per 2 servings'), top: Z(350, 30, 38, 'Chickpeas + peas + tikka sauce'),
    prep: 'Drain and rinse chickpeas. Freeze flat in one bag with the sauce and peas. Keep rice frozen in its own bag.',
    cook: 'Break up the chickpea slab in the pan. Cover the rice pan with foil.', finish: 'Stir and spoon over the rice.' },
  { id: 'cheese-tortellini', name: 'Cheese tortellini marinara & broccoli', group: 'vegetarian', ref: 'tortelliniBake',
    use: { tortellini: 10, marinara: 14, mozzarella: 2, broccoli: 12 },
    bottom: Z(350, 18, 23, 'Broccoli'), top: Z(350, 35, 42, 'Tortellini + marinara + ¼ cup water per 2 servings'),
    prep: 'No boiling. Bag frozen tortellini on its own. Freeze marinara flat in a second bag. Keep cheese and broccoli in separate bags.',
    cook: 'Spread tortellini in one layer, cover completely with sauce and water, and cover the pan with foil.', finish: 'Stir, sprinkle on mozzarella and let it melt for 2 min.' },

  { id: 'coconut-curry', name: 'Coconut chickpea & sweet potato curry', group: 'vegan', ref: 'yellowCurry',
    use: { sweetPotato: 10, chickpeas: 9, greenBeans: 6, coconutMilk: 6, curry: 2, rice: 10 },
    bottom: Z(325, 12, 17, 'Jasmine rice + 1 tbsp water per 2 servings'), top: Z(350, 32, 40, 'Vegetables + chickpeas + coconut curry'),
    prep: 'Stir curry powder into the coconut milk. Freeze flat with drained chickpeas, sweet potatoes and beans. Keep rice in its own bag.',
    cook: 'Break up the curry slab in the pan. Cover the rice pan with foil.', finish: 'Stir, salt to taste, and spoon over the rice.' },
  { id: 'golden-chickpea-bowl', name: 'Golden chickpea & kale bowl', group: 'vegan', ref: 'goldenChickpea',
    use: { chickpeas: 9, sweetPotato: 16, kale: 6, curry: 2, oliveOil: 1, tahini: 2 },
    bottom: Z(375, 22, 28, 'Sweet potatoes + kale'), top: Z(350, 20, 25, 'Chickpeas + curry powder + oil'),
    prep: 'Drain and dry chickpeas, toss with curry powder and oil, and freeze flat. Bag sweet potatoes and kale together.',
    cook: 'Spread chickpeas in one layer. Spread vegetables flat.', finish: 'Thin tahini with a little warm water and drizzle over.' },
  { id: 'kidney-bean-rajma', name: 'Kidney bean rajma & rice', group: 'vegan', ref: 'rajma',
    use: { kidneyBeans: 18, tomatoes: 14.5, curry: 2, chili: 1, oliveOil: 1, rice: 10 },
    bottom: Z(325, 12, 17, 'Jasmine rice + 1 tbsp water per 2 servings'), top: Z(350, 32, 40, 'Beans + tomatoes + spices'),
    prep: 'Drain and rinse beans. Mix with tomatoes, spices and oil; freeze flat in one bag. Keep rice in its own bag.',
    cook: 'Break up the bean slab in the pan. Cover the rice pan with foil.', finish: 'Mash a few beans to thicken and spoon over the rice.' },
  { id: 'teriyaki-tofu', name: 'Teriyaki tofu & broccoli', group: 'vegan', ref: 'mapoTofu',
    use: { tofu: 16, broccoli: 12, teriyaki: 4, oliveOil: 1, rice: 10 },
    bottom: Z(300, 12, 40, 'Jasmine rice + 1 tbsp water per 2 servings'), top: Z(375, 32, 40, 'Tofu + broccoli + teriyaki'),
    prep: 'Press tofu 15 min and cut into 1-inch cubes. Freeze flat with teriyaki and oil. Keep broccoli and rice in separate bags.',
    cook: 'Spread tofu and broccoli in one layer. Cover the rice pan with foil.', finish: 'Toss tofu in the pan sauce.' },
  { id: 'edamame-buddha-bowl', name: 'Edamame Buddha bowl', group: 'vegan', ref: 'buddhaBowl',
    use: { sweetPotato: 12, rice: 10, broccoli: 10, kale: 6, edamame: 10, tahini: 2 },
    bottom: Z(350, 22, 32, 'Broccoli + kale + edamame'), top: Z(350, 22, 32, 'Sweet potatoes + jasmine rice'),
    prep: 'Bag rice and sweet potatoes together. Bag broccoli, kale and edamame together.',
    cook: 'Break up the rice. Spread both pans flat.', finish: 'Thin tahini with a little warm water and drizzle over.' },
  { id: 'plant-burrito-bowl', name: 'Plant-based burrito bowl', group: 'vegan', ref: 'soyChorizo',
    use: { crumbles: 12, rice: 10, santaFe: 12, chili: 2, salsaVerde: 4 },
    bottom: Z(325, 18, 23, 'Jasmine rice + Santa Fe blend'), top: Z(350, 20, 25, 'Plant-based ground + chili powder'),
    prep: 'Bag plant-based ground with the chili powder, frozen. Bag rice and Santa Fe blend together.',
    cook: 'Spread plant-based ground in one layer. Break up the rice and spread flat with the vegetables.', finish: 'Spoon on salsa verde.' },
  { id: 'black-bean-fajita', name: 'Smoky black bean fajita bowl', group: 'vegan', ref: 'veggieFajita',
    use: { blackBeans: 18, peppers: 12, chili: 2, oliveOil: 1, rice: 10, salsaVerde: 4 },
    bottom: Z(325, 15, 20, 'Jasmine rice + 1 tbsp water per 2 servings'), top: Z(350, 28, 35, 'Black beans + peppers & onions'),
    prep: 'Drain and rinse beans. Mix with chili powder and oil; freeze flat with the peppers and onions. Keep rice in its own bag.',
    cook: 'Break up the bean slab and spread flat. Cover the rice pan with foil.', finish: 'Spoon on salsa verde.' }
];

globalThis.MealData = { INGREDIENTS, REFERENCES, RECIPES };
