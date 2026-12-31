/**
 * Dataset vocabulary, shared filter and summary helpers.
 *
 * Rows are brand–point-of-sale observations from data/luxury.json. Nothing in
 * this module mutates a row; filters return new arrays and summaries count
 * distinct brand labels separately from observation rows.
 */

/** Segment taxonomy. Order is the stable categorical series assignment (series.01–.08). */
export const SEGMENTS = Object.freeze({
  luxury_designer: 'Luxury designers',
  fine_jewelry: 'Fine jewellery',
  watches: 'Watches',
  upscale_streetwear: 'Upscale streetwear',
  thai_designer: 'Thai designers',
  curated_retailer: 'Curated retailers',
  beauty_fragrance: 'Beauty & fragrance',
  premium_extension: 'Accessible premium',
});

/** Short Thai labels for dense surfaces (matrix columns, chips). */
export const SEGMENT_SHORT = Object.freeze({
  luxury_designer: 'ดีไซเนอร์',
  fine_jewelry: 'จิวเวลรี',
  watches: 'นาฬิกา',
  upscale_streetwear: 'Streetwear',
  thai_designer: 'ดีไซน์ไทย',
  curated_retailer: 'Multibrand',
  beauty_fragrance: 'บิวตี้',
  premium_extension: 'พรีเมียม',
  __unclassified__: 'ยังไม่จัดกลุ่ม',
});

/**
 * The register keeps beauty & fragrance and accessible premium as an extension of the subject (DATA_METHOD, scope): the
 * page counts and names them beside the main group, so that a beauty counter never reads as a luxury boutique. `main` and
 * `extension` are values of the brand-group filter, like a segment id.
 */
export const EXTENSION_SEGMENTS = Object.freeze(['beauty_fragrance', 'premium_extension']);
export const isExtension = r => EXTENSION_SEGMENTS.includes(r.segment);
export const SEGMENT_GROUPS = Object.freeze({main: 'แฟชั่น จิวเวลรี และนาฬิกา', extension: 'บิวตี้และพรีเมียม'});
const inSegment = (r, value) => (value === 'main' ? !isExtension(r) : value === 'extension' ? isExtension(r) : r.segment === value);

export const CHANNELS = Object.freeze({
  mall: 'Boutique ในศูนย์การค้า',
  street_standalone: 'Street / standalone',
  department_store: 'Department store',
  curated_multibrand: 'Multibrand retailer',
  hotel_or_appointment: 'Hotel / appointment',
  downtown_travel_retail: 'Downtown duty-free',
  airport_travel_retail: 'Airport duty-free',
  outlet: 'Outlet',
  popup: 'Pop-up',
  brand_store: 'ร้านของแบรนด์ (brand store)',
  legacy: 'ประวัติเดิม',
});

export const COHORTS = Object.freeze({
  refresh: 'รายการที่ค้นใหม่',
  all: 'ทั้งหมด รวมประวัติเดิม',
  legacy: 'ประวัติเดิม',
  closed: 'ปิดถาวร',
});

/**
 * Provinces present in the dataset, keyed by the code CityMETER production uses
 * in its drill-down path (/v3/citymeter/{code}; observed on landometer.com,
 * 2026-10-22: BKK, PKT, CMI, SPK, NBI, CBI, PTE, UDN, NMA; the other codes are
 * those of the production boundaries as CityMETER · Hotel publishes them, read
 * 2026-10-23, and the same in CityMETER · Camera Shops). `en` is the value
 * stored in each row's `province` field; `th` is the breadcrumb label.
 */
