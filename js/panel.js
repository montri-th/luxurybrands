/**
 * Reading panel views as HTML strings. Pure: no DOM access, no map.
 *
 * Every actionable element carries data-action (and data-id / data-value) and
 * the app binds one delegated click handler. Actions:
 *   select-area · select-store · select-venue · search-brand · back
 *   explore-top · clear-focus · open-charts · open-table · clear-filter · select-province · filter-segment
 *
 * Copy is Thai, short and natural (owner instruction 2026-10-22: no caveats on
 * screen — provenance lives in the data section, help and docs). Units:
 * แบรนด์ = distinct brand labels, สาขา = one brand point of sale (store, counter or
 * shop-in-shop), สถานที่ = venue. Closures stay factual; missing is never zero.
 * Metric tiles and section headings carry pictograms (Material Symbols Rounded
 * subset, js/navigation.js PICTOGRAM_CONTRACT) so labels can stay one word; the
 * text is the meaning, the pictogram is decorative.
 */
import {EXTENSION_SEGMENTS, MEASURES, SEGMENTS, SEGMENT_GROUPS, SEGMENT_SHORT, hasPoint, isExtension, provinceTh} from './model.js';
import {brandLogoMarkup, getBrandLogo} from './brand-logos.js';
import {venueLogoMarkup, getVenueLogo} from './venue-logos.js';
import {LANG} from './shell/i18n.js';

const NUMBER = new Intl.NumberFormat('th-TH', {maximumFractionDigits: 0});
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const num = n => NUMBER.format(n);
/** How this dataset draws its ย่าน (shown on the ย่าน panel next to the boundary). */
const methodLink = label => `<a class="source-link" href="DATA_METHOD.md" target="_blank" rel="noopener">${esc(label)}</a>`;
const safeURL = value => { try { const u = new URL(value); return u.protocol === 'https:' && !/(^|\.)github(usercontent)?\.com$/.test(u.hostname) ? u.href : ''; } catch { return ''; } };
const SEGMENT_ORDER = Object.keys(SEGMENTS);
const segIndex = id => Math.max(0, SEGMENT_ORDER.indexOf(id) + 1);

export function link(url, label, cls = 'source-link') {
  const u = safeURL(url);
  return u ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${esc(label)}</a>` : '';
}

/**
 * A source link — or, where the page's own address carries a telephone number, an e-mail address, a LINE account or a
 * personal account, the site's name and why no link is shown (scripts/contact_rule.py, scripts/publication_filter.py).
 */
export function sourceLink(row, field, label, {brief = false} = {}) {
  const site = row?.[`${field}Site`];
  if (row?.[field]) return link(row[field], label);
  if (!site) return '';
  const name = `<span title="ชื่อเว็บไซต์ของแหล่งที่ทะเบียนอ้าง"><span class="source-site" translate="no">${esc(site)}</span></span>`;
  return brief ? `${name}<small>ไม่แสดงลิงก์</small>` : `<span class="source-withheld">${name} <span class="hint">ชื่อเว็บไซต์ของแหล่งที่ทะเบียนอ้าง</span><br><span class="hint">ไม่แสดงลิงก์ เพราะที่อยู่ของหน้านั้นมีข้อมูลติดต่อ</span></span>`;
}
/** What a CityMETER record is called on the page: the data names it in words, as it has no public page of its own. */
export const isCityMeterRecord = source => /^CityMETER [a-z ]+ (?:record|layer)$/.test(source || '');
export const venueSource = source => (isCityMeterRecord(source) ? '<span class="hint">ข้อมูลสถานที่จากระเบียนศูนย์การค้าของ CityMETER</span>' : '');
/** Where a point comes from: a link, or the CityMETER record in words. */
export const pointSource = (row, {brief = false} = {}) => (isCityMeterRecord(row?.coordinateSource)
  ? `<span class="hint">${brief ? 'พิกัด: ระเบียน CityMETER' : 'พิกัดจากระเบียนศูนย์การค้าของ CityMETER'}</span>` : sourceLink(row, 'coordinateSource', 'พิกัด', {brief}));

export function thaiDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${d} ${months[m - 1]} ${y + 543}`;
}

export function statusPill(status) {
  if (!status) return '';
  return `<span class="status-pill tone-${esc(status.tone)}" title="${esc(status.detail)}">${esc(status.label)}</span>`;
}

