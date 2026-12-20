# Rebuilds data/foods.json from the USDA FoodData Central SR Legacy CSV download (no API key).
#   1. Download https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
#   2. Unzip it, then: python3 tools/usda-build.py <unzipped dir>
# Each food in tools/make-foods.py gets a query (words that must appear in the USDA description,
# words that must not). Nutrients per 100 g come from USDA; serving sizes (cup/piece grams) are kept.
# Foods with no USDA match (branded/prepared items) keep their typed label values and are marked.
import csv, json, sys, re, os
sys.path.insert(0, os.path.dirname(__file__))
D = sys.argv[1]
desc = {r['fdc_id']: r['description'] for r in csv.DictReader(open(f'{D}/food.csv'))}
WANT = {'1003': 'p', '1008': 'kcal', '1005': 'c', '1004': 'f'}
nut = {}
for r in csv.DictReader(open(f'{D}/food_nutrient.csv')):
    k = WANT.get(r['nutrient_id'])
    if k: nut.setdefault(r['fdc_id'], {})[k] = float(r['amount'])

def find(inc, exc=()):
    c = [(len(d), i, d) for i, d in desc.items()
         if all(w.lower() in d.lower() for w in inc) and not any(w.lower() in d.lower() for w in exc) and len(nut.get(i, {})) == 4]
    return min(c)[1:] if c else None

Q = json.load(open(os.path.join(os.path.dirname(__file__), 'usda-queries.json')))
foods = json.load(open('data/foods.json'))['foods']
hit = miss = 0
for f in foods:
    q = Q.get(f['name'])
    m = find(*q) if q else None
    if m:
        i, d = m; n = nut[i]
        f.update(p=round(n['p'], 1), kcal=round(n['kcal']), c=round(n['c'], 1), f=round(n['f'], 1), fdc=int(i), usda=d); hit += 1
    else:
        f['usda'] = None; miss += 1
    print(('OK  ' if m else '--  ') + f['name'] + ('  =>  ' + m[1] if m else ''))
json.dump({'source': 'USDA FoodData Central SR Legacy (April 2018 CSV download), per 100 g; items with usda=null use typical label values',
           'per': '100g', 'foods': foods}, open('data/foods.json', 'w'), indent=0)
print(hit, 'matched,', miss, 'kept as label values')
