/**
 * What the first screen says since the file holds 39 provinces and as many beauty counters as boutiques: the finding is
 * said for the main group and for beauty and accessible premium, one brand is read by its branches, the country names the
 * provinces with most and lists all of them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EXTENSION_SEGMENTS, MEASURES, SEGMENT_GROUPS, SEGMENTS, filterRows, isExtension, measureOf, summarize} from '../js/model.js';
import {groupShares, summarizeAreaInsight} from '../js/area-insight.js';
import {buildBrandReach, buildOverviewInsights, buildSegmentMix, buildStoreDetail, buildVenueProfile} from '../js/profile-model.js';
import {BESIDE, buildAreaModel, labelledAreas} from '../js/map-layers.js';
import {PROVINCE_LABELS_FEW, buildProvinceModel, provinceRanking} from '../js/provinces.js';
import {PROVINCES_SHOWN, renderFilterChips, renderOverview, renderStore, renderVenue} from '../js/panel.js';
import {COUNT_SCALE} from '../js/scales.js';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const text = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = read('data/luxury.json'), geojson = read('data/neighborhoods.geojson'), provinces = read('data/provinces.geojson');
const rows = filterRows(data.rows), brands = list => new Set(list.map(r => r.brand)).size;
const segments = Object.entries(SEGMENTS).map(([id, name]) => ({id, name}));
/** The overview of a selection as js/app.js hands it to the panel. */
function overviewOf(selection, focusMode = 'auto') {
  const insight = summarizeAreaInsight(selection, geojson), model = buildProvinceModel(selection, provinces);
  return renderOverview({insight, overview: buildOverviewInsights(selection, geojson, segments), summary: summarize(selection, data.centers), focusMode, areaModel: buildAreaModel(selection, geojson), asOf: data.meta.asOf, rounds: data.meta.rounds,
    provinces: provinceRanking(model), provinceMeasure: model.measure, shares: groupShares(selection, geojson, insight.areaIds), segmentMix: buildSegmentMix(selection), reach: buildBrandReach(selection, geojson, data.centers)});
}

test('the main group and the extension share out the rows, and no brand stands in both', () => {
  const main = filterRows(data.rows, {segment: 'main'}), extension = filterRows(data.rows, {segment: 'extension'});
  assert.deepEqual([main.length, brands(main), extension.length, brands(extension)], [470, 113, 373, 36]);
  assert.equal(main.length + extension.length, rows.length); assert.equal(brands(main) + brands(extension), brands(rows));
  assert.ok(extension.every(isExtension) && !main.some(isExtension));
  assert.deepEqual(EXTENSION_SEGMENTS, ['beauty_fragrance', 'premium_extension']);
  assert.ok(renderFilterChips({segment: 'main'}, {}).includes(SEGMENT_GROUPS.main));
});

test('the first finding is said for both groups, and adds up to the finding', () => {
  const insight = summarizeAreaInsight(rows, geojson), shares = groupShares(rows, geojson, insight.areaIds);
  assert.deepEqual(shares.main, {brands: 103, totalBrands: 113, pos: 217, totalPos: 470});
  assert.deepEqual(shares.extension, {brands: 36, totalBrands: 36, pos: 79, totalPos: 373});
  assert.deepEqual([shares.main.brands + shares.extension.brands, shares.main.pos + shares.extension.pos], [insight.brands, insight.pos]);
  const html = overviewOf(rows);
  assert.ok(html.includes('93%') && html.includes('data-action="filter-segment" data-id="main"'));
  assert.match(html, new RegExp(`${SEGMENT_GROUPS.main} <span class="data-number">103</span> จาก 113`));
  assert.match(html, new RegExp(`${SEGMENT_GROUPS.extension} <span class="data-number">36</span> จาก 36`));
  assert.ok(!overviewOf(filterRows(data.rows, {segment: 'main'})).includes('aha-split'), 'one group alone is not split');
});

test('beauty and accessible premium stand under their own heading in every list of brand groups', () => {
  const heading = `กลุ่มขยาย: ${SEGMENT_GROUPS.extension}`;
  const paragon = data.centers.find(c => c.name === 'Siam Paragon');
  for (const html of [overviewOf(rows), renderVenue(buildVenueProfile(rows, {mallId: paragon.id, centers: data.centers, geojson}))]) {
    const at = html.indexOf(heading);
    assert.ok(at > 0 && html.indexOf('Luxury designers') < at && html.indexOf('Watches') < at);
    assert.ok(html.indexOf('Beauty &amp; fragrance') > at && html.indexOf('Accessible premium') > at);
  }
});