/**
 * Metric tile with a pictogram (brand = diamond, store = storefront, venue = shopping
 * bag, area = map, province = city, exclusive = star, gla = ruler). The pictogram
 * is decorative; the one-word label carries the meaning. Pictograms are a test
 * exception to LDS nav-7 approved by the owner 2026-10-22 (js/navigation.js PICTOGRAM_CONTRACT).
 */
export function metricTile(value, label, kind = '') {
  return `<div class="metric${kind ? ` metric-${kind}` : ''}"><i class="metric-symbol pictogram pic-${esc(kind || 'plain')}" aria-hidden="true"></i><strong class="data-number">${num(value)}</strong><span>${esc(label)}</span></div>`;
}
/** Section heading with a pictogram. */
export const heading = (kind, text, id = '') => `<h3${id ? ` id="${esc(id)}"` : ''}><i class="pictogram pic-${esc(kind)}" aria-hidden="true"></i>${esc(text)}</h3>`;

/**
 * Brand groups as bars, the main group first; beauty and accessible premium stand under their own heading, so the length of
 * a list never reads as “luxury boutiques”. One group alone needs no heading.
 */
export function segmentBars(segmentMix) {
  if (!segmentMix.length) return '';
  const max = Math.max(1, ...segmentMix.map(s => s.brands));
  const extension = segmentMix.filter(s => EXTENSION_SEGMENTS.includes(s.id)), main = segmentMix.filter(s => !extension.includes(s));
  if (!extension.length || !main.length) return segmentList(segmentMix, max);
  return `${segmentList(main, max)}<h4 class="mix-heading">กลุ่มขยาย: ${esc(SEGMENT_GROUPS.extension)}</h4>${segmentList(extension, max)}`;
}
function segmentList(segments, max) {
  return `<ul class="mix-list" aria-label="กลุ่มแบรนด์ (แบรนด์ / สาขา)">${segments.map(s => `
    <li><span class="mix-label"><i class="category-swatch category-${s.index}" aria-hidden="true"></i>${esc(s.name)}</span>
      <span class="mix-track" aria-hidden="true"><span class="mix-fill category-${s.index}" style="width:${Math.max(3, Math.round((s.brands / max) * 100))}%"></span></span>
      <span class="mix-value data-number" aria-label="${num(s.brands)} แบรนด์ ${num(s.pos)} สาขา" title="${num(s.brands)} แบรนด์ · ${num(s.pos)} สาขา">${num(s.brands)}<small>/${num(s.pos)}</small></span></li>`).join('')}</ul>`;
}

/* ---------- Overview ---------- */

/**
 * focusMode: 'auto' (default — the top areas carry the detail, the rest is quiet),
 * 'explicit' (user-chosen areas) or 'none' (every area in detail).
 */
/** Under the finding about districts: the way to the neighbourhoods with most brands, and the table. */
const LEVEL_ACTIONS = count => `${count ? `<button type="button" data-action="explore-top" class="btn">ดู ${num(count)} ย่านที่มีแบรนด์มากที่สุด</button>` : ''}<button type="button" data-action="open-table" class="btn quiet">ดูสาขา</button>`;

