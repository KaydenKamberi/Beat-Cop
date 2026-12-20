# Beat Cop — PRD

Dec 19, 2026 · @Kayden

## 1. Overview

**Beat Cop** is a detective-noir pixel-art workout app that gets Kayden ready for the San Diego County Sheriff’s Explorer academy this summer. It knows what day it is, shows today’s workout (“today’s case”), tracks workouts and streaks, sets protein and calorie targets that adjust each month, and has a small recipe book.

- **User:** Kayden (single user)
- **Platform:** a mobile-first web app on GitHub Pages, added to the iPhone home screen as a PWA
- **Data:** stored on the phone only (localStorage). No accounts, no backend
- **Deadline:** Sheriff Explorer summer academy start date (set in settings)

## 2. Goals

1. Follow the routine consistently until summer (streak-driven).
2. Build muscle: gain weight steadily with enough protein.
3. Hit the 3-month targets: 15+ push-ups, 40+ squats, a 60-sec wall sit, 1 pull-up, and a mile without stopping.

## 3. Starting stats (baseline diagnostic, Dec 19 2026)

| Test | Result |
| --- | --- |
| Push-ups | 3 |
| Squats | 20 |
| Plank | 35 sec |
| Sit-ups (1 min) | 30 |
| Wall sit | 12 sec |
| Run | \~0.5–0.75 mi without stopping |
| Dead hang / pull-ups | not tested yet (no bar) |
| Height / weight | 6'2" / 157.6 lb |

## 4. Theme and art

- **Style:** detective noir in pixel art. Dark rainy city at night, neon signs, street lamps, a very dark palette (see 4.1).
- **Character:** a pixel cop/detective on the home screen whose uniform and look change with rank.
- **Vocabulary:** a workout is a **Case**, logging a workout means **Case Closed**, the streak is your **Case Record**, a retest is a **Review Board**, and a weigh-in is a **Physical**.
- **Font:** a pixel font for headers and a readable font for body text.

### 4.1 Palette

About 90% of the screen is near-black; amber and red appear only where the eye should go.

| Role | Color | Hex |
| --- | --- | --- |
| Background | Almost black | `#07080C` |
| Panels/cards | Very dark gray | `#12141A` |
| Borders/lines | Dark slate | `#1F222B` |
| Text | Dim off-white | `#C9C2B4` |
| Muted text | Dark gray | `#5E626C` |
| Main accent | Dim amber | `#B9782C` |
| Streak/alerts | Dark blood red | `#8E2A25` |

### 4.2 Character sprites

Sprites are 64×64 pixels, drawn in code as pixel grids in the palette above; amber is the only bright color (badge glint, lamp light).

| Rank | Outfit |
| --- | --- |
| Rookie | Plain uniform, no hat |
| Cop | Full patrol uniform, cap and badge |
| Detective | Trench coat and fedora |
| Homicide Detective | Darker long coat, gold badge on belt, case folder under arm |

### 4.3 Home screen scenes (change with rank)

| Rank | Scene |
| --- | --- |
| Rookie | Street corner at night under a street lamp, rain falling |
| Cop | Beside a parked patrol car, dim red and blue light on the wet street |
| Detective | Rainy alley: brick walls, fire escape, flickering lamp |
| Homicide Detective | Interrogation room: detective across a table from a suspect (black-and-white striped shirt, black beanie); one hanging bulb lights both, everything else in shadow; case board with red string behind; case file on the table |

Animations: rain falls and lamps flicker in scenes 1–3; the interrogation bulb sways slightly (2–3 frames).

### 4.4 Streak screen: the Case Room

The character, in his current rank outfit, sits at a desk under a lamp; case files pile up as the streak grows. A broken streak resets the room to one small stack.

| Streak (days) | Room |
| --- | --- |
| 1–6 | A small stack on the desk |
| 7–13 | Tall stacks on the desk |
| 14–29 | Stacks on the floor around the desk |
| 30–59 | Boxes of files against the walls |
| 60–89 | Files nearly to the ceiling, a path to the desk left |
| 90+ | Room overflowing, files spilling out the door, papers flying |

### 4.5 Icons (16×16)

