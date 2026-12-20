// Recipe book (PRD 6.8): 13 air-fryer recipes and the frozen quick-meal starting list.
export const RECIPES = [
  { id: 'r1', name: 'Chicken breast and rice', icon: 'food', ing: ['1 chicken breast (8 oz raw)', 'Oil spray, salt, pepper, garlic powder', '1 microwave rice pouch'],
    steps: ['Pat the chicken dry, spray with oil and season both sides.', 'Air fry at 380°F for 18–20 min, flip halfway.', 'Check it is 165°F inside, rest 3 min.', 'Microwave the rice pouch 90 sec and serve.'], protein: 55, cal: 600, time: 25 },
  { id: 'r2', name: 'Crispy chicken thighs and rice', icon: 'food', ing: ['2 boneless chicken thighs', 'Seasoning (salt, pepper, paprika)', '1 microwave rice pouch'],
    steps: ['Season the thighs all over.', 'Air fry at 380°F for 18–20 min, flip halfway.', 'Microwave the rice pouch 90 sec.', 'Slice and serve over the rice.'], protein: 45, cal: 700, time: 25 },
  { id: 'r3', name: 'Chicken tenders', icon: 'food', ing: ['2 chicken breasts cut in strips', '1 egg', '1 cup breadcrumbs'],
    steps: ['Beat the egg in a bowl; put breadcrumbs in another.', 'Dip each strip in egg, then coat in crumbs.', 'Spray with oil, air fry at 400°F for 10–12 min, flip halfway.', 'Serve with your favorite sauce.'], protein: 60, cal: 650, time: 20 },
  { id: 'r4', name: 'Chicken quesadilla', icon: 'sandwich', ing: ['1 cup cooked chicken', '2 tortillas', '1/2 cup shredded cheese'],
    steps: ['Spread cheese and chicken over one tortilla.', 'Top with the second tortilla (or fold one in half).', 'Air fry at 375°F for 6–8 min, flip halfway.', 'Cut into wedges.'], protein: 45, cal: 650, time: 10 },
  { id: 'r5', name: 'Egg bites', icon: 'egg', ing: ['4 eggs', '1/4 cup shredded cheese', '2 slices ham, chopped'],
    steps: ['Whisk the eggs with the cheese and ham.', 'Pour into silicone cups.', 'Air fry at 300°F for 12–14 min until set.', 'Cool 2 min before popping out.'], protein: 35, cal: 450, time: 15 },
  { id: 'r6', name: 'Hard-boiled eggs (snack)', icon: 'egg', ing: ['3 eggs'],
    steps: ['Place eggs straight in the basket.', 'Air fry at 270°F for 15 min.', 'Move to cold water for 5 min, then peel.'], protein: 18, cal: 210, time: 15 },
  { id: 'r7', name: 'Cheeseburgers', icon: 'burger', ing: ['2 beef patties (1/4 lb each)', '2 slices cheese', '2 buns'],
    steps: ['Season the patties with salt and pepper.', 'Air fry at 375°F for 8–10 min, flip halfway.', 'Add cheese for the last minute.', 'Serve on buns.'], protein: 50, cal: 900, time: 12 },
  { id: 'r8', name: 'Steak bites and rice', icon: 'bowl', ing: ['8 oz sirloin, cubed', 'Oil, salt, garlic powder', '1 microwave rice pouch'],
    steps: ['Toss steak cubes in oil, salt and garlic powder.', 'Air fry at 400°F for 7–9 min, shake halfway.', 'Microwave the rice pouch 90 sec.', 'Serve the steak over rice.'], protein: 50, cal: 700, time: 15 },
  { id: 'r9', name: 'Ham and cheese toastie', icon: 'sandwich', ing: ['2 slices bread', '3 slices ham', '2 slices cheese', 'Butter'],
    steps: ['Build the sandwich with ham and cheese inside.', 'Butter the outside of both slices.', 'Air fry at 370°F for 7–8 min, flip halfway.'], protein: 30, cal: 500, time: 10 },
  { id: 'r10', name: 'Pepperoni tortilla pizza', icon: 'pizza', ing: ['1 large tortilla', '2 tbsp pizza sauce', '1/2 cup mozzarella', '15 pepperoni'],
    steps: ['Spread sauce on the tortilla.', 'Top with mozzarella and pepperoni.', 'Air fry at 375°F for 5–6 min until bubbly.'], protein: 25, cal: 550, time: 8 },
  { id: 'r11', name: 'Chicken sausage and potatoes', icon: 'bowl', ing: ['2 precooked chicken sausages, sliced', '1 potato, cubed', 'Oil, seasoning'],
    steps: ['Toss potato cubes in oil and seasoning.', 'Air fry at 400°F for 12 min.', 'Add sausage slices and cook 5 more min.', 'Shake and serve.'], protein: 28, cal: 550, time: 20 },
  { id: 'r12', name: 'Frozen meatballs and rice', icon: 'bowl', ing: ['8 frozen precooked meatballs', '1 microwave rice pouch', 'BBQ sauce (optional)'],
    steps: ['Air fry the meatballs at 380°F for 10–12 min, shake halfway.', 'Microwave the rice pouch 90 sec.', 'Toss meatballs in BBQ sauce if you want.', 'Serve over rice.'], protein: 30, cal: 650, time: 15 },
  { id: 'r13', name: 'Chicken wings', icon: 'food', ing: ['1 lb chicken wings', 'Salt, pepper, garlic powder'],
    steps: ['Pat wings very dry and season.', 'Air fry at 380°F for 20 min, shaking twice.', 'Turn up to 400°F for 5 min to crisp.'], protein: 60, cal: 700, time: 25 },
];
// Calories are approximate (from reviews/labels, Dec 2026); every item is editable or rescannable.
export const FROZEN_DEFAULT = [
  { id: 'z1', name: 'Real Good Foods Chicken Burrito Bowl', protein: 36, cal: 430, barcode: '' },
  { id: 'z2', name: 'Healthy Choice Max Tex Mex Chicken', protein: 33, cal: 400, barcode: '' },
  { id: 'z3', name: 'Kevin’s Natural Foods Chicken Burrito Bowl', protein: 28, cal: 390, barcode: '' },
  { id: 'z4', name: 'Banquet Buffalo-Style Chicken Mac ‘N Cheese', protein: 26, cal: 560, barcode: '' },
];
export function frozenList(state) { return state.frozen || FROZEN_DEFAULT.map(x => ({ ...x })); }
