#!/usr/bin/env python3
"""Venue logos that other CityMETER demos already ship: the registry's pending files, and the venues it does not list.

  python3 -I scripts/attach-family-venue-logos.py --family <dir holding the demo checkouts> --checked-on YYYY-MM-DD

At the owner's request of 2026-11-24. Since 22 Oct 2026 the registry (data/venue-logos.json,
sheet tab 10_VENUE_LOGOS) has held 17 files “pending transfer”, each named with the SHA-256 the sheet recorded. The shared kit
(scripts/logo-kit/citymeter_logos.py, VenuePool.by_sha, citymeter-logos 1.1.0) finds the family's copy of a file by that
SHA-256 — the same bytes the sheet names, nothing matched by name. This writes data/venue-logo-links.json ({meta, assets,
venues: label → key, centers: id → key}, only the labels and centres the registry ties to those keys) and copies the files
to assets/venue-logos-family/<sheet file name>. data/venue-logos.json is not changed; js/venue-logos.js fills only keys the
registry leaves empty. Run it after every rebuild of the registry (tests/venue-logo-links.test.js).

The registry lists the 39 malls of October. A mall that joined data/luxury.json later (`register`) takes the logo the family
shows for the same id of the CityMETER · Shopping Center register (VenuePool.resolve on `externalId`: one artwork with one
role across the other demos, else none; never by a name or a distance). These files stand unchanged, one symbol each, in
one SVG (assets/venue-logos-register.svg), as the portal counts every file of assets/ twice. Without a logo the mall shows
its name, and `register.without` lists it.
"""
import argparse
import base64
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts' / 'logo-kit'))
import citymeter_logos as kit  # noqa: E402