export function renderOverview({stands = '', insight, overview, summary, focusMode = 'auto', focused, areaModel, asOf, rounds = [], venues = [], view3d = true, provinces = [], provinceMeasure = MEASURES.brands, shares = null, segmentMix = [], reach = null, finding = null, areaList = '', boundary = ''}) {
  const count = insight.areas.length;
  const share = insight.totalBrands ? Math.round(insight.share) : 0;
  const names = insight.areas.map(a => a.name);
  const nameList = names.length > 1 ? `${names.slice(0, -1).join(' · ')} และ${names.at(-1)}` : names[0] || '';
  const mode = focused === true ? 'explicit' : focusMode;
  let aha;
  if (reach && mode !== 'explicit') aha = brandAha(reach);
  // A chosen province is read by its districts (js/area-panel.js); the neighbourhoods with most brands are one press away.
  else if (finding && summary.pos && mode !== 'explicit') aha = finding(LEVEL_ACTIONS(count));
  else if (!count && !summary.pos) {
    aha = `<section class="aha" aria-label="ข้อค้นพบ"><p class="eyebrow">ข้อค้นพบแรก</p><h2>ไม่พบสาขาตามตัวกรองนี้</h2>
      <div class="aha-actions"><button type="button" data-action="clear-filter" data-id="all" class="btn">ล้างตัวกรอง</button></div></section>`;
  } else if (!count) {
    const top = venues.slice(0, 3);
    aha = `<section class="aha" aria-label="ข้อค้นพบ"><p class="eyebrow">ข้อค้นพบแรก</p><h2>${num(summary.pos)} สาขาอยู่นอก ${num(areaModel?.areas.length || 0)} ย่านที่นิยามไว้</h2>${top.length ? `<p class="aha-copy">สถานที่ที่มีแบรนด์มากที่สุด: ${top.map(c => `<strong>${esc(c.name)}</strong> <span class="data-number">${num(c.brands)}</span>`).join(' · ')}</p>` : ''}
      <div class="aha-actions"><button type="button" data-action="open-table" class="btn">ดูสาขา</button><button type="button" data-action="clear-filter" data-id="all" class="btn quiet">ล้างตัวกรอง</button></div></section>`;
  } else if (mode === 'explicit') {
    aha = `<section class="aha is-focused" aria-label="ข้อค้นพบ"><p class="eyebrow">กำลังสำรวจ ${num(count)} ย่าน</p>
      <h2>${esc(nameList)}</h2>
      <p class="aha-copy"><strong class="data-number">${num(insight.brands)}</strong> แบรนด์ · <strong class="data-number">${num(insight.pos)}</strong> สาขา</p>
      <div class="aha-actions"><button type="button" data-action="clear-focus" class="btn">ดูทุกย่าน</button><button type="button" data-action="open-charts" class="btn quiet">เปรียบเทียบย่าน</button></div></section>`;
  } else {
    const toggle = mode === 'auto'
      ? `<button type="button" data-action="clear-focus" class="btn">ดูทุกย่าน</button>`
      : `<button type="button" data-action="explore-top" class="btn primary">โฟกัส ${num(count)} ย่านนี้</button>`;
    aha = `<section class="aha${mode === 'auto' ? ' is-auto' : ''}" aria-label="ข้อค้นพบ"><p class="eyebrow">ข้อค้นพบแรก</p>
      <h2><span class="aha-number data-number">${num(share)}%</span><span class="aha-headline">ของแบรนด์อยู่ใน ${num(count)} ย่านนี้</span></h2>
      <p class="aha-copy">${names.map(n => `<button type="button" class="link-button" data-action="select-area" data-id="${esc(insight.areas[names.indexOf(n)].id)}">${esc(n)}</button>`).join(' · ')}<br><strong class="data-number">${num(insight.brands)}</strong> จาก ${num(insight.totalBrands)} แบรนด์ · <strong class="data-number">${num(insight.pos)}</strong> จาก ${num(insight.totalPos)} สาขา</p>
      ${shares?.main.totalPos && shares.extension.totalPos ? `<p class="aha-split">${esc(SEGMENT_GROUPS.main)} <span class="data-number">${num(shares.main.brands)}</span> จาก ${num(shares.main.totalBrands)} แบรนด์<br>${esc(SEGMENT_GROUPS.extension)} <span class="data-number">${num(shares.extension.brands)}</span> จาก ${num(shares.extension.totalBrands)} แบรนด์ · <button type="button" class="link-button" data-action="filter-segment" data-id="main">ไม่รวมบิวตี้และพรีเมียม</button></p>` : ''}
      ${overview.mostExclusive ? `<p class="aha-secondary">แบรนด์เฉพาะย่านมากที่สุด: <button type="button" class="link-button" data-action="select-area" data-id="${esc(overview.mostExclusive.id)}">${esc(overview.mostExclusive.name)}</button> <span class="data-number">${num(overview.mostExclusive.exclusiveBrands)}</span>/${num(overview.mostExclusive.brands)}</p>` : ''}
      <div class="aha-actions">${toggle}<button type="button" data-action="open-charts" class="btn quiet">เปรียบเทียบย่าน</button></div></section>`;
  }
  // What the ranks count: brands, or the branches of the one brand the filters leave (model.js MEASURES).
  const measure = reach ? MEASURES.branches : MEASURES.brands;
  const ranking = overview.ranking.slice(0, 10);
  const max = Math.max(1, ...ranking.map(a => a[measure.field]));
  const rankList = ranking.length ? `<section class="panel-section" aria-labelledby="rank-title">
    <div class="section-heading">${heading('area', `ย่านเรียงตาม${measure.unit}`, 'rank-title')}<span class="hint">${num(overview.areaCount)} ย่าน</span></div>
    <ol class="rank-list">${ranking.map((a, i) => {
      const cls = areaModel?.areas.find(x => x.id === a.id);
      return `<li><button type="button" class="rank-row" data-action="select-area" data-id="${esc(a.id)}" aria-label="อันดับ ${i + 1} ${esc(a.name)} ${num(a.brands)} แบรนด์ ${num(a.pos)} สาขา">
        <span class="rank-index data-number" aria-hidden="true">${i + 1}</span>
        <span class="rank-name">${esc(a.name)}${reach ? '' : `<small>${num(a.pos)} สาขา${a.exclusiveBrands ? ` · เฉพาะย่าน ${num(a.exclusiveBrands)}` : ''}</small>`}</span>
        <span class="rank-track" aria-hidden="true"><span class="rank-fill" style="width:${Math.max(3, Math.round((a[measure.field] / max) * 100))}%;background:${cls?.fill || 'var(--scale-count-3)'}"></span></span>
        <span class="rank-value data-number" aria-hidden="true">${num(a[measure.field])}</span></button></li>`;
    }).join('')}</ol>
    ${restOfRows(overview)}
  </section>` : (venues.length ? `<section class="panel-section" aria-labelledby="venue-rank-title">
    <div class="section-heading">${heading('venue', 'สถานที่เรียงตามแบรนด์', 'venue-rank-title')}<span class="hint">${num(venues.length)} แห่ง</span></div>
    <ul class="venue-list">${venues.slice(0, 10).map(c => `<li><button type="button" class="venue-row${getVenueLogo({mallId: c.mallId, venue: c.venue}) ? ' has-logo' : ''}" data-action="select-venue" data-id="${esc(c.mallId)}" data-value="${esc(c.venue)}" aria-label="${esc(c.name)} ${num(c.brands)} แบรนด์ ${num(c.pos)} สาขา">${venueLogoMarkup({mallId: c.mallId, venue: c.venue}, {size: 'sm'})}<span class="venue-name">${esc(c.name)}<small>${esc(c.type || provinceTh(c.province) || 'ทำเล')}</small></span><span class="venue-count data-number">${num(c.brands)}<small>แบรนด์</small></span></button></li>`).join('')}</ul>
  </section>` : '');
  // Country level: the provinces that hold brands, each a drill-down (the map shows them as frames).
  // The first PROVINCES_SHOWN stand open and the rest wait behind one press: the neighborhoods stay within reach.
  const provinceRow = p => `<li><button type="button" class="province-row" data-action="select-province" data-id="${esc(p.code)}" aria-label="${esc(p.name)} ${num(p.brands)} แบรนด์ ${num(p.pos)} สาขา กดเพื่อดูจังหวัด"><i class="province-swatch" style="background:${esc(p.fill)}" aria-hidden="true"></i><span class="province-name">${esc(p.name)}</span><span class="province-count data-number">${num(p[provinceMeasure.field])}<small>${provinceMeasure.unit}${provinceMeasure === MEASURES.brands ? ` · ${num(p.pos)} สาขา` : ''}</small></span></button></li>`;
  const first = provinces.slice(0, PROVINCES_SHOWN), rest = provinces.slice(PROVINCES_SHOWN);
  const provinceList = provinces.length > 1 ? `<section class="panel-section" aria-labelledby="province-title">
    <div class="section-heading">${heading('province', `จังหวัดที่มี${provinceMeasure.unit}`, 'province-title')}<span class="hint">${num(provinces.length)} จังหวัด</span></div>
    <ul class="province-list">${first.map(provinceRow).join('')}</ul>${rest.length ? `
    <details class="province-more"><summary>อีก ${num(rest.length)} จังหวัด</summary><ul class="province-list">${rest.map(provinceRow).join('')}</ul></details>` : ''}
  </section>` : '';
  const groups = segmentMix.length > 1 ? `<section class="panel-section" aria-labelledby="group-title"><div class="section-heading">${heading('segment', 'กลุ่มแบรนด์', 'group-title')}<span class="hint">แบรนด์ / สาขา</span></div>${segmentBars(segmentMix)}</section>` : '';
  if (stands) aha = stands;      // one brand or one company: where its places are (js/shell/subject.js)
  const narrowed = mode !== 'none' && count > 0 && summary.pos !== insight.totalPos;
  const metrics = `<section class="metrics" aria-label="${narrowed ? 'ตัวเลขของย่านที่โฟกัส' : 'ตัวเลขรวมของข้อมูลที่เลือก'}">
    ${reach ? metricTile(reach.provinces.length, 'จังหวัด', 'province') : metricTile(summary.brands, `แบรนด์${narrowed ? ' ในโฟกัส' : ''}`, 'brand')}
    ${metricTile(summary.pos, `สาขา${narrowed ? ' ในโฟกัส' : ''}`, 'store')}
    ${metricTile(summary.centers.length, 'ศูนย์การค้า', 'venue')}
    ${metricTile(overview.areaCount, 'ย่าน', 'area')}
  </section>`;
  return `${aha}${metrics}${areaList}${groups}${provinceList}${rankList}<p class="hint panel-foot">Luxury Brands Thailand · ตรวจ ${esc(rounds.length > 1 ? rounds.map(r => thaiDate(r.checkedOn)).join(' และ ') : thaiDate(asOf))}${boundary ? ` · ${esc(boundary)}` : ''}</p>`;
}