test('one brand is counted by its branches: map, legend, labels, lists and the first reading', () => {
  assert.equal(measureOf(rows), MEASURES.brands);
  const one = filterRows(data.rows, {search: 'JOURNAL'}), model = buildProvinceModel(one, provinces), reach = buildBrandReach(one, geojson, data.centers);
  assert.equal(measureOf(one), MEASURES.branches);
  assert.deepEqual([model.measure, buildAreaModel(one, geojson).measure], [MEASURES.branches, MEASURES.branches]);
  const bangkok = model.provinces.find(p => p.code === 'BKK');
  assert.deepEqual([bangkok.brands, bangkok.pos, bangkok.value], [1, 43, 43]);
  assert.deepEqual([reach.brand, reach.pos, reach.provinces.length, reach.unplaced], ['JOURNAL', 80, 15, 10]);
  assert.equal(reach.provinces.reduce((n, p) => n + p.pos, 0), 80);
  const html = overviewOf(one, 'none');
  assert.ok(html.includes('สาขาของ JOURNAL ใน 15 จังหวัด') && html.includes('data-action="select-province" data-id="BKK"'));
  assert.ok(!html.includes('ของแบรนด์อยู่ใน') && html.includes('กลุ่มขยาย'), 'a share of one brand says nothing');
  assert.equal(buildBrandReach(rows, geojson, data.centers), null);
  assert.match(text('js/app.js'), /state\.autoFocus && !zoneOpen\(\) && !subjectOn\(\) && !feature && !oneBrand\(\) \? top\.areaIds : \[\]/, 'one brand is shown whole');
});

test('the panel lists every province that holds a branch: the first eight open, the others behind one press', () => {
  const html = overviewOf(rows), [open, more] = html.split('<details class="province-more">');
  assert.equal((open.match(/data-action="select-province"/g) || []).length, PROVINCES_SHOWN);
  assert.equal((more.match(/data-action="select-province"/g) || []).length, 39 - PROVINCES_SHOWN);
  assert.ok(more.startsWith('<summary>อีก 31 จังหวัด</summary>'));
  assert.ok(html.indexOf('province-more') < html.indexOf('rank-title'), 'the neighbourhoods follow');
});

test('over the country the largest provinces take the labels, each label in touch with its province', () => {
  const model = buildProvinceModel(rows, provinces), order = labelledAreas(model.provinces);
  assert.deepEqual(order.slice(0, 5).map(p => p.code), ['BKK', 'SPK', 'PKT', 'CMI', 'NBI']);
  assert.equal(labelledAreas(model.provinces, 'TRG')[0].code, 'TRG', 'the chosen province comes first');
  assert.ok(order.every((p, i) => !i || order[i - 1].value >= p.value));
  assert.equal(PROVINCE_LABELS_FEW.count, 10);
  for (const [dx, dy] of BESIDE(120)) assert.ok(Math.abs(dx) <= 70 && Math.abs(dy) <= 34);
  assert.match(text('js/app.js'), /offsets: BESIDE, few: PROVINCE_LABELS_FEW/);
});

test('the country takes the 41 samples of the scale by rank: no two sizes of province read the same', () => {
  const {classes} = buildProvinceModel(rows, provinces), fills = classes.levels.map(l => l.fill);
  assert.equal(classes.steps, 41);
  assert.equal(new Set(fills).size, fills.length);
  assert.ok(fills.every(f => COUNT_SCALE.lut.includes(f)));
  assert.deepEqual([classes.min, classes.max], [1, 149]);
});

