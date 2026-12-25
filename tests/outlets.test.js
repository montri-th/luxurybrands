/**
 * The rounds of the register (scripts/build-outlets.py): the rows of 21 October 2026 stand as they were published, but for
 * the corrections the build report names; the 498 rows of 19 December 2026 follow the page's own schema and rules; a place
 * is one entry; a row of the older list that is matched to a refreshed row is not counted a second time.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {CHANNELS, PROVINCES, SEGMENTS, filterRows, hasPoint, pointFeatures, provinceByName, summarize} from '../js/model.js';
import {assignNeighborhood, pointInFeature} from '../js/neighborhoods.js';
import {buildStoreDetail, buildVenueProfile, describeGeometry, rankVenues} from '../js/profile-model.js';
import {renderStore} from '../js/panel.js';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const data = read('data/luxury.json'), report = read('data/build-report.json'), geojson = read('data/neighborhoods.geojson');
const buildings = read('data/venue-buildings.geojson'), provinces = read('data/provinces.geojson');
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const byId = new Map(data.rows.map(r => [r.id, r])), centers = new Map(data.centers.map(c => [c.id, c]));
const refreshed = data.rows.filter(r => r.origin === 'market_refresh'), older = data.rows.filter(r => r.origin !== 'market_refresh');
const corrected = new Map(report.october.corrections.flatMap(c => c.rows.map(id => [id, c])));
/** BOYY's page was read again in December: the row is of October, its day is not. */
const readAgain = new Set(report.october.corrections.filter(c => c.what === 'status').flatMap(c => c.rows));
const december = refreshed.filter(r => r.checkedOn === '2026-12-19' && !readAgain.has(r.id)), october = data.rows.filter(r => !december.includes(r));

test('the counts of the file are the counts of its receipts and of its meta', () => {
  assert.deepEqual([data.rows.length, refreshed.length, older.length, december.length, data.centers.length], [1063, 847, 216, 498, 102]);
  assert.deepEqual(report.counts, {records: 1063, refreshed: 847, refreshedOctober: 349, refreshedDecember: 498, olderList: 216, olderListMatched: 57, brands: 149, provinces: 39, centers: 102, centersOctober: 39, inHostBuildings: 659});
  assert.equal(new Set(data.rows.map(r => r.id)).size, data.rows.length, 'one id, one row');
  const m = data.meta;
  assert.deepEqual([m.records, m.refreshRows, m.brands, m.provinces, m.shoppingCenters, m.distinctRecords, m.matchedLegacyRows], [1063, 847, 149, 39, 102, 1006, 57]);
  assert.deepEqual(m.rounds, [{checkedOn: '2026-10-21', refreshRows: 349}, {checkedOn: '2026-12-19', refreshRows: 498}]);
  assert.deepEqual([m.refreshWithCoordinates, m.refreshWithoutCoordinates], [refreshed.filter(hasPoint).length, 41]);
  assert.deepEqual([m.storePointRows, m.hostRepresentativeRows], [240, 566]);
  assert.match(report.inputs.master.sha256, /^[0-9a-f]{64}$/); assert.match(report.inputs.venueRegister.sha256, /^[0-9a-f]{64}$/);
});

test('the rows and malls of October are the published ones: with the named corrections undone nothing differs', () => {
  // SHA-256 of JSON.stringify(rows) and JSON.stringify(centers) of data/luxury.json as release 0.8.17 published it.
  const ROWS = 'b73856073698086dc47759c4233225b3350f9c06026247c8a90a3652b7b7ad4a', CENTERS = '1d94e6b4c2591fa436ae1a300301fab88fd54d4b457acb6c3ac99bb82bbd03ec';
  const rows = october.map(({matchedTo, ...r}) => (corrected.has(r.id) ? {...r, ...corrected.get(r.id).was} : r));
  assert.equal(rows.length, 565);
  assert.equal(sha256(rows), ROWS);
  const was = new Map(report.october.centerCorrections.map(c => [c.venue, c.was]));
  assert.equal(sha256(data.centers.slice(0, 39).map(c => ({...c, ...(was.get(c.id) || {})}))), CENTERS);
  assert.deepEqual([report.october.rowsSha256, report.october.centersSha256], [ROWS, CENTERS]);
});