/** The rows no ย่าน holds: those whose point is outside every one, and those without a point, which may be inside one. */
function restOfRows({outsidePos = 0, unplacedPos = 0}) {
  const outside = Math.max(0, outsidePos - unplacedPos);
  const parts = [outside ? `อีก ${num(outside)} สาขาอยู่นอกย่านที่นิยามไว้` : '', unplacedPos ? `${outside ? '' : 'อีก '}${num(unplacedPos)} สาขายังไม่มีพิกัด` : ''].filter(Boolean);
  return parts.length ? `<p class="hint">${parts.join(' · ')}</p>` : '';
}

/** Provinces listed before the fold. */
export const PROVINCES_SHOWN = 8;

/** The first reading when the filters leave one brand: how many branches, and where. A share of brands would always be 100 %. */
function brandAha(reach) {
  const link = (action, x) => `<button type="button" class="link-button" data-action="${action}" data-id="${esc(x.id)}">${esc(x.name)}</button> <span class="data-number">${num(x.pos)}</span>`;
  const only = reach.provinces.length === 1 ? reach.provinces[0] : null;
  const places = only
    ? (reach.areas.length > 1 ? reach.areas.slice(0, 3).map(a => link('select-area', a)) : reach.venues.slice(0, 3).map(v => `<button type="button" class="link-button" data-action="select-venue" data-id="${esc(v.mallId)}" data-value="${esc(v.venue)}">${esc(v.name)}</button>`))
    : reach.provinces.slice(0, 3).map(p => link('select-province', p));
  return `<section class="aha is-brand" aria-label="ข้อค้นพบ">${brandLogoMarkup(reach.brand, {className: 'detail-logo'})}<p class="eyebrow">${esc(SEGMENTS[reach.segment] || '')}${EXTENSION_SEGMENTS.includes(reach.segment) ? ' · กลุ่มขยาย' : ''}</p>
      <h2><span class="aha-number data-number">${num(reach.pos)}</span><span class="aha-headline">สาขาของ ${esc(reach.brand)} ใน${only ? esc(only.name) : ` ${num(reach.provinces.length)} จังหวัด`}</span></h2>
      <p class="aha-copy">${places.join(' · ')}</p>${reach.unplaced ? `
      <p class="aha-secondary">${num(reach.unplaced)} สาขายังไม่มีพิกัด ดูได้ในรายการ</p>` : ''}
      <div class="aha-actions"><button type="button" data-action="open-table" class="btn">ดูสาขา</button><button type="button" data-action="clear-filter" data-id="all" class="btn quiet">ล้างตัวกรอง</button></div></section>`;
}

