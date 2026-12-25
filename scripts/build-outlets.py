#!/usr/bin/env python3
"""CityMETER · Luxury Brands — data/luxury.json from an export of the research master.

    python3 -I scripts/build-outlets.py --master <export.xlsx> --master-sha256 <sha256> --read-on YYYY-MM-DD \
        --shoppingcenter <checkout of montri-th/shoppingcenter> [--check] [--published <luxury.json of 0.8.17>]

The master (CityMETER Luxury Brands Thailand, research refresh) stays outside the repository. This step publishes the
fields the page reads and nothing else: no street address, no floor or unit, no telephone number, e-mail address or LINE
page, no link into the research workspace and no remark of the researcher. What leaves this script passes
scripts/publication_filter.py, as every file of data/ does.

Writes
  data/luxury.json              meta · rows (one brand at one point of sale) · centers (the malls the rows stand in)
  data/venue-buildings.geojson  the rows of each published host building (outlet_ids, mall_ids and the counts; no shape changes)
  data/build-report.json        receipts: the export's hash, the counts, every correction to an October row, what has no venue
With --check nothing is written: the three files are built again and compared byte for byte. With --published the October
rows are also compared, field by field, with the file that was public before this round.

Rounds. A row belongs to the round of its `checked_on`: 21 October 2026 (349 refreshed rows and 216 rows of the older
list) or 19 December 2026 (498 rows). A date the page was not written for stops the build.

October rows come out as they were published. The master may correct one only where it records the evidence; each
correction is named in the report with the value before and after, and tests/outlets.test.js undoes them and compares the
result with the hash of the rows as published.
  point   the reference point of a mall, moved into the mall's own outline (MOVED: the outline is the evidence). Every row
          that stands at its mall's reference point moves with it, also the few the master has not moved yet
  status  what the store's own page said when it was read again (`status_checked_on` after the row's own date)
  venue   an October row without a venue id, whose venue label is word for word the label of a venue the December round
          confirmed in the same province, stands in that venue: one place is one entry. A row the December round itself
          left unresolved is never given a venue this way.

December rows.
  venue   `citymeter_shopping_center_id` when the mall was already on the page, else the confirmed id of the common venue
          register (`common_retail_venue_ids`, link status source_qualified_named_host_identity). Name, point and kind come
          from the public register of CityMETER · Shopping Center (data/venues.json). A project the register keeps only as
          the parent of its mall is read as that mall (PARENT_OF_MALL). A row without a confirmed id has no venue.
  point   the point the master selected, with its role: the store's own published point, or the reference point of the
          venue. No selected point: the row stays in every list and count and gets no pin.
  area    the neighbourhood of data/neighborhoods.geojson its point lies in, by the rule of docs/NEIGHBORHOOD_METHOD.md;
          never read from a name.

The older list. A row of it that the register has tied to a refreshed row (04_LEGACY_RECONCILE `matched_outlet_ids`)
carries `matchedTo`. It keeps its evidence and its place in the history; js/model.js does not count it a second time.
"""
import argparse, hashlib, json, re, sys
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

import openpyxl

sys.path.insert(0, str(Path(__file__).resolve().parent))
import publication_filter  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OCTOBER, DECEMBER = '2026-10-21', '2026-12-19'
REFRESH = 'market_refresh'
VENUE_RECORD = 'CityMETER shopping centre record'
WORKSPACE = re.compile(r'^https?://(?:docs|drive|sheets)\.google\.com/')
CONFIRMED = 'source_qualified_named_host_identity'
UNRESOLVED = 'review_host_not_resolved_to_common_registry'
MATCHED = 'matched_brand_venue_review_unit'

