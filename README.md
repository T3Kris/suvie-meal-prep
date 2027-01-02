# Suvie Meal Prep Planner

Plan a week of freezer meals for your [Suvie](https://www.suvie.com), fill your Walmart cart in one click, and print a prep and cook card for each meal.

![The planner with a week of meals](docs/planner.png)

## Get started

**Use it online:** https://t3kris.github.io/suvie-meal-prep/

Or keep your own copy:

1. On this page, press **Code**, then **Download ZIP**, and unzip it.
2. Double-click `index.html`. It opens in your web browser.

There is nothing to install, no account to create and no cost.

## How it works

### 1. Plan your meals

Set any limits you want, then press **Plan my meals**:

- Minimum protein and maximum calories per person
- Vegan, vegetarian, gluten free, dairy free or nut free
- No pork or no beef
- No fish (leaves out salmon and cod) and no shellfish (leaves out shrimp). Turn on both to leave out all seafood
- One to seven meals, for 2 or 4 servings

The planner picks from 56 built-in meals and mixes up the proteins. You can swap, choose or remove any meal.

**Frozen comes first.** Rice, pasta, vegetables, chicken, fish and shrimp are all bought frozen, and nothing needs boiling. Pork tenderloin comes fresh, since it is rarely sold frozen. Meals marked **Some prep** use tofu or canned beans and are picked last.

**Seasoning packets keep it quick.** Many meals use a taco, fajita, jerk, Buffalo, gravy or similar packet. Use half a packet for 2 servings or a whole one for 4. Clip leftover halves shut and use them within a few weeks.

### 2. Fill your Walmart cart

The planner adds up the ingredients for the whole week and works out how many packages to buy. Check off what you already have, then press **Add to my Walmart cart**. Sign in to walmart.com in the same browser first.

This opens [Walmart's own add-to-cart link](https://walmart.io/apidocs/atc/add-to-cart) in a new tab. **The planner never checks out or pays, and it never sees your Walmart password.** You review the cart and place the order yourself.

If a product is out of stock or you prefer another brand, press **Change** and paste a link to a different Walmart product.

### 3. Prep and cook

Press **Print cards** to get two cards per page. Each card shows the ingredients, how to pack the meal for the freezer, and the temperature and time for each Suvie zone.

![A prep and cook card](docs/card.png)

Cook with **MyCook** using the times on the card. Each card also links to the closest real Suvie meal and lists Suvie's own settings. Those settings are often for smaller portions, so check the temperature if you use them.

## Please read before cooking

- **Use a food thermometer.** The recipes have not been test-cooked. Cook pork and fish to 145°F and rest 3 minutes. Cook chicken, and heat everything else, to 165°F.
- **Check every label.** Vegan, gluten-free, dairy-free and nut-free choices come from product ingredient lists, checked on January 1, 2027 for the packets and most sauces. They do not cover “may contain” warnings, and recipes change. Nut free also leaves out coconut, to be careful. If you swap a product, the labels here no longer apply to it. This matters most for allergies and celiac disease.
- **Calories and protein are estimates.**
- **Prices and product numbers were checked on January 1, 2027.** Prices and stock vary by store.

## Privacy

Your plan is saved only in your own browser. The planner has no server and no tracking. Walmart receives your list only when you press the cart button.

## Add your own meals

Meals live in [`js/data.js`](js/data.js):

1. Add any new ingredient to `INGREDIENTS`, choosing a frozen product when there is one, and including its Walmart item number (the number at the end of the product's web address). Read its real ingredient list first: packets often hide wheat or milk.
2. Add the closest Suvie meal to `REFERENCES`, with its published settings.
3. Add your meal to `RECIPES`.
4. With [Node.js](https://nodejs.org) 20 or newer, run `npm test`.

The tests fail if a meal cooks cooler or shorter than the Suvie meal it is based on. Diet and allergy choices are worked out from the ingredients.

| File | What it does |
| --- | --- |
| `index.html`, `css/styles.css` | The page and its print layout |
| `js/data.js` | Ingredients, Suvie reference meals and recipes |
| `js/logic.js` | Filters, shopping list, cart link and card text |
| `js/app.js` | Buttons and display |
| `test/logic.test.js` | Automated checks |

## License

The code is free to use, change and share under the [MIT License](LICENSE). The fonts have their own license, noted below.

## Credits

Cook settings for the reference meals come from the [Suvie blog](https://blog.suvie.com). The Montserrat and Varela Round fonts are used under the SIL Open Font License, included in `fonts/`.

This is an independent project. It is not affiliated with or endorsed by Suvie or Walmart.