export const PROVINCES = Object.freeze([
  {code: 'BKK', th: 'กรุงเทพมหานคร', en: 'Bangkok'},
  {code: 'PKT', th: 'ภูเก็ต', en: 'Phuket'},
  {code: 'CMI', th: 'เชียงใหม่', en: 'Chiang Mai'},
  {code: 'SPK', th: 'สมุทรปราการ', en: 'Samut Prakan'},
  {code: 'NBI', th: 'นนทบุรี', en: 'Nonthaburi'},
  {code: 'CBI', th: 'ชลบุรี', en: 'Chonburi'},
  {code: 'PTE', th: 'ปทุมธานี', en: 'Pathum Thani'},
  {code: 'UDN', th: 'อุดรธานี', en: 'Udon Thani'},
  {code: 'NMA', th: 'นครราชสีมา', en: 'Nakhon Ratchasima'},
  // The 30 provinces the December round adds, by the two-digit code of the Department of Provincial Administration.
  {code: 'AYA', th: 'พระนครศรีอยุธยา', en: 'Phra Nakhon Si Ayutthaya'},
  {code: 'LRI', th: 'ลพบุรี', en: 'Lop Buri'},
  {code: 'SRI', th: 'สระบุรี', en: 'Saraburi'},
  {code: 'RYG', th: 'ระยอง', en: 'Rayong'},
  {code: 'CTI', th: 'จันทบุรี', en: 'Chanthaburi'},
  {code: 'CCO', th: 'ฉะเชิงเทรา', en: 'Chachoengsao'},
  {code: 'PRI', th: 'ปราจีนบุรี', en: 'Prachin Buri'},
  {code: 'BRM', th: 'บุรีรัมย์', en: 'Buri Ram'},
  {code: 'SRN', th: 'สุรินทร์', en: 'Surin'},
  {code: 'UBN', th: 'อุบลราชธานี', en: 'Ubon Ratchathani'},
  {code: 'KKN', th: 'ขอนแก่น', en: 'Khon Kaen'},
  {code: 'NKI', th: 'หนองคาย', en: 'Nong Khai'},
  {code: 'RET', th: 'ร้อยเอ็ด', en: 'Roi Et'},
  {code: 'SNK', th: 'สกลนคร', en: 'Sakon Nakhon'},
  {code: 'MDH', th: 'มุกดาหาร', en: 'Mukdahan'},
  {code: 'LPG', th: 'ลำปาง', en: 'Lampang'},
  {code: 'CRI', th: 'เชียงราย', en: 'Chiang Rai'},
  {code: 'NSN', th: 'นครสวรรค์', en: 'Nakhon Sawan'},
  {code: 'TAK', th: 'ตาก', en: 'Tak'},
  {code: 'PLK', th: 'พิษณุโลก', en: 'Phitsanulok'},
  {code: 'RBR', th: 'ราชบุรี', en: 'Ratchaburi'},
  {code: 'KRI', th: 'กาญจนบุรี', en: 'Kanchanaburi'},
  {code: 'SPB', th: 'สุพรรณบุรี', en: 'Suphan Buri'},
  {code: 'NPT', th: 'นครปฐม', en: 'Nakhon Pathom'},
  {code: 'PBI', th: 'เพชรบุรี', en: 'Phetchaburi'},
  {code: 'PKN', th: 'ประจวบคีรีขันธ์', en: 'Prachuap Khiri Khan'},
  {code: 'NST', th: 'นครศรีธรรมราช', en: 'Nakhon Si Thammarat'},
  {code: 'SNI', th: 'สุราษฎร์ธานี', en: 'Surat Thani'},
  {code: 'SKA', th: 'สงขลา', en: 'Songkhla'},
  {code: 'TRG', th: 'ตรัง', en: 'Trang'},
]);
export const provinceByCode = code => PROVINCES.find(p => p.code === String(code || '').toUpperCase()) || null;
export const provinceByName = en => PROVINCES.find(p => p.en === en) || null;
/** The Thai name the page shows; the data carries the English one. */
export const provinceTh = en => provinceByName(en)?.th || String(en ?? '');
/** Accept a production code (BKK) or a dataset name (Bangkok); returns the dataset name or ''. */
export const provinceNameFrom = value => (provinceByCode(value) || provinceByName(value))?.en || '';

/**
 * What the colours, ranks and labels of an area count. With several brands in the selection: distinct brands. When the
 * filters leave one brand every area would read “1”, so the page counts that brand's branches and says so. A model takes
 * the measure of its own rows, and everything drawn from it (map, legend, labels, lists, charts) reads that measure.
 */
export const MEASURES = Object.freeze({
  brands: Object.freeze({id: 'brands', field: 'brands', unit: 'แบรนด์', other: 'pos', otherUnit: 'สาขา'}),
  branches: Object.freeze({id: 'branches', field: 'pos', unit: 'สาขา', other: 'brands', otherUnit: 'แบรนด์'}),
});
/** One company with several brands is counted by its boutiques too. */
const oneCompany = rows => rows.length > 0 && Boolean(rows[0].owner) && rows.every(r => r.owner === rows[0].owner);
export const measureOf = (rows = []) => (new Set(rows.map(r => r.brand)).size === 1 || oneCompany(rows) ? MEASURES.branches : MEASURES.brands);

/** A usable source coordinate inside Thailand's bounding box. */
export const hasPoint = r => Number.isFinite(r.latitude) && Number.isFinite(r.longitude) &&
  r.latitude >= 5 && r.latitude <= 21 && r.longitude >= 97 && r.longitude <= 106;

export const isClosed = r => r.status === 'permanently closed';

/**
 * A row of the older list that the register has tied to a refreshed row (`matchedTo`: that row's id): the brand at that
 * place is counted by the refreshed row, so the older one is evidence, not a second branch.
 */
export const isMatchedHistory = r => Boolean(r.matchedTo);

/**
 * Shared filter used by map, counters, charts, panel and table.
 * Default cohort `refresh` = market_refresh rows minus permanently closed and
 * conflict-review rows. Legacy history and closures remain selectable.
 * `all` counts a branch once: a matched row of the older list stays out of it
 * and keeps its place under `legacy` (and `closed`), and on the card of the
 * row it is matched to.
 */