test('a row without a point is never said to be outside a neighbourhood: the list and its card say the point is missing', () => {
  assert.match(overviewOf(rows), /อีก 386 สาขาอยู่นอกย่านที่นิยามไว้ · 41 สาขายังไม่มีพิกัด/);
  const card = id => renderStore(buildStoreDetail(data.rows.find(r => r.id === id), {rows, records: data.rows, geojson, centers: data.centers}));
  const open = card('POS-149354003994'), street = card('POS-988387b42a30'), placed = card('POS-442f4090474e');
  for (const html of [open, street]) {
    assert.match(html, /<dt>ย่าน<\/dt><dd>ยังระบุไม่ได้ เพราะยังไม่มีพิกัด<\/dd>/); assert.doesNotMatch(html, /นอกย่านที่นิยามไว้/);
    assert.equal(html.split('ยังไม่มีพิกัด').length - 1, 2, 'once for the neighbourhood, once for the point');
  }
  // A counter in an airport whose venue the register left open says so; a street shop has no venue to miss.
  assert.match(open, /ยังไม่จับคู่กับทะเบียนศูนย์การค้า/); assert.doesNotMatch(street, /ทะเบียนศูนย์การค้า/); assert.doesNotMatch(placed, /ยังไม่จับคู่/);
});

test('the map of a branch without a point shows its province', () => {
  const app = text('js/app.js');
  assert.match(app, /function frameStore\(r[\s\S]*?provinceBounds\(state\.provinces, provinceByName\(r\.province\)\?\.code/);
  assert.equal(app.split('framePoint(state.map').length - 1, 1, 'one function frames a branch');
  for (const r of rows.filter(r => !Number.isFinite(r.latitude))) assert.ok(provinces.features.some(f => f.properties.nameEn === r.province || f.properties.code === buildProvinceModel([r], provinces).provinces.find(p => p.pos)?.code), r.id);
});

test('the page is Thai: a province is said in Thai wherever the panel names one', () => {
  const card = renderStore(buildStoreDetail(data.rows.find(r => r.id === 'POS-73c1c1f0340b'), {rows, records: data.rows, geojson, centers: data.centers}));
  assert.match(card, /Robinson Chiang Mai · เชียงใหม่/);
  assert.match(renderVenue(buildVenueProfile(rows, {mallId: 'SC-002835', venue: 'Central Khonkaen', centers: data.centers, geojson})), /เซ็นทรัล ขอนแก่น · ขอนแก่น/);
  assert.match(renderFilterChips({province: 'Chonburi'}, {}), /<span>ชลบุรี<\/span>/);
});

test('the documents quote the numbers of the file: the finding, its two sides and the counts of the round', () => {
  const insight = summarizeAreaInsight(rows, geojson), shares = groupShares(rows, geojson, insight.areaIds), n = x => x.toLocaleString('en-US');
  const snapshot = read('handoff/product-brief.json').firstAha.defaultSnapshot, receipts = read('data/build-report.json').counts;
  assert.deepEqual([snapshot.areas, snapshot.brands, snapshot.totalBrands, snapshot.sharePercentDisplayed, snapshot.pos, snapshot.totalPos, snapshot.assignedPos, snapshot.unplacedPos],
    [insight.areaIds, insight.brands, insight.totalBrands, Math.round(insight.share), insight.pos, insight.totalPos, insight.assignedPos, rows.filter(r => !Number.isFinite(r.latitude)).length]);
  assert.deepEqual([snapshot.mainGroup, snapshot.extensionGroup], [shares.main, shares.extension]);
  const said = `${Math.round(insight.share)}%`, count = `${insight.brands} จาก ${insight.totalBrands}`, main = `${shares.main.brands} จาก ${shares.main.totalBrands} แบรนด์`;
  for (const path of ['PRODUCT_STATEMENT.md', 'docs/BUILD_CARD.md']) for (const quote of [said, count, main]) assert.ok(text(path).includes(quote), `${path}: ${quote}`);
  const {meta} = data;
  for (const quote of [n(meta.records), n(meta.distinctRecords), `${meta.refreshWithCoordinates}/${meta.refreshRows}`, String(rows.length), `${insight.assignedPos}/${rows.length}`]) assert.ok(text('README.md').includes(quote), `README.md: ${quote}`);
  for (const quote of [n(meta.records), n(meta.distinctRecords), `${meta.refreshWithCoordinates}/${meta.refreshRows}`, `**${meta.shoppingCenters} ศูนย์และสถานที่**`, `${receipts.inHostBuildings}/${receipts.refreshed}`]) assert.ok(text('DATA_METHOD.md').includes(quote), `DATA_METHOD.md: ${quote}`);
});
