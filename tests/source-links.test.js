/**
 * Where a record comes from, on the page: a link when there is one; the site's name and the reason when the page's own
 * address carries a contact detail (`sourceSite`, `sourceWithheld`); the words for a CityMETER record, which has no
 * public page of its own. The row itself never disappears.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceLink, venueSource, pointSource, renderStore, renderVenue} from '../js/panel.js';
import {buildStoreDetail, buildVenueProfile} from '../js/profile-model.js';

const data = JSON.parse(readFileSync(new URL('../data/luxury.json', import.meta.url), 'utf8'));
const geojson = JSON.parse(readFileSync(new URL('../data/neighborhoods.geojson', import.meta.url), 'utf8'));
const scope = {rows: data.rows, geojson, centers: data.centers};

test('a withheld source shows the site and the reason, never a dead link', () => {
  const html = sourceLink({source: '', sourceSite: 'example.org', sourceWithheld: 'line_id'}, 'source', 'หลักฐาน');
  assert.ok(html.includes('example.org') && html.includes('ไม่แสดงลิงก์ เพราะที่อยู่ของหน้านั้นมีข้อมูลติดต่อ'));
  assert.ok(!html.includes('<a '));
  assert.match(sourceLink({sourceSite: 'example.org', sourceWithheld: 'line_id'}, 'source', 'รายการ', {brief: true}), /example\.org.*<small>ไม่แสดงลิงก์<\/small>/);
  assert.match(sourceLink({source: 'https://example.org/a'}, 'source', 'หลักฐาน'), /<a class="source-link" href="https:\/\/example\.org\/a"/);
  assert.equal(sourceLink({source: ''}, 'source', 'หลักฐาน'), '');
});

test('every outlet with a withheld link stays, with its status and its date, and its card names the site once', () => {
  const held = data.rows.filter(r => r.sourceWithheld || r.statusSourceWithheld || r.coordinateSourceWithheld);
  assert.equal(held.length, 4);
  for (const r of held) {
    assert.ok(r.status && /^\d{4}-\d\d-\d\d$/.test(r.checkedOn), r.id);
    const html = renderStore(buildStoreDetail(r, scope));
    assert.equal(html.split(r.sourceSite).length - 1, 1, `${r.id} names its site once`);
    assert.ok(html.includes('ไม่แสดงลิงก์ เพราะ'), r.id);
  }
});

test('a venue and a point from a CityMETER record say so in words: no address of a service', () => {
  for (const c of data.centers) assert.equal(c.source, 'CityMETER shopping centre record', c.id);
  const c = data.centers[0];
  const html = renderVenue(buildVenueProfile(data.rows, {mallId: c.id, centers: data.centers, geojson}));
  assert.ok(html.includes('ข้อมูลสถานที่จากระเบียนศูนย์การค้าของ CityMETER') && !html.includes(c.source));
  assert.equal(venueSource(''), '');
  const points = data.rows.filter(r => r.coordinateSource === 'CityMETER shopping centre record');
  assert.equal(points.length, 156);
  assert.equal(pointSource(points[0]), '<span class="hint">พิกัดจากระเบียนศูนย์การค้าของ CityMETER</span>');
  assert.match(pointSource({coordinateSource: 'https://example.org/a'}), /<a class="source-link"/);
  assert.ok(renderStore(buildStoreDetail(points[0], scope)).includes('พิกัดจากระเบียนศูนย์การค้าของ CityMETER'));
});