/* ---------- Neighborhood profile ---------- */

export function renderNeighborhood(profile) {
  if (!profile) return '';
  const p = profile;
  const statusText = p.status === 'desk-reviewed' ? 'ตรวจบนโต๊ะแล้ว' : p.status === 'candidate' ? 'ขอบเขตรอทบทวน' : p.status;
  const venues = p.venues.length ? `<section class="panel-section"><div class="section-heading">${heading('venue', 'สถานที่ในย่าน')}<span class="hint">${num(p.venues.length)} แห่ง</span></div>
    <ul class="venue-list">${p.venues.slice(0, 12).map(v => `<li><button type="button" class="venue-row${getVenueLogo({mallId: v.mallId, venue: v.name}) ? ' has-logo' : ''}" data-action="select-venue" data-id="${esc(v.mallId)}" data-value="${esc(v.name)}" aria-label="${esc(v.name)} ${num(v.brands)} แบรนด์ ${num(v.pos)} สาขา">
      ${venueLogoMarkup({mallId: v.mallId, venue: v.name}, {size: 'sm'})}<span class="venue-name">${esc(v.name)}<small>${esc(v.type || (v.mallId ? 'ศูนย์การค้า' : 'ทำเล / อาคาร'))}</small></span>
      <span class="venue-count data-number">${num(v.brands)}<small>แบรนด์</small></span></button></li>`).join('')}</ul>
    ${p.venues.length > 12 ? `<p class="hint">+ อีก ${num(p.venues.length - 12)} แห่งในตาราง</p>` : ''}</section>` : '';
  const chips = (list, kind) => list.map(b => {
    const brand = typeof b === 'string' ? b : b.brand;
    const logo = getBrandLogo(brand);
    const title = typeof b === 'string' ? `${brand} — เฉพาะย่านนี้` : `${brand} — พบที่ ${b.elsewhere.join(', ')} ด้วย`;
    return `<li><button type="button" class="brand-chip chip-${kind}" data-action="search-brand" data-value="${esc(brand)}" title="${esc(title)}">${logo ? brandLogoMarkup(brand, {className: 'chip-logo'}) : ''}<span>${esc(brand)}</span></button></li>`;
  }).join('');
  const brands = `<section class="panel-section"><div class="section-heading">${heading('exclusive', 'แบรนด์เฉพาะย่านนี้')}<span class="hint">${num(p.exclusive.length)} จาก ${num(p.brands)}</span></div>
    ${p.exclusive.length ? `<ul class="chip-list">${chips(p.exclusive, 'exclusive')}</ul>` : '<p class="hint">ไม่มี — ทุกแบรนด์พบในย่านอื่นด้วย</p>'}
    <div class="section-heading"><h3>พบในย่านอื่นด้วย</h3><span class="hint">${num(p.shared.length)}</span></div>
    ${p.shared.length ? `<ul class="chip-list">${chips(p.shared, 'shared')}</ul>` : '<p class="hint">ไม่มี</p>'}</section>`;
  return `<section class="detail-head">
      <button type="button" class="btn quiet back" data-action="back">กลับ</button>
      <p class="eyebrow">ย่านของชุดข้อมูลนี้${p.rank ? ` · อันดับ ${num(p.rank)} จาก ${num(p.areaCount)}` : ''}</p>
      <h2>${esc(p.name)}</h2>${p.nameEn ? `<p class="subtle">${esc(p.nameEn)}</p>` : ''}
      <div class="metrics compact">${metricTile(p.brands, 'แบรนด์', 'brand')}${metricTile(p.pos, 'สาขา', 'store')}${metricTile(p.venues.length, 'สถานที่', 'venue')}${metricTile(p.exclusive.length, 'เฉพาะย่าน', 'exclusive')}</div>
      ${p.closed ? `<p class="hint">รวมปิดถาวร ${num(p.closed)} สาขา</p>` : ''}
      <div class="detail-actions"><button type="button" class="btn" data-action="open-table">ดูสาขา</button><button type="button" class="btn quiet" data-action="open-charts">เปรียบเทียบย่าน</button></div>
    </section>
    <section class="panel-section"><div class="section-heading">${heading('segment', 'กลุ่มแบรนด์')}<span class="hint">แบรนด์ / สาขา</span></div>${segmentBars(p.segmentMix)}</section>
    ${venues}${brands}
    <section class="panel-section boundary"><div class="section-heading"><h3>ขอบเขตย่าน</h3><span class="hint">${esc(statusText)}</span></div>
      <p class="subtle">${esc(p.definition)}</p>
      <p class="hint">ขอบเขตที่ชุดข้อมูลนี้กำหนดเอง ไม่ใช่เขตปกครอง และยังไม่ใช่ Locale ของ CityMETER</p>
      <p class="links">${[methodLink('วิธีกำหนดขอบเขต'), ...p.sourceURLs.slice(0, 4).map((u, i) => link(u, `อ้างอิง ${i + 1}`))].join(' ')}</p>
    </section>`;
}

