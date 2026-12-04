"""Build factual name banks and derived sports and science series."""
import csv
import json
import pathlib
import sys
from collections import defaultdict

src = pathlib.Path(sys.argv[1])
out = pathlib.Path('src/data')

def save(name, value):
    (out / (name + '.json')).write_text(json.dumps(value, separators=(',', ':'), ensure_ascii=False) + '\n')

elements = json.loads((src / 'elements.json').read_text())['elements']
save('elements', [[e['name'], e['symbol'], e['number']] for e in elements if 1 <= e['number'] <= 118])
with (src / 'mammals.csv').open() as f:
    mammals = [r['rownames'] for r in csv.DictReader(f)]
save('mammals', mammals)
with (src / 'teams.csv').open() as f:
    all_teams = list(csv.DictReader(f))
team_names = sorted(r['name'] for r in all_teams if r['yearID'] == '2025')
save('teams', team_names)
with (src / 'temp.csv').open() as f:
    temps = [[int(r['Year']), float(r['Mean'])] for r in csv.DictReader(f) if r['Source'] == 'GISTEMP' and 1970 <= int(r['Year']) <= 2024]
baseball = defaultdict(list)
for row in all_teams:
    if 1980 <= int(row['yearID']) <= 2024:
        baseball[int(row['yearID'])].append(row)
series = [{
    'name': 'Global surface temperature anomaly',
    'unit': '°C relative to 1951–1980',
    'credit': 'NASA GISS · GISTEMP v4',
    'source': 'https://data.giss.nasa.gov/gistemp/',
    'points': sorted(temps),
}]
for field, label, unit in [('HR','home runs','home runs per team'), ('R','runs','runs per team'), ('SO','strikeouts','strikeouts per team')]:
    points = [[year, round(sum(int(row[field]) for row in rows)/len(rows), 2)] for year, rows in sorted(baseball.items())]
    series.append({'name':'MLB · regular-season ' + label, 'unit':unit, 'credit':'Lahman Baseball Database 2026 · team-season totals', 'source':'https://sabr.org/lahman-database/', 'points':points})
save('science-sports-trends', series)