# The five malls whose reference point the master moved into the mall's own OpenStreetMap outline on 16 December 2026:
# point as published on 21 October, and the outline. The build stops when the master holds another point than `now`.
MOVED = {
    'EmSphere': {'was': (13.7313364, 100.566575), 'now': (13.732054, 100.566003), 'outline': 'way/405853851'},
    'EmQuartier': {'was': (13.7306812, 100.5697999), 'now': (13.732406, 100.569739), 'outline': 'way/318785712'},
    'Central Westville': {'was': (13.8044473, 100.4487991), 'now': (13.803854, 100.448233), 'outline': 'way/320898597'},
    'One Bangkok': {'was': (13.7275119, 100.5472277), 'now': (13.725973, 100.54759), 'outline': 'way/1264152503'},
    'จังซีลอน': {'was': (7.891492, 98.2996482), 'now': (7.892036, 98.299458), 'outline': 'relation/8869853'},
}
# Dusit Central Park: the register keeps the project as the parent and counts its mall, Central Park (SC-001066).
PARENT_OF_MALL = {'SC-C0139': 'SC-001066'}
# The kind of a venue, in the words the page already uses for the malls of October.
KIND = {'mall': 'Shopping Mall', 'community': 'Community Mall', 'outlet': 'Factory Outlet', 'market': 'Market',
        'hoststore': 'Hypermarket', 'component': 'Retail in a larger site'}
AIRPORT = 'Airport Retail'
HOST_ROLE = re.compile('host_complex|host_building|host_hotel|representative|shared_building|other_tenant')      # js/profile-model.js describeGeometry
CONFLICT_REMARK = 'Maps closure conflicts with newly observed primary listing; closure date unknown.'
ROAD_NUMBER = re.compile(r'^(.*\b(?:Road|Rd\.?))\s+\d+(?:/\d+)?(?:\s*,\s*\d+(?:/\d+)?)*$')       # “North Pattaya Road 777, 777/1”
LIMITATIONS = [
    'Listings are source observations, not field verified operating status.',
    'Host points are not shop entrances.',
    'Public access does not establish unrestricted commercial reuse rights.',
    'Coverage is not a national census.',
    'Do not infer spending, sales or demographics from brand presence.',
]


def stop(message):
    sys.exit(f'build-outlets: {message}')


def text(v):
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def raw(v):
    """A label exactly as the master writes it: a space at its end was published in October too."""
    return '' if v is None else str(v)


def day(v):
    return v.strftime('%Y-%m-%d') if isinstance(v, (datetime, date)) else text(v)[:10]


def number(v):
    return None if v is None or v == '' else float(v)


def numbers(v):
    return [int(n) for n in re.findall(r'\d+', text(v))]


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))


def as_page(obj):
    """The text JSON.stringify gives for the same value: a whole number has no decimal point (tests/outlets.test.js hashes that)."""
    whole = lambda v: int(v) if isinstance(v, float) and v.is_integer() else [whole(x) for x in v] if isinstance(v, list) else {k: whole(x) for k, x in v.items()} if isinstance(v, dict) else v
    return compact(whole(obj))


def sha256(data):
    return hashlib.sha256(data if isinstance(data, bytes) else data.encode('utf-8')).hexdigest()


def table(book, tab):
    if tab not in book.sheetnames:
        stop(f'the export has no tab {tab}')
    rows = book[tab].iter_rows(values_only=True)
    head = [text(v) for v in next(rows)]
    return [dict(zip(head, r)) for r in rows if any(v not in (None, '') for v in r)]


def vocabulary():
    """The words the page knows, read from js/model.js: a value it has no word for stops the build."""
    source = (ROOT / 'js/model.js').read_text(encoding='utf-8')
    block = lambda name: re.search(rf'export const {name} = Object\.freeze\((.*?)\n[}}\]]\);', source, re.S)[1]
    keys = lambda name: set(re.findall(r'^\s*(\w+):', block(name), re.M))
    provinces = {en: code for code, en in re.findall(r"\{code: '(\w+)', th: '[^']+', en: '([^']+)'", block('PROVINCES'))}
    return {'segment': keys('SEGMENTS'), 'channel': keys('CHANNELS'), 'province': provinces}


