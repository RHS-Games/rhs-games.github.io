"""Build the checked-in geography and World Bank snapshots from upstream CSV/JSON."""
import csv
import json
import pathlib
import sys

source = pathlib.Path(sys.argv[1])
out = pathlib.Path('src/data')
countries = json.loads((source / 'countries.json').read_text())
records = []
for row in countries:
    if not row['unMember'] or row['cca3'] == 'VAT':
        continue
    name = row['name']['common']
    aliases = [row['cca3']]
    aliases += {
        'United States': ['USA', 'US', 'United States of America'],
        'United Kingdom': ['UK', 'Great Britain'],
        'South Korea': ['Republic of Korea'],
        'North Korea': ['DPRK'],
        'Czechia': ['Czech Republic'],
        'Ivory Coast': ["Cote d'Ivoire"],
        'Myanmar': ['Burma'],
        'Eswatini': ['Swaziland'],
        'Timor-Leste': ['East Timor'],
        'Türkiye': ['Turkey'],
        'Cabo Verde': ['Cape Verde'],
        'DR Congo': ['Democratic Republic of the Congo', 'DRC'],
        'Republic of the Congo': ['Congo-Brazzaville'],
    }.get(name, [])
    records.append([name, row['region'], row['subregion'], row['area'], row['landlocked'], aliases])
records.sort(key=lambda row: row[0])
(out / 'countries.json').write_text(json.dumps(records, ensure_ascii=False, separators=(',', ':')) + '\n')

definitions = [
    ('population.csv', 'population', 'million people', 1e6, 'SP.POP.TOTL',
     ['WLD','USA','JPN','IND','BRA','NGA','MEX','KOR','AUS','CAN','DEU','FRA','ZAF','IDN','VNM','EGY','ESP']),
    ('world-gdp.csv', 'GDP', 'billions of current US dollars', 1e9, 'NY.GDP.MKTP.CD',
     ['WLD','USA','JPN','IND','BRA','NGA','MEX','KOR','AUS','CAN','DEU','FRA','ZAF','IDN','VNM','EGY','ESP']),
]
series = []
for filename, metric, unit, divisor, indicator, codes in definitions:
    grouped = {}
    with (source / filename).open() as data:
        for row in csv.DictReader(data):
            if row['Country Code'] not in codes or not 1980 <= int(row['Year']) <= 2023:
                continue
            name = row['Country Name'].replace('Korea, Rep.', 'South Korea').replace('Egypt, Arab Rep.', 'Egypt').replace('Viet Nam', 'Vietnam')
            grouped.setdefault(name, []).append([int(row['Year']), round(float(row['Value']) / divisor, 4)])
    for name, points in sorted(grouped.items()):
        if len(points) >= 24:
            series.append({'name': f'{name} · {metric}', 'unit': unit, 'source': f'https://data.worldbank.org/indicator/{indicator}', 'credit': 'World Bank · World Development Indicators', 'points': sorted(points)})
(out / 'trends.json').write_text(json.dumps(series, ensure_ascii=False, separators=(',', ':')) + '\n')