test('every correction names its evidence and is what the file holds; a moved point stands inside the mall’s outline', () => {
  assert.deepEqual(report.october.corrections.map(c => c.what).filter((w, i, all) => all.indexOf(w) === i), ['point', 'status', 'venue']);
  for (const c of report.october.corrections) {
    assert.ok(c.evidence && c.rows.length, c.what);
    for (const id of c.rows) for (const [field, value] of Object.entries(c.is)) assert.equal(byId.get(id)[field], value, `${id} ${field}`);
  }
  let judged = 0;
  for (const c of report.october.centerCorrections) {
    assert.match(c.outline, /^https:\/\/www\.openstreetmap\.org\/(way|relation)\/\d+$/);
    const outline = buildings.features.find(f => f.properties.source_url === c.outline);
    if (!outline) continue;
    judged++;
    assert.ok(pointInFeature(centers.get(c.venue), outline), `${c.name} stands in its own outline`);
  }
  assert.equal(judged, 4, 'four of the five malls have their outline on the page');
  const boyy = byId.get('POS-b0f6298ce5a7');
  assert.deepEqual([boyy.status, boyy.checkedOn, boyy.statusSource], ['temporarily closed', '2026-12-19', 'https://www.boyy.com/pages/boyy-stores']);
});

test('a row of December has the page’s fields and words, and nothing that is not published', () => {
  const FIELDS = Object.keys(october[0]);
  const notes = new Set();
  for (const r of december) {
    assert.deepEqual(Object.keys(r), FIELDS, r.id);
    assert.deepEqual([r.status, r.origin, r.checkedOn, r.conflict], ['source_listed', 'market_refresh', '2026-12-19', false], r.id);
    assert.ok(['primary_listed', 'primary_index_listed'].includes(r.evidence), r.id);
    assert.ok(SEGMENTS[r.segment] && CHANNELS[r.channel] && provinceByName(r.province), r.id);
    assert.match(r.source, /^https:\/\//, r.id);
    assert.doesNotMatch(r.source + r.coordinateSource, /docs\.google\.com|drive\.google\.com/, r.id);
    assert.doesNotMatch(r.venue, /\b(?:Road|Rd\.?|ถนน\S*)\s+\d|เลขที่/, `${r.id}: a road, not a house number`);
    notes.add(r.note.replace(/^(จุดอ้างอิงโครงการ ).*?( •)/, '$1…$2'));
  }
  assert.equal(notes.size, 7, 'the note says how precise the point is, in the register’s own seven sentences');
  assert.equal(december.filter(r => r.channel === 'brand_store').length, 3);
});

test('the point of a December row lies in its province, and its neighbourhood is the one the point lies in', () => {
  const frames = new Map(provinces.features.map(f => [f.properties.nameEn, f]));
  const placed = december.filter(hasPoint);
  assert.equal(placed.length, 457);
  for (const r of placed) assert.ok(pointInFeature(r, frames.get(r.province)), `${r.id} ${r.province}`);
  for (const r of december) assert.equal(r.neighborhood, assignNeighborhood(r, geojson)?.properties.nameEn || '', r.id);
  const roles = placed.map(r => describeGeometry(r).level);
  assert.deepEqual([roles.filter(l => l === 'official').length, roles.filter(l => l === 'host').length], [69, 388]);
});

test('a row without a point stays in the lists and counts and gets no pin', () => {
  const without = december.filter(r => !hasPoint(r));
  assert.deepEqual(without.map(r => r.id), report.december.noPoint);
  assert.equal(without.length, 41);
  assert.deepEqual(filterRows(without).length, 41);
  assert.equal(pointFeatures(without).features.length, 0);
  assert.ok(without.every(r => r.latitude === null && r.coordinateSource === null && describeGeometry(r).label === 'ยังไม่มีพิกัด'));
});

test('a venue id opens a venue: every id has its mall, new malls carry the register’s id, rows the register left open have none', () => {
  for (const r of data.rows) if (r.mallId) assert.ok(centers.has(r.mallId), r.id);
  for (const c of data.centers) assert.ok(c.name && Number.isFinite(c.latitude) && Number.isFinite(c.longitude) && c.externalId, c.id);
  const added = data.centers.slice(39);
  assert.equal(added.length, 63);
  assert.ok(added.every(c => /^(?:SC|VN)-/.test(c.id) && c.externalId === c.id), 'no production id joins the file');
  assert.equal(new Set(data.centers.map(c => c.externalId)).size, 102, 'one mall, one entry');
  assert.equal(report.december.noVenue.length, 50);
  assert.ok(report.december.noVenue.every(id => byId.get(id).mallId === ''));
  assert.equal(december.filter(r => r.mallId).length, 448);
  assert.deepEqual(report.december.venuesOutsideTheRegister, ['SC-009296', 'SC-015907']);
});

test('one place is one entry: a venue label in a province does not stand with and without a venue', () => {
  const open = new Set(report.december.noVenue), places = new Map();
  for (const r of refreshed) if (!open.has(r.id)) {
    const key = `${r.venue.trim().toLowerCase()}|${r.province}`;
    places.set(key, (places.get(key) || new Set()).add(r.mallId));
  }
  for (const [key, ids] of places) assert.equal(ids.size, 1, key);
  const phuket = data.centers.find(c => c.name === 'Central Phuket');
  assert.equal(refreshed.filter(r => r.venue === 'Central Phuket Floresta' && r.mallId === phuket.id).length, 24);
});

test('the shops of a mall with a published outline are in it, each in one building', () => {
  const hosts = new Map(buildings.features.map(f => [f.properties.host_id, f.properties]));
  const at = new Map();
  for (const [id, p] of hosts) for (const outlet of p.outlet_ids) { assert.ok(!at.has(outlet), `${outlet} stands in two buildings`); at.set(outlet, id); }
  const owned = new Set([...hosts.values()].flatMap(p => p.mall_ids));
  for (const r of december) assert.equal(at.has(r.id), owned.has(r.mallId), r.id);
  for (const [outlet, id] of at) { const mall = byId.get(outlet).mallId; if (mall) assert.ok(hosts.get(id).mall_ids.includes(mall), outlet); }
  const both = [...hosts.values()].filter(p => p.mall_ids.includes(data.centers.find(c => c.name === 'Central Phuket').id));
  assert.equal(both.length, 2, 'Central Phuket opens with both of its buildings');
  assert.equal(buildings.metadata.matched_refresh_rows, 659);
});

test('an older row matched to a refreshed row is not a second branch: “all” leaves it out, its evidence stays', () => {
  const matched = older.filter(r => r.matchedTo), all = filterRows(data.rows, {cohort: 'all'});
  assert.equal(matched.length, 57);
  assert.deepEqual(Object.fromEntries(matched.map(r => [r.id, r.matchedTo])), report.olderListMatched);
  assert.ok(matched.every(r => byId.get(r.matchedTo)?.origin === 'market_refresh'));
  assert.equal(all.length, 1006);
  assert.ok(all.every(r => !r.matchedTo) && refreshed.every(r => all.includes(r)));
  // The number of a brand and of a venue under “all” is the refreshed rows and the older rows nobody has matched.
  const count = (rows, id) => summarize(rows, data.centers).centers.find(c => c.id === id)?.pos || 0;
  for (const r of matched) if (r.mallId) assert.equal(count(all, r.mallId), data.rows.filter(x => x.mallId === r.mallId && !x.matchedTo).length, r.id);
  assert.equal(rankVenues(all, data.centers).reduce((n, v) => n + v.pos, 0), 1006);
  assert.equal(filterRows(data.rows, {cohort: 'legacy'}).length, 216, 'the older list keeps every row');
  assert.equal(filterRows(data.rows, {cohort: 'closed'}).length, 21, 'every closure on record stays');
});

test('the card of a branch shows the older entry with its evidence, and the older entry leads to the branch', () => {
  const old = byId.get('LEG-0248'), now = byId.get(old.matchedTo), scope = {rows: filterRows(data.rows), records: data.rows, geojson, centers: data.centers};
  assert.equal(now.brand, 'A.P.C.');
  const card = renderStore(buildStoreDetail(now, scope));
  assert.ok(card.includes('<dt>รายการเดิม</dt>') && card.includes('หลักฐานเดิม') && card.includes(old.source.replaceAll('&', '&amp;')));
  assert.ok(renderStore(buildStoreDetail(old, scope)).includes(`data-action="select-store" data-id="${now.id}"`));
  const alone = refreshed.find(r => !older.some(o => o.matchedTo === r.id));
  assert.ok(!renderStore(buildStoreDetail(alone, scope)).includes('รายการเดิม'));
});

test('new venues open with their rows: Khon Kaen, Mega Bangna, Phuket, Chiang Mai', () => {
  for (const [id, province, least] of [['SC-002835', 'Khon Kaen', 5], ['SC-015770', 'Chiang Mai', 2], ['SC-C3650', 'Surat Thani', 3], ['VN-84729ea268d764', 'Chiang Mai', 4]]) {
    const v = buildVenueProfile(filterRows(data.rows), {mallId: id, centers: data.centers, geojson});
    assert.ok(v && v.province === province && v.pos >= least && v.name, id);
  }
  const mega = data.centers.find(c => c.externalId === 'SC-012204');
  assert.equal(buildVenueProfile(filterRows(data.rows), {mallId: mega.id, centers: data.centers, geojson}).pos, 19);
  assert.equal(PROVINCES.length, 39);
});