/* ---------- Venue ---------- */

export function renderVenue(v) {
  if (!v) return '';
  const rows = v.rows.map(r => `<li><button type="button" class="brand-row" data-action="select-store" data-id="${esc(r.id)}">${brandLogoMarkup(r.brand)}<span><strong>${esc(r.brand)}</strong><br><span class="small muted">${esc(r.name || r.venue)}</span></span></button></li>`).join('');
  const logo = getVenueLogo({mallId: v.mallId, venue: v.name});
  return `<section class="detail-head venue${logo ? ' has-venue-logo' : ''}">
      <button type="button" class="btn quiet back" data-action="back">กลับ</button>
      ${logo ? venueLogoMarkup({mallId: v.mallId, venue: v.name}, {size: 'lg', className: 'detail-venue-logo', decorative: false}) : ''}
      <p class="eyebrow">${esc(v.type || 'สถานที่')}${v.area ? ` · <button type="button" class="link-button" data-action="select-area" data-id="${esc(v.area.id)}">${esc(v.area.name)}</button>` : ''}${logo?.roleLabel ? ` · <span class="venue-logo-role">${esc(logo.roleLabel)}</span>` : ''}</p>
      <h2>${esc(v.name)}</h2>${v.nameTh ? `<p class="subtle">${esc(v.nameTh)} · ${esc(provinceTh(v.province))}</p>` : `<p class="subtle">${esc(provinceTh(v.province))}</p>`}
      <div class="metrics compact">${metricTile(v.brands, 'แบรนด์', 'brand')}${metricTile(v.pos, 'สาขา', 'store')}${v.gla ? metricTile(v.gla, 'GLA ตร.ม.', 'gla') : ''}</div>
      ${v.source ? `<p class="links">${venueSource(v.source)}</p>` : ''}
    </section>
    <section class="panel-section"><div class="section-heading">${heading('segment', 'กลุ่มแบรนด์')}<span class="hint">แบรนด์ / สาขา</span></div>${segmentBars(v.segmentMix)}</section>
    <section class="panel-section"><div class="section-heading">${heading('store', 'สาขา')}<span class="hint">${num(v.rows.length)}</span></div><ul class="outlet-list">${rows}</ul></section>`;
}