export function filterRows(rows, f = {}) {
  const q = (f.search || '').trim().toLocaleLowerCase();
  return rows.filter(r => {
    if (f.cohort === 'closed' && !isClosed(r)) return false;
    if (f.cohort === 'legacy' && !r.origin.startsWith('legacy_')) return false;
    if (f.cohort === 'all' && isMatchedHistory(r)) return false;
    if ((!f.cohort || f.cohort === 'refresh') && (r.origin !== 'market_refresh' || isClosed(r) || r.status === 'closure_conflict_review')) return false;
    if (f.segment && !inSegment(r, f.segment)) return false;
    if (f.brand && r.brandId !== f.brand && r.brand !== f.brand) return false;
    if (f.owner && r.owner !== f.owner) return false;
    if (f.province && r.province !== f.province) return false;
    if (f.channel && r.channel !== f.channel) return false;
    if (f.venue && r.venue !== f.venue) return false;
    if (f.mallId && r.mallId !== f.mallId) return false;
    if (f.mallIds && !f.mallIds.has(r.mallId)) return false;
    if (f.neighborhoodIds && !f.neighborhoodIds.has(r.id)) return false;
    return !q || [r.brand, r.name, r.venue, r.neighborhood, r.province].some(v => (v || '').toLocaleLowerCase().includes(q));
  });
}

/** Counts for the selection: distinct brands, POS rows, mapped rows, centers and segments. */
export function summarize(rows, shoppingCenters) {
  const grouped = new Map();
  for (const r of rows) {
    if (!r.mallId) continue;
    if (!grouped.has(r.mallId)) grouped.set(r.mallId, []);
    grouped.get(r.mallId).push(r);
  }
  const centers = shoppingCenters.filter(c => grouped.has(c.id)).map(c => {
    const rs = grouped.get(c.id);
    return {...c, brands: new Set(rs.map(r => r.brand)).size, pos: rs.length, venue: rs[0].venue, segments: [...new Set(rs.map(r => r.segment))]};
  }).sort((a, b) => b.brands - a.brands || a.name.localeCompare(b.name));
  const segments = Object.entries(SEGMENTS).map(([id, name]) => ({id, name, count: rows.filter(r => r.segment === id).length})).filter(r => r.count);
  return {brands: new Set(rows.map(r => r.brand)).size, pos: rows.length, mapped: rows.filter(hasPoint).length, centers, segments};
}

/** Retained compatibility model: top three shopping centers (the pre-neighborhood Aha). */
export function summarizeFirstInsight(rows = [], shoppingCenters = []) {
  const selected = Array.isArray(rows) ? rows : [], hosts = Array.isArray(shoppingCenters) ? shoppingCenters : [];
  const summary = summarize(selected, hosts), centers = summary.centers.slice(0, 3);
  const centerIds = centers.map(center => center.id), ids = new Set(centerIds);
  const topRows = selected.filter(row => ids.has(row.mallId));
  // A brand present in several centers contributes once to the coverage numerator.
  const brands = new Set(topRows.map(row => row.brand)).size, totalBrands = summary.brands;
  return {centers, centerIds, brands, totalBrands, share: totalBrands ? (brands / totalBrands) * 100 : 0, pos: topRows.length, totalPos: selected.length};
}

/**
 * One GeoJSON point feature per mapped row. Co-location never merges rows and
 * never changes the source coordinate; screen displacement lives in pins.js.
 */
export function pointFeatures(rows) {
  return {
    type: 'FeatureCollection',
    features: rows.filter(hasPoint).map(r => ({
      type: 'Feature', id: r.id,
      geometry: {type: 'Point', coordinates: [r.longitude, r.latitude]},
      properties: {id: r.id, brand: r.brand, venue: r.venue, closed: isClosed(r) ? 1 : 0},
    })),
  };
}

export const safeURL = value => {
  try { const u = new URL(value); return u.protocol === 'https:' && !/(^|\.)github(usercontent)?\.com$/.test(u.hostname) ? u.href : ''; }
  catch { return ''; }
};

/** Retained for tests and scripted exports; there is no CSV control in the UI (INV07). */
export function toCSV(rows) {
  const headers = ['id', 'brand', 'name', 'venue', 'province', 'segment', 'channel', 'status', 'origin', 'latitude', 'longitude', 'geometryRole', 'geometryStatus', 'coordinateSource', 'mallId', 'source', 'statusSource', 'checkedOn'];
  const quote = v => { const s = v == null ? '' : String(v); return '"' + (/^[=+@\-]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"'; };
  return '﻿' + [headers, ...rows.map(r => headers.map(h => r[h]))].map(a => a.map(quote).join(',')).join('\r\n');
}