| Use | Icon |
| --- | --- |
| Strength workout | Dumbbell |
| Run | Running shoe |
| Rest day | Coffee cup |
| Streak | Stack of case files |
| Food/protein | Drumstick |
| Recipes | Small police notebook |
| Weigh-in (Physical) | Scale |
| Review Board | Magnifying glass |
| Settings | Badge |
| Countdown | Calendar |

## 5. Ranks

You rank up by hitting stat requirements on a Review Board (retest). Rank tests count only full push-ups and full pull-ups; easier or harder variations don’t count.

| Rank | Requirement |
| --- | --- |
| Rookie | Start |
| Cop | 8 push-ups, 30 squats, 30-sec wall sit, 1 mile with walk breaks |
| Detective | 12 push-ups, 40 squats, 45-sec wall sit, 1 mile without stopping, 3 negative pull-ups |
| Homicide Detective | 15+ push-ups, 40+ squats, 60-sec wall sit, 1 full pull-up, 1.5 miles without stopping |

## 6. Features

### 6.1 Home (“Today’s Case”)

- Date and today’s workout from the weekly schedule
- Countdown in days to the academy date
- Case Record (current streak) and best streak
- Rank and character
- Today’s food checklist summary

### 6.2 Weekly schedule

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| --- | --- | --- | --- | --- | --- | --- |
| Strength A | Run | Strength B | Rest | Strength A | Run | Rest |

### 6.3 Workouts

Every workout starts with a 5-minute warm-up: jumping jacks, arm circles, leg swings, high knees and squats.

**Strength A:** incline push-ups 3×8, slow squats 3×12, wall sit 3×15 sec, plank 3×30 sec.

**Strength B:** negative push-ups 3×3, lunges 3×6 per leg, glute bridges 3×12, sit-ups 3×15, jumping jacks 3×30 sec.

**Pull-up block** (unlocks when “I have a pull-up bar” is toggled on, added to both strength days): dead hang 3× max, negative pull-ups 3×3, scapular pulls 3×8.

**Run days:** weeks 1–2 are run 3 min / walk 1 min ×4. Weeks 3–4 are run 5 min / walk 1 min ×3. After that, a continuous mile, building to 1.5 miles.

**Logging:** check off each set and enter actual reps or seconds. A built-in rest timer (90 sec) runs between sets. Finishing a workout plays a “CASE CLOSED” stamp animation that slams onto the screen with a thud sound.

**Progression:** see 6.11 Progression system.

### 6.4 Review Board (retest every 4 weeks)

- The same diagnostic: push-ups, squats, plank, 1-minute sit-ups, wall sit, dead hang, and a timed mile
- Results saved with charts over time
- Checks rank requirements and promotes if they’re met

### 6.5 Streak rules

- The streak goes up when a scheduled workout day is logged.
- A scheduled workout day that isn’t logged by midnight **breaks** the streak.
- Rest days never affect the streak and don’t need logging.
- Food does not affect the streak.

### 6.6 Food

- **Daily checklist:** 3 meals, hit the protein goal, drink water.
- **Protein logger:** add grams through quick buttons (eggs, milk, chicken, etc.) or a custom number.
- **Targets shown:** daily protein and a rough calorie target. Calories are not logged.

### 6.7 Monthly Physical (weigh-in algorithm)

- **Starting targets:** about **3,100 calories/day** and about **120 g protein/day**. The calorie number comes from the Mifflin-St Jeor formula for a 16-year-old male at 6'2" and 157.6 lb (about 1,815 BMR), times 1.55 for activity, plus a 300-calorie surplus.
- **Protein:** 0.75 g × current body weight in lb.
- **Each month:** compare the new weight to last month.
  - Gained less than 0.5 lb: calories +150, with the message “Eat a bit more.”
  - Gained 0.5–2 lb: no change, with the message “On track.”
  - Gained more than 2.5 lb: calories −150, with the message “Slow it down a little.”
- A weight chart over time.
- Targets are rough guides, not strict rules. The app never sets a goal to lose weight or eat less than maintenance.

### 6.8 Recipe book