FOLDER = 'assets/venue-logos-family'
SPRITE = 'assets/venue-logos-register.svg'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--family', required=True)
    ap.add_argument('--checked-on', required=True)
    a = ap.parse_args()
    family = os.path.abspath(a.family)
    if Path(family, 'luxurybrands').resolve() != ROOT:
        sys.exit(f'--family must hold this checkout as luxurybrands/ ({ROOT})')
    pool = kit.build_venue_pool(family)
    if pool.issues:
        sys.exit(f'venue pool issues: {pool.issues[:5]}')
    reg_path = ROOT / 'data' / 'venue-logos.json'
    reg = json.loads(reg_path.read_text(encoding='utf-8'))
    status = {v['label']: v.get('status', '') for v in reg['venues']}
    out = ROOT / FOLDER
    out.mkdir(parents=True, exist_ok=True)
    assets, venues, centers, keep, still = [], {}, {}, set(), []
    for p in reg['meta'].get('pending', []):
        rec = pool.by_sha(p['sheetSha256'])
        if not rec or rec['bytes'] != p['bytes']:
            still.append(p['file'])
            continue
        target = out / p['file']
        raw = open(os.path.join(family, rec['repo'], rec['path']), 'rb').read()
        if kit.sha256_bytes(raw) != p['sheetSha256']:
            sys.exit(f'{p["file"]}: bytes differ from the sheet')
        if not target.exists() or kit.sha256_file(target) != p['sheetSha256']:
            target.write_bytes(raw)
        keep.add(target.name)
        labels = set(p.get('venues') or [])
        assets.append({'key': p['logoKey'], 'file': f'{FOLDER}/{p["file"]}', 'mime': rec['mime'], 'bytes': rec['bytes'], 'sha256': rec['sha256'],
                       'width': rec['width'], 'height': rec['height'], 'background': rec['background'], 'sourcePage': rec['sourcePage'],
                       'sourceKind': 'official_venue' if any(status.get(l) == 'downloaded_official' for l in labels) else 'other_source',
                       'from': rec['repo'], 'sourcePath': rec['path']})
        for v in reg['venues']:
            if v['label'] in labels and not v.get('key'):
                venues[v['label']] = p['logoKey']
        for c in reg['centers']:
            if c.get('label') in labels and not c.get('key'):
                centers[c['id']] = p['logoKey']
    # The malls the registry does not list, by their id in the family's venue register.
    listed, ours = {c['id'] for c in reg['centers']}, {x['sha256']: x['key'] for x in reg['assets'] + assets}
    register, symbols = {'sprite': None, 'assets': [], 'centers': [], 'without': []}, {}
    for c in json.loads((ROOT / 'data' / 'luxury.json').read_text(encoding='utf-8'))['centers']:
        if c['id'] in listed:
            continue
        hit, _ = pool.resolve(c['externalId'], exclude=('luxurybrands',))
        if not hit:
            register['without'].append(c['id'])
            continue
        rec, digest = pool.files[hit['sha256']], hit['sha256']
        if digest not in ours:
            raw = open(os.path.join(family, rec['repo'], rec['path']), 'rb').read()
            if kit.sha256_bytes(raw) != digest:
                sys.exit(f'{rec["path"]}: other bytes than the pool read')
            ours[digest] = key = f'VL-{digest[:16]}'
            register['assets'].append({'key': key, 'file': SPRITE, 'symbol': key, 'mime': rec['mime'], 'bytes': rec['bytes'], 'sha256': digest, 'width': rec['width'],
                                       'height': rec['height'], 'background': rec['background'], 'sourcePage': rec['sourcePage'], 'from': rec['repo'], 'sourcePath': rec['path']})
            symbols[key] = (f'<symbol id="{key}" viewBox="0 0 {rec["width"]} {rec["height"]}"><image width="{rec["width"]}" height="{rec["height"]}" '
                            f'href="data:{rec["mime"]};base64,{base64.b64encode(raw).decode()}"/></symbol>\n')
        register['centers'].append({'id': c['id'], 'key': ours[digest], 'role': hit['role'], 'name': c['name'], 'from': hit['repo']})
    svg = ('<svg xmlns="http://www.w3.org/2000/svg">\n' + ''.join(symbols[k] for k in sorted(symbols)) + '</svg>\n').encode()
    (ROOT / SPRITE).write_bytes(svg)
    register['sprite'] = {'file': SPRITE, 'sha256': kit.sha256_bytes(svg), 'bytes': len(svg)}
    register['assets'].sort(key=lambda x: x['key'])
    register['centers'].sort(key=lambda x: x['id'])
    stale = sorted(f.name for f in out.iterdir() if f.name not in keep)
    for name in stale:
        (out / name).unlink()
    body = {
        'meta': {
            'schemaVersion': '1', 'kit': f'{kit.KIT} {kit.VERSION}', 'checkedOn': a.checked_on,
            'rule': 'A file the registry lists as pending transfer is taken from the CityMETER demo family only when its bytes equal the SHA-256 the sheet recorded; it fills only the venue labels and centres the registry ties to that logo key',
            'rights': 'การรวบรวมไฟล์ไม่ใช่ใบอนุญาตเครื่องหมายการค้า สิทธิ์ยังเป็นของเจ้าของ; shown only to identify the venue of observed stores',
            'inputs': {'registrySha256': kit.sha256_file(reg_path)},
            'registerRule': 'A mall the registry does not list takes the logo the other demos show for the same id of the CityMETER · Shopping Center register: one artwork with one role, else none',
            'pool': {'kit': f'{kit.KIT} {kit.VERSION}', 'files': len(pool.files), 'venues': len(pool.by_id), 'sources': {k: v for k, v in pool.sources.items() if k != 'luxurybrands'}},
            'counts': {'pending': len(reg['meta'].get('pending', [])), 'found': len(assets), 'venues': len(venues), 'centers': len(centers),
                       'registerFiles': len(register['assets']), 'registerCenters': len(register['centers']), 'registerWithout': len(register['without'])},
            'stillPending': still, 'filesRemoved': stale,
        },
        'assets': sorted(assets, key=lambda x: x['key']),
        'venues': dict(sorted(venues.items())),
        'centers': dict(sorted(centers.items())),
        'register': register,
    }
    (ROOT / 'data' / 'venue-logo-links.json').write_text(json.dumps(body, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps(body['meta']['counts'], ensure_ascii=False), 'still pending', still)


if __name__ == '__main__':
    main()