/* ---------- Store ---------- */

/** `building`: the line that says which building on the map is the shop's (js/app.js buildingLine); null: none, as in a mall. */
export function renderStore(d, {building = null} = {}) {
  if (!d) return '';
  const r = d.row;
  const logo = getBrandLogo(r.brand);
  const others = d.presence.stores.filter(s => s.id !== r.id);
  // A site whose links are withheld is named once, however many of the links point to it.
  const sites = new Set();
  const sources = [['source', 'หลักฐาน'], ['statusSource', 'สถานะ']].map(([field, label]) => {
    const site = r[field] ? '' : r[`${field}Site`];
    if (site && sites.has(site)) return '';
    if (site) sites.add(site);
    return sourceLink(r, field, label);
  }).concat(pointSource(r)).filter(Boolean);
  const coords = hasPoint(r) ? `${r.latitude.toFixed(6)}, ${r.longitude.toFixed(6)}` : '';
  return `<section class="detail-head store">
      <button type="button" class="btn quiet back" data-action="back">กลับ</button>
      ${logo ? brandLogoMarkup(r.brand, {className: 'detail-logo', decorative: false}) : ''}
      <p class="eyebrow">${esc(d.segment)}${isExtension(r) ? ' · กลุ่มขยาย' : ''}</p>
      <h2>${esc(r.brand)}</h2>
      <p class="subtle">${esc(r.name || r.venue)}</p>
      <p class="store-status">${statusPill(d.status)}</p>
      <dl class="facts">
        <dt>สถานที่</dt><dd class="fact-venue">${venueLogoMarkup({mallId: r.mallId, venue: r.venue}, {size: 'md'})}<span>${d.center ? `<button type="button" class="link-button" data-action="select-venue" data-id="${esc(r.mallId)}" data-value="${esc(r.venue)}">${esc(r.venue)}</button>` : esc(r.venue)} · ${esc(provinceTh(r.province))}${d.venueUnresolved ? '<br><span class="hint">ยังไม่จับคู่กับทะเบียนศูนย์การค้า</span>' : ''}</span></dd>
        ${building == null ? '' : `<dt>${LANG === 'en' ? 'Building' : 'อาคาร'}</dt><dd id="store-building" aria-live="polite">${esc(building)}</dd>`}
        <dt>ย่าน</dt><dd>${d.area ? `<button type="button" class="link-button" data-action="select-area" data-id="${esc(d.area.id)}">${esc(d.area.name)}</button>` : (hasPoint(r) ? 'นอกย่านที่นิยามไว้' : 'ยังระบุไม่ได้ เพราะยังไม่มีพิกัด')}</dd>
        <dt>รูปแบบ</dt><dd>${esc(d.channel)}</dd>
        <dt>พิกัด</dt><dd>${coords ? `<span class="data-number">${esc(coords)}</span>` : 'ยังไม่มีพิกัด'}<br><span class="hint" title="${esc(d.geometry.note)}">${coords ? esc(d.geometry.label) : 'นับในรายการและจังหวัด แต่ไม่ปักหมุด'}${d.coLocated ? ` · ร่วมพิกัดกับอีก ${num(d.coLocated)} สาขา` : ''}</span></dd>
        <dt>ตรวจเมื่อ</dt><dd>${esc(thaiDate(r.checkedOn)) || '—'}</dd>${d.history?.length ? `
        <dt>รายการเดิม</dt><dd>${d.history.map(h => `<span class="history-row">${esc(h.row.name || h.row.brand)} ${statusPill(h.status)}<br><span class="hint">ตรวจ ${esc(thaiDate(h.row.checkedOn)) || '—'} · นับรวมในสาขานี้แล้ว</span> ${sourceLink(h.row, 'source', 'หลักฐานเดิม')}</span>`).join('')}</dd>` : ''}${d.matched ? `
        <dt>จับคู่แล้ว</dt><dd><button type="button" class="link-button" data-action="select-store" data-id="${esc(d.matched.id)}">${esc(d.matched.name || d.matched.brand)}</button><br><span class="hint">รายการที่ค้นใหม่ของแบรนด์นี้ในสถานที่เดียวกัน</span></dd>` : ''}
      </dl>
      <p class="links">${sources.join(' ')} ${logo?.sourceURL ? link(logo.sourceURL, 'โลโก้') : ''}</p>
    </section>
    <section class="panel-section"><div class="section-heading">${heading('store', `สาขาอื่นของ ${r.brand}`)}<span class="hint">${num(Math.max(0, d.presence.pos - 1))} สาขา · ${num(d.presence.venues)} สถานที่</span></div>
      ${d.presence.areas.length ? `<p class="subtle">${d.presence.areas.map(a => esc(a)).join(' · ')}</p>` : ''}
      ${others.length ? `<ul class="outlet-list">${others.slice(0, 10).map(s => `<li><button type="button" class="brand-row" data-action="select-store" data-id="${esc(s.id)}"><span><strong>${esc(s.venue)}</strong><br><span class="small muted">${esc(s.name || '')} · ${esc(provinceTh(s.province))}</span></span></button></li>`).join('')}</ul>` : '<p class="hint">ไม่มี</p>'}
      <div class="detail-actions"><button type="button" class="btn quiet" data-action="search-brand" data-value="${esc(r.brand)}">ดูเฉพาะแบรนด์นี้</button></div>
    </section>`;
}