- A browsable list of 12–15 simple high-protein recipes made from basic household ingredients (eggs, rice, pasta, milk, peanut butter, oats, canned tuna, chicken, beans, bread, cheese, tortillas, yogurt, bananas).
- Each card shows the name, a pixel icon, ingredients, 3–5 steps, approximate protein and calories, and prep time.
- Every recipe is made in an air fryer (rice comes from a 90-second microwave pouch). No beans, no tuna, no wet or soggy foods (kale, Brussels sprouts and similar). Protein and calories are approximate; tapping a recipe logs it.

| Recipe | Ingredients | Air fryer steps | Protein | Calories | Time |
| --- | --- | --- | --- | --- | --- |
| Chicken breast and rice | 1 chicken breast (8 oz raw), oil spray, salt, pepper, garlic powder, 1 rice pouch | Season, 380°F 18–20 min, flip halfway; microwave rice | \~55 g | \~600 | 25 min |
| Crispy chicken thighs and rice | 2 boneless thighs, seasoning, 1 rice pouch | 380°F 18–20 min, flip halfway; microwave rice | \~45 g | \~700 | 25 min |
| Chicken tenders | 2 chicken breasts cut in strips, 1 egg, 1 cup breadcrumbs | Dip in egg, coat in crumbs, 400°F 10–12 min, flip halfway | \~60 g | \~650 | 20 min |
| Chicken quesadilla | 1 cup cooked chicken, 2 tortillas, 1/2 cup shredded cheese | Fill and fold, 375°F 6–8 min, flip halfway | \~45 g | \~650 | 10 min |
| Egg bites | 4 eggs, 1/4 cup shredded cheese, 2 slices ham chopped | Whisk into silicone cups, 300°F 12–14 min | \~35 g | \~450 | 15 min |
| Hard-boiled eggs (snack) | 3 eggs | 270°F 15 min, then cold water | \~18 g | \~210 | 15 min |
| Cheeseburgers | 2 beef patties (1/4 lb each), 2 slices cheese, 2 buns | 375°F 8–10 min, flip halfway, add cheese last minute | \~50 g | \~900 | 12 min |
| Steak bites and rice | 8 oz sirloin in cubes, oil, salt, garlic powder, 1 rice pouch | 400°F 7–9 min, shake halfway; microwave rice | \~50 g | \~700 | 15 min |
| Ham and cheese toastie | 2 slices bread, 3 slices ham, 2 slices cheese, butter | Butter outside, 370°F 7–8 min, flip halfway | \~30 g | \~500 | 10 min |
| Pepperoni tortilla pizza | 1 large tortilla, 2 tbsp pizza sauce, 1/2 cup mozzarella, 15 pepperoni | Top tortilla, 375°F 5–6 min | \~25 g | \~550 | 8 min |
| Chicken sausage and potatoes | 2 precooked chicken sausages sliced, 1 potato cubed, oil, seasoning | Potatoes 400°F 12 min, add sausage, 5 more min | \~28 g | \~550 | 20 min |
| Frozen meatballs and rice | 8 frozen precooked meatballs, 1 rice pouch, optional BBQ sauce | 380°F 10–12 min, shake halfway; microwave rice | \~30 g | \~650 | 15 min |
| Chicken wings | 1 lb wings, salt, pepper, garlic powder | 380°F 20 min, then 400°F 5 min, shake twice | \~60 g | \~700 | 25 min |

**Frozen quick meals.** A second tab in the recipe book lists store-bought frozen meals with 20 g+ protein that heat in the microwave. Starting list (numbers from reviews, December 2026; labels change, so each item can be edited or rescanned by barcode):

| Product | Protein |
| --- | --- |
| Real Good Foods Chicken Burrito Bowl | 36 g |
| Healthy Choice Max Tex Mex Chicken | 33 g |
| Kevin’s Natural Foods Chicken Burrito Bowl | 28 g |
| Banquet Buffalo-Style Chicken Mac ‘N Cheese | 26 g |

**Custom recipes.** Build your own recipe from ingredients and amounts (“1 lb chicken breast”, “2 cups cooked rice”); the app adds up protein and calories from the food database (6.12) and saves it to the recipe book.

