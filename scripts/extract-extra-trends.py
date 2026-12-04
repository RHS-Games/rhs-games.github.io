"""Build the curated Steam Charts concurrency snapshots from the TidyTuesday CSV."""
import calendar
import csv
import json
import pathlib
import sys
from collections import defaultdict

games = {
    'Terraria', 'Stardew Valley', 'Rocket League', 'Team Fortress 2',
    'Sid Meier\'s Civilization V', 'Dota 2', 'Warframe', 'Garry\'s Mod',
    'The Elder Scrolls V: Skyrim', 'Unturned', 'Paladins', 'Cities: Skylines',
}
counts = defaultdict(dict)
with pathlib.Path(sys.argv[1]).open() as raw:
    for row in csv.DictReader(raw):
        if row['gamename'] in games and row['month'] in calendar.month_name and row['avg'] != 'NA':
            year = int(row['year'])
            month = list(calendar.month_name).index(row['month'])
            if year <= 2020:
                counts[row['gamename']][year * 12 + month - 1] = round(float(row['avg']))
output = []
for game, points in sorted(counts.items()):
    if len(points) < 36:
        continue
    output.append({
        'name': game + ' · Steam concurrency',
        'credit': 'Steam Charts monthly averages · TidyTuesday archive',
        'source': 'https://github.com/rfordatascience/tidytuesday/tree/main/data/2021/2021-03-16',
        'unit': 'average concurrent Steam players',
        'points': sorted(points.items()),
        'period': 'month',
    })
pathlib.Path('src/data/gaming-trends.json').write_text(json.dumps(output, separators=(',', ':')) + '\n')