/* ---------- Active filter chips ---------- */

export function renderFilterChips(values, labels) {
  const chips = [];
  const push = (key, text) => chips.push(`<li><button type="button" class="filter-chip" data-action="clear-filter" data-id="${esc(key)}" aria-label="ล้างตัวกรอง ${esc(text)}"><span>${esc(text)}</span><i aria-hidden="true">×</i></button></li>`);
  if (values.search) push('search', `ค้นหา “${values.search}”`);
  if (values.cohort && values.cohort !== 'refresh') push('cohort', labels.cohort[values.cohort] || values.cohort);
  if (values.brand) push('brand', labels.brand?.[values.brand] || values.brand);
  if (values.owner) push('owner', values.owner);
  if (labels.parent) chips.push(`<li><button type="button" class="filter-chip" data-action="open-group" data-value="${esc(labels.parent)}"><span>ทั้งกลุ่ม ${esc(labels.parent)}</span></button></li>`);
  if (values.segment) push('segment', SEGMENTS[values.segment] || SEGMENT_GROUPS[values.segment] || values.segment);
  if (values.province) push('province', provinceTh(values.province));
  if (values.channel) push('channel', labels.channel[values.channel] || values.channel);
  if (values.venue) push('venue', values.venue);
  if (values.neighborhood) push('neighborhood', labels.neighborhood[values.neighborhood] || values.neighborhood);
  return chips.length ? `<ul class="filter-chips" aria-label="ตัวกรองที่ใช้อยู่">${chips.join('')}<li><button type="button" class="filter-chip clear-all" data-action="clear-filter" data-id="all">ล้างทั้งหมด</button></li></ul>` : '';
}

export {SEGMENT_SHORT, segIndex};