### 6.9 Settings

- Academy start date (defaults to June 3, 2027, the last day of school; change it once the real academy date is known)
- Pull-up bar toggle
- Height, age and weight
- Export/import data as a JSON file for backup
- Reset

### 6.10 Core app decisions

- **Start date:** Week 1, Day 1 is Monday, December 21, 2026.
- **Pull-up bar switch:** turning on “I have a pull-up bar” in settings (or a button on the home screen) adds the pull-up block to every Strength A and B day from the next strength day on. Past workouts stay as they were. Turning it off removes the block.
- **Missed days:** a missed workout breaks the streak even if it’s made up the next day; the schedule does not shift.
- **Logging:** tap a set to mark it done at the target; tap-and-hold (or an edit button) to change the reps or seconds if you did more or fewer.

### 6.11 Progression system

The routine gets harder in three ways: more reps, then a harder variation of the same movement, then more sets as phases change. Review Board results set new targets; the monthly weigh-in changes food targets only, not workouts.

**1. Rep ranges (double progression).** Every exercise has a range (for example 3 sets of 8–12). Each session, aim for one more rep than last time. When all sets hit the top of the range in 2 sessions in a row, the app moves you up the ladder and resets you to the bottom of the range. Holds work the same way in seconds (for example 20–45 sec).

**2. Variation ladders.** Each movement has a ladder from easiest to hardest. If you can’t reach the bottom of the range on a new step for 2 sessions, the app moves you back one step.

| Movement | Ladder (easiest → hardest) |
| --- | --- |
| Push | High incline push-up → low incline push-up → full push-up → diamond push-up → decline push-up (feet on couch) → archer push-up → assisted one-arm push-up |
| Pull (bar) | Dead hang → scapular pulls → negative pull-ups → chair-assisted pull-ups → chin-up → full pull-up → more pull-ups |
| Squat | Bodyweight squat → pause squat (3 sec at bottom) → split squat → Bulgarian split squat (back foot on couch) → jump squat → assisted pistol squat |
| Leg hold | Wall sit, time increases (no variations) |
| Core | Plank → plank shoulder taps → hollow hold → hanging knee raises (bar) → hanging leg raises (bar) |
| Glutes | Glute bridge → single-leg glute bridge |

**3. Phases.** Training runs in 4-week blocks from Dec 21 until the academy. Week 4 of every block is a lighter week (one set fewer) that ends with the Review Board.

| Phase | Weeks | Change |
| --- | --- | --- |
| 1: Foundation | 1–4 | 3 sets per exercise, starting routine |
| 2: Build | 5–8 | 4 sets on push, pull and squat movements |
| 3: Strength | 9–16 | Add a fourth strength exercise to each day (dips between chairs on A, hanging core on B) |
| 4: Academy prep | 17 → academy | Higher-rep conditioning circuits on run days, timed push-up and sit-up tests weekly |

**4. Review Board resets.** After each retest, working targets are set to about 60% of your new max (example: max 10 push-ups → sets of 6). If that’s higher than your current target, the app uses the new number.

**5. Running.** The run plan in 6.3 continues: once a continuous mile is easy, add 0.25 mile every 2 weeks up to 2 miles, then try to run the mile faster.

### 6.12 Food logger and food database

You log what you eat and the app totals today’s protein and calories against your targets. Logging is optional and never affects the streak.

| Source | What it covers | How it works |
| --- | --- | --- |
| Built-in food list | About 150 common foods (chicken breast, rice, eggs, beef, bread, milk, cheese, potatoes and so on) | Bundled into the app from USDA FoodData Central data, so it works offline; pick a food, enter an amount in oz, lb, g, cups or pieces |
| Open Food Facts | Packaged and frozen products | Free public database, no key: scan the barcode with the phone camera, or search by name; nutrition per serving fills in automatically |
| My foods | Anything else, including restaurant items | Enter name, serving, protein and calories once from the label or the restaurant’s nutrition page; saved for one-tap logging |
| My recipes | Custom recipes | Built from the three sources above |

Adding a food shows protein, calories, carbs and fat. The day screen shows a protein bar and a calorie bar, plus the 6.6 checklist.

