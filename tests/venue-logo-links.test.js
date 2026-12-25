/**
 * At the owner's request of 2026-11-24: files the registry lists as pending transfer whose bytes other CityMETER demos
 * already ship (data/venue-logo-links.json, scripts/attach-family-venue-logos.py, kit citymeter-logos VenuePool.by_sha).
 * data/venue-logos.json stays the research registry. The malls it does not list take the family's logo of the same venue
 * id (`register`, VenuePool.resolve), in one SVG.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {configureVenueLogos, getVenueLogo, venueLogoMarkup, withFamilyVenueLogos} from '../js/venue-logos.js';

const ROOT = new URL('../', import.meta.url);
const bytes = path => readFileSync(new URL(path, ROOT));
const read = path => JSON.parse(bytes(path).toString('utf8'));
const sha = buf => createHash('sha256').update(buf).digest('hex');
const links = read('data/venue-logo-links.json');
const registry = read('data/venue-logos.json');
const pending = new Map(registry.meta.pending.map(p => [p.logoKey, p]));

test('the kit is the same bytes as its record and its rules hold', () => {
  const kit = read('scripts/logo-kit/kit.json');
  for (const [path, hash] of Object.entries(kit.files)) assert.equal(sha(bytes(path)), hash, `${path} differs from citymeter-logos ${kit.version}`);
  assert.equal(links.meta.kit, `citymeter-logos ${kit.version}`);
  const run = spawnSync('python3', ['-I', new URL('test_logo_kit.py', import.meta.url).pathname], {encoding: 'utf8'});
  assert.equal(run.status, 0, run.stderr || run.stdout);
});

test('every file is a pending file of the registry, byte for byte as the sheet recorded', () => {
  assert.equal(links.meta.inputs.registrySha256, sha(bytes('data/venue-logos.json')), 'data/venue-logos.json changed: run scripts/attach-family-venue-logos.py again');
  for (const a of links.assets) {
    const p = pending.get(a.key);
    assert.ok(p, `${a.key} is not pending in the registry`);
    assert.equal(a.file, `assets/venue-logos-family/${p.file}`);
    assert.equal(sha(bytes(a.file)), p.sheetSha256, a.file);
    assert.equal(a.bytes, p.bytes);
  }
  assert.equal(links.assets.length + links.meta.stillPending.length, registry.meta.pending.length);
  assert.deepEqual(readdirSync(new URL('assets/venue-logos-family/', ROOT)).sort(), links.assets.map(a => a.file.split('/').pop()).sort());
});

test('links fill only labels and centres the registry ties to that key and leaves empty', () => {
  for (const [label, key] of Object.entries(links.venues)) {
    assert.ok(pending.get(key)?.venues.includes(label), `${label} is not tied to ${key}`);
    assert.equal(registry.venues.find(v => v.label === label)?.key, null, `${label} already has a logo`);
  }
  for (const [id, key] of Object.entries(links.centers)) {
    const c = registry.centers.find(x => x.id === id);
    assert.ok(c && c.key === null && pending.get(key).venues.includes(c.label), `${id}`);
  }
  const keyed = registry.centers.find(c => c.key);
  const merged = withFamilyVenueLogos(registry, {...links, centers: {...links.centers, [keyed.id]: links.assets[0].key}});
  configureVenueLogos(merged);
  assert.equal(getVenueLogo({mallId: keyed.id}).key, keyed.key, 'a key the registry gives is never replaced');
  assert.equal(withFamilyVenueLogos(registry, null), registry, 'without the file nothing changes');
});

test('Central Ladprao and ICONSIAM show the files the sheet recorded', () => {
  configureVenueLogos(withFamilyVenueLogos(registry, links));
  const ladprao = registry.centers.find(c => c.name === 'Central Ladprao');
  assert.equal(getVenueLogo({mallId: ladprao.id})?.file, 'assets/venue-logos-family/central-ladprao.png');
  assert.equal(getVenueLogo({venue: 'ICONSIAM'})?.file, 'assets/venue-logos-family/iconsiam.svg');
  assert.equal(getVenueLogo({venue: 'Siam Kempinski Hotel'}), null, 'a file still pending stays name only');
});

test('a mall the registry does not list shows the logo the family gives its venue id, or its name', () => {
  const {register} = links, malls = read('data/luxury.json').centers, listed = new Set(registry.centers.map(c => c.id));
  const later = malls.filter(c => !listed.has(c.id));
  assert.deepEqual([...register.centers.map(c => c.id), ...register.without].sort(), later.map(c => c.id).sort(), 'data/luxury.json changed: run scripts/attach-family-venue-logos.py again');
  assert.deepEqual([later.length, register.centers.length, register.without.length], [63, 40, 23]);
  // One SVG: a symbol for every file, its bytes unchanged.
  const svg = bytes(register.sprite.file).toString('utf8');
  assert.equal(sha(bytes(register.sprite.file)), register.sprite.sha256);
  assert.equal(svg.split('<symbol ').length - 1, register.assets.length);
  for (const a of register.assets) {
    const data = svg.match(new RegExp(`<symbol id="${a.key}"[^>]*><image [^>]*href="data:${a.mime.replace(/[+/]/g, '.')};base64,([^"]+)"`))?.[1];
    assert.equal(sha(Buffer.from(data || '', 'base64')), a.sha256, a.key); assert.equal(a.key, `VL-${a.sha256.slice(0, 16)}`);
  }
  const known = new Set([...registry.assets, ...links.assets, ...register.assets].map(a => a.key));
  for (const c of register.centers) { assert.ok(known.has(c.key), c.id); assert.equal(malls.find(m => m.id === c.id).name, c.name); }
  assert.equal(configureVenueLogos(withFamilyVenueLogos(registry, links)).complete, true);
  for (const c of register.centers) assert.equal(getVenueLogo({mallId: c.id}).key, c.key);
  for (const id of register.without) assert.equal(getVenueLogo({mallId: id, venue: ''}), null, id);
  assert.match(venueLogoMarkup({mallId: 'SC-002835'}, {size: 'lg', decorative: false}), new RegExp(`role="img" aria-label="โลโก้ Central Khonkaen"><use href="assets/venue-logos-register\\.svg\\?v=${register.sprite.sha256.slice(0, 12)}#VL-`));
  assert.match(getVenueLogo({mallId: 'SC-007290'}).roleLabel, /โครงการแม่/, 'Future Park & Zpell shows the mark of its parent complex and says so');
});