# ---- the neighbourhood a point lies in: js/neighborhoods.js, the same rule ---------------------------------------------

def on_segment(p, a, b):
    length = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5
    if length <= 1e-10:
        return ((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2) ** .5 <= 1e-10
    return (abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) <= 1e-10 * length
            and min(a[0], b[0]) - 1e-10 <= p[0] <= max(a[0], b[0]) + 1e-10 and min(a[1], b[1]) - 1e-10 <= p[1] <= max(a[1], b[1]) + 1e-10)


def ring_position(p, ring):
    """0 outside, 1 inside, 2 on the boundary."""
    inside = False
    for a, b in zip(ring, ring[1:]):
        if on_segment(p, a, b):
            return 2
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            inside = not inside
    return 1 if inside else 0


def in_polygon(p, rings):
    outer = ring_position(p, rings[0])
    if outer != 1:
        return outer == 2
    for hole in rings[1:]:
        at = ring_position(p, hole)
        if at:
            return at == 2
    return True


def area_of(lon, lat, features):
    hits = [f for f in features if any(in_polygon((lon, lat), rings) for rings in
                                       ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']))]
    hits.sort(key=lambda f: (f['properties'].get('priority', 100), f['properties']['id']))
    return hits[0]['properties'] if hits else None


# ---- rows ---------------------------------------------------------------------------------------------------------------

def coordinate_source(v):
    """Where a point was read: a link, or the CityMETER record in words when the master points into the workspace."""
    s = text(v)
    return VENUE_RECORD if WORKSPACE.match(s) else s


def october_note(r):
    """The remark an October row was published with: what the round wrote of the record, then of its point."""
    # What was added after the round — behind a bar, or on the row read again in December — is the researcher's own remark.
    remark, precision = raw(r['notes']).split(' | ')[0], text(r['coordinate_precision_note']).split(' | ')[0]
    if day(r['status_checked_on']) > OCTOBER:
        remark = ''
    note = remark.strip() if precision and precision in remark else precision if not remark.strip() else f'{remark} {precision}'.rstrip() if precision else remark.strip()
    return f'{note} {CONFLICT_REMARK}' if text(r['operating_status']) == 'closure_conflict_review' else note


def common(r, **own):
    """A row in the page's schema; `own` gives what differs between the rounds."""
    lat, lon = number(r['latitude']), number(r['longitude'])
    if (lat is None) != (lon is None) or (lat is not None and not (5 <= lat <= 21 and 97 <= lon <= 106)):
        stop(f"{r['outlet_id']}: not a point in Thailand")
    row = {
        'id': text(r['outlet_id']), 'brand': raw(r['brand_name']), 'name': raw(r['store_name']), 'venue': raw(r['venue']),
        'neighborhood': raw(r['neighborhood']), 'province': raw(r['province']), 'segment': text(r['segment']),
        'channel': text(r['retail_channel']), 'origin': text(r['record_origin']), 'status': text(r['operating_status']),
        'evidence': text(r['evidence_status']), 'source': '' if WORKSPACE.match(text(r['source_url'])) else text(r['source_url']),
        'statusSource': text(r['status_source_url']), 'checkedOn': max(day(r['checked_on']), day(r['status_checked_on'])),
        'latitude': lat, 'longitude': lon, 'geometryRole': text(r['geometry_role']), 'geometryStatus': text(r['geometry_status']),
        'coordinateSource': coordinate_source(r['coordinate_source_url']) or None, 'mallId': text(r['citymeter_shopping_center_id']),
        'legacyRows': numbers(r['legacy_rows']), 'conflict': bool(text(r['closure_source_conflict'])), 'note': '',
    }
    row.update(own)
    return row


def round_of(r):
    checked = day(r['checked_on'])
    if checked == DECEMBER:
        return DECEMBER
    if checked == OCTOBER or (not checked and text(r['record_origin']) != REFRESH):
        return OCTOBER
    return stop(f"{r['outlet_id']}: checked on {checked or 'no day'}, a round this page was not written for")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--master', required=True)
    ap.add_argument('--master-sha256', required=True)
    ap.add_argument('--read-on', required=True, help='the day the export was taken')
    ap.add_argument('--shoppingcenter', default=str(ROOT.parent / 'shoppingcenter'), help='checkout of montri-th/shoppingcenter')
    ap.add_argument('--published', help='data/luxury.json as it was public before this round')
    ap.add_argument('--check', action='store_true', help='write nothing; exit 1 when a file is not what this build gives')
    a = ap.parse_args()
    master = Path(a.master).read_bytes()
    if sha256(master) != a.master_sha256.lower():
        stop('the export is not the file --master-sha256 names')
    if not re.fullmatch(r'\d{4}-\d\d-\d\d', a.read_on):
        stop('--read-on is a day, YYYY-MM-DD')
    book = openpyxl.load_workbook(a.master, read_only=True, data_only=True)
    sheet, reconcile = table(book, '02_STORES'), table(book, '04_LEGACY_RECONCILE')
    malls, audit = table(book, '07_SHOPPING_CENTERS'), table(book, '08_STATUS_AUDIT')
    words = vocabulary()
    register_file = Path(a.shoppingcenter) / 'data/venues.json'
    register = json.loads(register_file.read_text(encoding='utf-8'))
    venue_of = {v['id']: v for v in register['rows']}
    areas = json.loads((ROOT / 'data/neighborhoods.geojson').read_text(encoding='utf-8'))['features']
    if len({text(r['outlet_id']) for r in sheet}) != len(sheet):
        stop('an outlet id stands twice in 02_STORES')

    # The malls of October, as they were published; a moved point is a named correction.
    centers, moved = [], []
    for m in malls:
        c = {'id': text(m['citymeter_id']), 'externalId': text(m['mall_external_id']), 'name': text(m['name_en']), 'nameTh': m['name_th'],
             'latitude': number(m['latitude']), 'longitude': number(m['longitude']), 'type': text(m['mall_type']), 'gla': number(m['gla_sqm']),
             'glaSource': text(m['gla_source']), 'glaConfidence': text(m['gla_confidence']), 'source': VENUE_RECORD, 'sourceMetadata': text(m['source_metadata'])}
        centers.append(c)
        if c['name'] in MOVED:
            fix = MOVED[c['name']]
            if (c['latitude'], c['longitude']) != fix['now']:
                stop(f"{c['name']}: the master holds another point than the one this correction names")
            moved.append({'venue': c['id'], 'name': c['name'], 'was': {'latitude': fix['was'][0], 'longitude': fix['was'][1]},
                          'is': {'latitude': fix['now'][0], 'longitude': fix['now'][1]}, 'outline': f"https://www.openstreetmap.org/{fix['outline']}", 'rows': [], 'behind': []})
    october_malls = len(centers)
    by_external, by_id = {c['externalId']: c for c in centers}, {c['id']: c for c in centers}
    moved_by = {m['venue']: m for m in moved}

    rows, corrections, no_venue, unplaced = [], [], [], []
    labels = defaultdict(set)            # (venue label, province) → the venues the December round confirmed for it
    joined = defaultdict(list)           # register id → the December rows that name it
    for r in sheet:
        oid, when = text(r['outlet_id']), round_of(r)
        if when == OCTOBER:
            row = common(r, note=october_note(r))
            fix = moved_by.get(row['mallId'])
            if fix and row['geometryStatus'] == 'citymeter_host_representative':
                fix['rows'].append(oid)
                if row['latitude'] == fix['was']['latitude'] and row['longitude'] == fix['was']['longitude']:
                    fix['behind'].append(oid)          # the mall's record has moved, this row of the master has not
                elif (row['latitude'], row['longitude']) != tuple(fix['is'].values()):
                    stop(f'{oid}: neither the old nor the new reference point of its mall')
                row.update(fix['is'])
            if day(r['status_checked_on']) > OCTOBER:
                corrections.append({'what': 'status', 'rows': [oid], 'was': {'status': 'source_listed', 'statusSource': '', 'checkedOn': OCTOBER},
                                    'is': {k: row[k] for k in ('status', 'statusSource', 'checkedOn')}, 'evidence': row['statusSource']})
            rows.append(row)
            continue
        if text(r['record_origin']) != REFRESH or text(r['operating_status']) != 'source_listed':
            stop(f'{oid}: a December row that is not a listing of a source')
        link, vid = text(r['common_retail_venue_link_status']), text(r['common_retail_venue_ids'])
        if (link == CONFIRMED) != bool(vid) or link not in (CONFIRMED, UNRESOLVED):
            stop(f'{oid}: its venue link reads {link or "nothing"}')
        vid = PARENT_OF_MALL.get(vid, vid)
        mall = text(r['citymeter_shopping_center_id'])
        if mall and by_id[mall]['externalId'] != vid:
            stop(f'{oid}: its two venue ids name two malls')
        mall = mall or by_external.get(vid, {}).get('id', '')
        label = ROAD_NUMBER.sub(r'\1', text(r['venue']))
        lat, lon = number(r['latitude']), number(r['longitude'])
        area = area_of(lon, lat, areas) if lat is not None else None
        row = common(r, venue=label, neighborhood=(area or {}).get('nameEn', ''), mallId=mall or vid, note=text(r['coordinate_precision_note']),
                     channel=text(r['retail_channel']) or text(r['store_format']),
                     statusSource='' if text(r['status_source_url']) == text(r['source_url']) else text(r['status_source_url']))
        if vid:
            labels[(label.lower(), row['province'])].add(row['mallId'])
            if not mall:
                joined[vid].append(row)
        else:
            no_venue.append(oid)
        if lat is None:
            unplaced.append(oid)
        rows.append(row)

    # The venues that are new to the page: identity, point and kind from the public register, never from a name.
    outside = []
    for vid in sorted(joined):
        v, own = venue_of.get(vid), joined[vid]
        at_airport = all(r['channel'] == 'airport_travel_retail' for r in own)
        c = {'id': vid, 'externalId': vid, 'name': '', 'nameTh': '', 'latitude': None, 'longitude': None, 'type': '', 'gla': None, 'glaSource': '', 'glaConfidence': '',
             'source': VENUE_RECORD, 'sourceMetadata': ''}
        if v:
            code = words['province'].get(own[0]['province'])
            if {words['province'].get(r['province']) for r in own} != {v['provinceCode']}:
                stop(f"{vid}: the register puts it in {v['provinceCode']}, its rows in {code}")
            c.update(name=text(v.get('nameEn')) or text(v['name']), nameTh=text(v['name']) if re.search('[ก-๙]', text(v['name'])) else '',
                     latitude=v['lat'], longitude=v['lon'], type=AIRPORT if at_airport else KIND[v['group']],
                     sourceMetadata=f"venue register of CityMETER · Shopping Center (data/venues.json, {register['meta']['asOf']})")
        else:       # confirmed by the master, not a row of the public register: the rows' own label and reference point
            host = next((r for r in own if r['geometryStatus'] == 'citymeter_host_representative'), None)
            if not host:
                stop(f'{vid}: no reference point')
            c.update(name=Counter(r['venue'] for r in own).most_common(1)[0][0], latitude=host['latitude'], longitude=host['longitude'],
                     sourceMetadata='confirmed in the research master; not a row of the public venue register')
            outside.append(vid)
        centers.append(c)
    by_id = {c['id']: c for c in centers}

    # One place, one entry: an October row without a venue id takes the venue December confirmed for the same label there.
    december_ids = {text(r['outlet_id']) for r in sheet if round_of(r) == DECEMBER}
    same_label = defaultdict(list)
    for row in rows:
        found = labels.get((row['venue'].strip().lower(), row['province']))
        if row['id'] not in december_ids and row['origin'] == REFRESH and not row['mallId'] and found:
            if len(found) != 1:
                stop(f"{row['venue']}: one label, two venues")
            row['mallId'] = next(iter(found))
            same_label[(row['venue'], row['mallId'])].append(row['id'])
    for (label, mall), ids in same_label.items():
        corrections.append({'what': 'venue', 'rows': ids, 'was': {'mallId': ''}, 'is': {'mallId': mall}, 'evidence': f'{label}: the December round confirmed this venue for the same label'})
    corrections = [{'what': 'point', 'rows': m['rows'], 'was': m['was'], 'is': m['is'], 'evidence': m['outline'],
                    **({'masterRowsStillAtTheOldPoint': m['behind']} if m['behind'] else {})} for m in moved if m['rows']] + corrections

    # The older list: a row the register has tied to a refreshed row says so.
    refreshed, by_row = {r['id'] for r in rows if r['origin'] == REFRESH}, {r['id']: r for r in rows}
    matched = {}
    for q in reconcile:
        old, to = f"LEG-{int(q['legacy_row']):04d}", re.findall(r'POS-[0-9a-f]+', text(q['matched_outlet_ids']))
        if old in by_row and text(q['refresh_status']) == MATCHED:
            if not to or any(t not in refreshed for t in to):
                stop(f'{old}: matched to a row that is not here')
            by_row[old]['matchedTo'] = matched[old] = to[0]
    named = {n for r in rows if r['id'] in december_ids for n in r['legacyRows']}
    if any(f'LEG-{n:04d}' in by_row and f'LEG-{n:04d}' not in matched for n in named):
        stop('a December row names a row of the older list the register has not matched')

    for r in rows:
        for field in ('segment', 'channel', 'province'):
            if r[field] not in words[field]:
                stop(f"{r['id']}: js/model.js has no word for the {field} {r[field] or '(none)'}")

    # Host buildings: a mall has its published outline; the rows of the mall belong to it. No outline is added or changed.
    path = ROOT / 'data/venue-buildings.geojson'
    buildings = json.loads(path.read_text(encoding='utf-8'))
    october_ids = {r['id'] for r in rows} - december_ids
    owners = defaultdict(list)           # venue id → its host buildings, by host_id
    hosts = {}
    for f in buildings['features']:
        p = f['properties']
        kept = [i for i in p['outlet_ids'] if i in october_ids]
        h = hosts.setdefault(p['host_id'], {'labels': set(p['venue_names']), 'rows': kept, 'malls': []})
        if h['rows'] != kept:
            stop(f"{p['host_id']}: two parts of one building hold different rows")
        h['malls'] = sorted({by_row[i]['mallId'] for i in kept if by_row[i]['mallId']})
    for host_id, h in hosts.items():
        for m in h['malls']:
            owners[m].append(host_id)
    for r in rows:
        if r['id'] not in december_ids or not owners.get(r['mallId']):
            continue
        mine = owners[r['mallId']]
        if len(mine) > 1:                # one mall in two buildings: the one that carries the row's label, else the mall's own name
            mine = [h for h in mine if r['venue'] in hosts[h]['labels']] or [h for h in mine if by_id[r['mallId']]['name'] in hosts[h]['labels']]
        if len(mine) != 1:
            stop(f"{r['id']}: {r['venue']} stands in {len(mine)} buildings")
        hosts[mine[0]]['rows'].append(r['id'])
    in_building = {i for h in hosts.values() for i in h['rows'] if i in refreshed}
    for f in buildings['features']:
        h = hosts[f['properties']['host_id']]
        f['properties']['outlet_ids'], f['properties']['mall_ids'] = h['rows'], h['malls']
    buildings['metadata'].update(as_of=DECEMBER, refresh_rows=len(refreshed), matched_refresh_rows=len(in_building), unmatched_refresh_rows=len(refreshed) - len(in_building))

    fresh = [r for r in rows if r['origin'] == REFRESH]
    located = [r for r in fresh if r['latitude'] is not None]
    host_points = [r for r in located if HOST_ROLE.search(r['geometryRole']) or 'representative' in r['geometryStatus']]
    status_of = lambda s: sorted(int(q['legacy_row']) for q in audit if text(q['operating_status']) == s)
    unresolved_maps = sum(1 for q in audit if text(q['map_audit_status']).startswith('UI retrieval failed'))
    linked = sum(1 for q in audit if text(q['map_audit_status']) != 'not_checked_no_map')
    held = sorted(int(q['legacy_row']) for q in audit if q['selected_latitude'] in (None, ''))
    meta = {
        'asOf': DECEMBER, 'readOn': a.read_on,
        'rounds': [{'checkedOn': d, 'refreshRows': sum(1 for r in fresh if (r['id'] in december_ids) == (d == DECEMBER))} for d in (OCTOBER, DECEMBER)],
        'grain': 'brand–point-of-sale research record, not independently verified shopfront',
        'refreshRows': len(fresh), 'legacySourceRows': len(reconcile), 'legacyLinkedMaps': linked, 'legacyMapsAttempted': linked,
        'closureFlags': len(status_of('permanently closed')), 'permanentlyClosedLegacyRows': status_of('permanently closed'),
        'records': len(rows), 'matchedLegacyRows': len(matched), 'distinctRecords': len(rows) - len(matched),
        'brands': len({r['brand'] for r in fresh}), 'provinces': len({r['province'] for r in fresh}),
        'refreshWithCoordinates': len(located), 'refreshWithoutCoordinates': len(fresh) - len(located), 'shoppingCenters': len(centers),
        'shoppingCenterSource': 'CityMETER shopping centre record, and the public venue register of CityMETER · Shopping Center',
        'refreshInCenters': sum(1 for r in fresh if r['mallId']), 'limitations': LIMITATIONS,
        'storePointRows': len(located) - len(host_points), 'hostRepresentativeRows': len(host_points),
        'legacySelectedCoordinates': len(audit) - len(held), 'legacyHeldRows': held,
        'mapsDetailSuccess': linked - unresolved_maps, 'mapsDetailUnresolved': unresolved_maps,
        'temporarilyClosedLegacyRows': status_of('temporarily closed'),
        'closureConflictCurrentRows': sum(1 for r in fresh if r['status'] == 'closure_conflict_review'),
    }
    data = publication_filter.clean({'meta': meta, 'rows': rows, 'centers': centers}, 'data/luxury.json')
    rows = data['rows']

    # The October rows and malls as they were public: this build with its named corrections undone.
    before = [{k: v for k, v in r.items() if k != 'matchedTo'} for r in rows if r['id'] not in december_ids]
    undo = {i: c for c in corrections for i in c['rows']}
    if len(undo) != sum(len(c['rows']) for c in corrections):
        stop('two corrections name one row')
    before = [{k: undo[r['id']]['was'].get(k, v) if r['id'] in undo else v for k, v in r.items()} for r in before]
    malls_before = [{k: next((m['was'][k] for m in moved if m['venue'] == c['id'] and k in m['was']), v) for k, v in c.items()} for c in data['centers'][:october_malls]]
    if a.published:
        prove(json.loads(Path(a.published).read_text(encoding='utf-8')), before, malls_before, corrections, meta)
    # The remark on a record and on its point (`note`) stays in the master: until 0.8.17 the file carried it, the page never read it.
    for r in rows + before:
        r.pop('note', None)

    report = {
        'about': 'Receipts of scripts/build-outlets.py: what was read, what was corrected in the rows of 21 October 2026, and what has no venue or no point. The page does not read this file.',
        'inputs': {
            'master': {'title': 'CityMETER Luxury Brands Thailand — research master', 'tabs': ['02_STORES', '04_LEGACY_RECONCILE', '07_SHOPPING_CENTERS', '08_STATUS_AUDIT'],
                       'sha256': sha256(master), 'readOn': a.read_on, 'rows': len(sheet)},
            'venueRegister': {'file': 'montri-th/shoppingcenter data/venues.json', 'asOf': register['meta']['asOf'], 'sha256': sha256(register_file.read_bytes()), 'rows': len(venue_of)},
        },
        'counts': {'records': len(rows), 'refreshed': len(fresh), 'refreshedOctober': meta['rounds'][0]['refreshRows'], 'refreshedDecember': meta['rounds'][1]['refreshRows'],
                   'olderList': len(rows) - len(fresh), 'olderListMatched': len(matched), 'brands': meta['brands'], 'provinces': meta['provinces'],
                   'centers': len(centers), 'centersOctober': october_malls, 'inHostBuildings': len(in_building)},
        'october': {'rows': len(before), 'rowsSha256': sha256(as_page(before)), 'centers': october_malls, 'centersSha256': sha256(as_page(malls_before)),
                    'corrections': corrections, 'centerCorrections': [{k: m[k] for k in ('venue', 'name', 'was', 'is', 'outline')} for m in moved]},
        'december': {'noVenue': no_venue, 'noPoint': unplaced, 'venuesOutsideTheRegister': outside,
                     'readAsItsMall': [{'project': p, 'mall': m} for p, m in PARENT_OF_MALL.items()]},
        'olderListMatched': matched,
    }
    report = publication_filter.clean(report, 'data/build-report.json')
    files = {'data/luxury.json': compact(data), 'data/venue-buildings.geojson': compact(buildings) + ending(path),
             'data/build-report.json': json.dumps(report, ensure_ascii=False, indent=1) + '\n'}
    different = [name for name, body in files.items() if not (ROOT / name).exists() or (ROOT / name).read_bytes() != body.encode('utf-8')]
    if not a.check:
        for name in different:
            (ROOT / name).write_text(files[name], encoding='utf-8')
    print(json.dumps({'counts': report['counts'], 'noVenue': len(no_venue), 'noPoint': len(unplaced), 'corrections': [[c['what'], len(c['rows'])] for c in corrections],
                      'different' if a.check else 'written': different}, ensure_ascii=False))
    if a.check and different:
        sys.exit(1)


def ending(path):
    body = path.read_text(encoding='utf-8')
    return body[len(body.rstrip('\n')):]


def prove(published, rows, malls, corrections, meta):
    """Every field of the October rows and malls against the public file, with the named corrections undone."""
    audited = ('legacySourceRows', 'legacyLinkedMaps', 'legacyMapsAttempted', 'closureFlags', 'permanentlyClosedLegacyRows', 'legacySelectedCoordinates', 'legacyHeldRows',
               'mapsDetailSuccess', 'mapsDetailUnresolved', 'temporarilyClosedLegacyRows', 'closureConflictCurrentRows', 'grain', 'limitations')
    if any(published['meta'][k] != meta[k] for k in audited):
        stop('the counts of the older list are not those published: ' + ', '.join(k for k in audited if published['meta'][k] != meta[k]))
    off = Counter()
    for kind, old, new in (('row', published['rows'], rows), ('mall', published['centers'], malls)):
        if [r['id'] for r in old] != [r['id'] for r in new]:
            stop(f'the {kind}s of October are not the same, or not in the same order')
        for was, now in zip(old, new):
            for field in {**was, **now}:
                if was.get(field) != now.get(field) or list(was) != list(now):
                    off[f'{kind}.{field}'] += 1
    same = compact(published['rows']) == compact(rows) and compact(published['centers']) == compact(malls)
    print(json.dumps({'octoberRows': len(rows), 'octoberMalls': len(malls), 'asPublished': same, 'fieldsOff': dict(off),
                      'undone': [[c['what'], len(c['rows'])] for c in corrections]}, ensure_ascii=False))
    if not same:
        stop('the October rows do not come out as published')


if __name__ == '__main__':
    main()