## 7. Tech

- Plain HTML/CSS/JS with no build step and no backend
- Hosted on GitHub Pages
- PWA manifest and service worker so it can be installed on the iPhone home screen and work offline
- localStorage for all data, plus JSON export for backup
- Dates use the phone’s local time

## 8. Out of scope (v1)

- Accounts, sync between devices, or friends
- A restaurant nutrition database (restaurant items are added once as My foods)
- Push notifications (maybe in v2)

## 9. Build checkpoints

The app is built unattended in the GitHub repo **Beat-Cop**, one checkpoint at a time. A checkpoint is finished only when every pass check is green; the builder never moves on with a failing check and never asks Kayden anything mid-build.

| # | Checkpoint | Goal | Pass checks |
| --- | --- | --- | --- |
| 0 | Shell | Repo, GitHub Pages deploy, app shell | Site loads from GitHub Pages; manifest and service worker installed; app opens offline; palette and pixel font applied; bottom tabs (Today, Case Room, Food, Progress, Settings) switch screens |
| 1 | Data and schedule | Storage and the calendar engine | localStorage save/load survives reload; any date maps to the right week, phase and day type from Dec 21, 2026; pull-up toggle adds the block from the next strength day only; JSON export then import restores identical data |
| 2 | Workouts | Today’s Case and logging | Today shows the right workout; tap marks a set done, hold edits it; 90-sec rest timer; CASE CLOSED stamp and sound on finish; rep-range, ladder step-up and step-back rules; phase set counts and lighter week 4 |
| 3 | Streak | Case Record and Case Room | Simulated dates: logged workout day +1, missed workout day resets to 0, rest days and food never change it; Case Room shows the right tier for 1, 7, 14, 30, 60 and 90 days |
| 4 | Review Board and ranks | Retests, charts, promotions | Retest every 4th week; new targets = 60% of max when higher; charts per test; promotion only on full push-ups and full pull-ups meeting 5. Ranks |
| 5 | Art | All pixel art in code | 64×64 sprites for 4 ranks; 4 rank scenes with rain, lamp flicker and swaying bulb; Case Room desk and file piles; 10 icons; screenshot of each matches 4.1–4.5 |
| 6 | Food | Targets, logger, recipes | Starting targets \~3,100 cal and \~120 g protein from the onboarding stats; checklist; built-in food list (\~150 foods) with unit conversion; Open Food Facts search and barcode scan (ZXing) with typed-barcode fallback; My foods; recipe book with 13 air-fryer recipes and frozen tab; custom recipe totals; monthly Physical adjusts calories by the 6.7 rules |
| 7 | Settings and polish | Finish and verify | Onboarding (height, age, weight); countdown to June 3, 2027 by default; settings, reset; full run-through on an iPhone-size screen with no console errors; installs to home screen |

**Rules for the builder**

1. Automated checks: unit tests (Node’s built-in test runner) for every rule above, plus headless browser tests at iPhone size (390×844) with screenshots of every screen.
2. A failing check gets fixed and rerun. If one problem survives 3 fix attempts, it is written up in `BUILD_LOG.md` and the builder continues with any checkpoint that doesn’t depend on it.
3. Each finished checkpoint is committed and tagged (`cp-0` … `cp-7`) and pushed so GitHub Pages updates.
4. At the end the builder writes `TEST_GUIDE.md`: a short checklist of what Kayden should try on his phone, in plain words.

**Kayden’s test-and-report loop**

1. Open the GitHub Pages link on the iPhone and go through `TEST_GUIDE.md`.
2. Send a report: what you tried, what happened, what you expected (screenshots help).
3. The builder fixes everything in the report in one pass, reruns all checks, pushes, and updates `TEST_GUIDE.md` with what to retest.
4. Repeat until the report says everything works.

## 10. Open questions

- None. No restaurant items are preloaded.
- No accounts, API keys or .env files: the built-in food list is generated once from USDA’s free public data download and shipped inside the app, and Open Food Facts needs no key. Barcode scanning uses the ZXing browser library; if a scan fails, the barcode number can be typed in.
