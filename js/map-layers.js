/**
 * Neighborhood layers on the MapLibre map.
 *
 * Overview zooms (< 14.5) show the ten defined neighborhoods as a choropleth
 * of distinct brands per area — of the brand's branches when the filters leave
 * one brand (model.js MEASURES) — using the LDS `count` family, all 41 samples
 * by rank (scales.js). The
 * fill is inserted beneath the basemap's first line layer so roads and labels
 * stay readable above an exact, opaque data colour. From zoom 14.5 the fill
 * switches off (hard switch, no blended opacity) and only the outline, the
 * selected outline and the HTML labels remain, letting pins, logos and host
 * buildings carry the reading.
 *
 * Value states follow EVID-05: measured (nonzero), measured_zero (defined area
 * with 0 selected brands → lowest fill + zero outline), and out_of_scope for
 * everything outside the defined set (bare basemap, nothing drawn).
 */
import {summarizeNeighborhoods} from './neighborhoods.js';
import {buildCountClasses, classify} from './scales.js';
import {MEASURES, measureOf} from './model.js';

export const FILL_MAX_ZOOM = 14.5;
const SOURCE = 'neighborhoods';
const LAYERS = {fill: 'neighborhood-fill', zero: 'neighborhood-zero-outline', outline: 'neighborhood-outline', selected: 'neighborhood-selected'};
const areaId = f => f.id || f.properties?.id;

function cssVar(name, fallback) {
  const value = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement).getPropertyValue(name).trim() : '';
  return value || fallback;
}

/** First basemap line layer id, so data fills stay under roads and labels. */
export function firstLineLayerId(map) {
  const layers = map.getStyle()?.layers || [];
  return (layers.find(l => l.type === 'line') || layers.find(l => l.type === 'symbol'))?.id;
}

export function featureBounds(feature, LngLatBounds) {
  const b = new LngLatBounds();
  const walk = v => { if (typeof v[0] === 'number') b.extend(v); else v.forEach(walk); };
  walk(feature.geometry.coordinates);
  return b;
}

/**
 * Build the per-area model used by the layer, the legend and the labels.
 * Returns {areas, classes, measure} where every defined area carries its value (what `measure` counts) and its EVID-05
 * state.
 */
export function buildAreaModel(rows, geojson, {measure = measureOf(rows)} = {}) {
  const summaries = summarizeNeighborhoods(rows, geojson, {includeEmpty: true});
  const classes = buildCountClasses(summaries.map(s => s[measure.field]), {unit: measure.unit});
  const areas = summaries.map(s => {
    const value = s[measure.field], c = classify(value, classes);
    return {id: s.id, name: s.name, nameEn: s.nameEn, brands: s.brands, pos: s.pos, value, state: c.state, fill: c.fill, ink: c.ink, outline: c.outline || null, feature: s.feature, latitude: s.latitude, longitude: s.longitude};
  });
  return {areas, classes, measure, zeroCount: areas.filter(a => a.state === 'measured_zero').length};
}

export function installNeighborhoodLayers(map, geojson, {onSelect} = {}) {
  const beforeId = firstLineLayerId(map);
  map.addSource(SOURCE, {type: 'geojson', data: {type: 'FeatureCollection', features: []}, promoteId: 'id'});
  const outlineColor = () => ['case', ['==', ['get', 'quiet'], 1], cssVar('--border-default', '#C9D0CB'), cssVar('--border-emphasis', '#7D877F')];
  map.addLayer({
    id: LAYERS.fill, type: 'fill', source: SOURCE, maxzoom: FILL_MAX_ZOOM,
    filter: ['==', ['get', 'filled'], 1],
    paint: {'fill-color': ['get', 'fill'], 'fill-opacity': 1, 'fill-antialias': true},
  }, beforeId);
  map.addLayer({
    id: LAYERS.zero, type: 'line', source: SOURCE, maxzoom: FILL_MAX_ZOOM,
    filter: ['all', ['==', ['get', 'state'], 'measured_zero'], ['==', ['get', 'filled'], 1]],
    paint: {'line-color': cssVar('--data-zero-outline', '#7D877F'), 'line-width': 2},
  }, beforeId);
  map.addLayer({
    id: LAYERS.outline, type: 'line', source: SOURCE,
    paint: {'line-color': outlineColor(), 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, ['case', ['==', ['get', 'quiet'], 1], 1, 1.6], 17, ['case', ['==', ['get', 'quiet'], 1], 1, 2.2]], 'line-dasharray': [3, 2]},
  });
  map.addLayer({
    id: LAYERS.selected, type: 'line', source: SOURCE,
    filter: ['==', ['get', 'selected'], 1],
    paint: {'line-color': cssVar('--map-selected-stroke', '#176B82'), 'line-width': 3},
  });
  if (onSelect) {
    map.on('click', LAYERS.fill, e => { const f = e.features?.[0]; if (f) onSelect(f.properties.id); });
    map.on('mouseenter', LAYERS.fill, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', LAYERS.fill, () => { map.getCanvas().style.cursor = ''; });
  }
  let current = {areas: [], classes: null, zeroCount: 0};

  /**
   * Focus + context: with no selection every defined area is filled (the
   * overview Aha). With a selected area or an area focus, only those areas keep
   * their data fill; the rest stay as quiet outlines so attention goes to the
   * focused part without recolouring any data value.
   */
  function update({rows = [], selectedId = '', visible = true, focusIds = []} = {}) {
    current = buildAreaModel(rows, geojson);
    const focus = new Set(selectedId ? [selectedId] : focusIds);
    const focusMode = focus.size > 0;
    for (const a of current.areas) { a.focused = !focusMode || focus.has(a.id); a.quiet = focusMode && !focus.has(a.id); }
    const features = current.areas.map(a => ({
      type: 'Feature', id: a.id, geometry: a.feature.geometry,
      properties: {id: a.id, name: a.name, value: a.value, brands: a.brands, pos: a.pos, state: a.state, fill: a.fill, filled: a.focused ? 1 : 0, quiet: a.quiet ? 1 : 0, selected: a.id === selectedId || (focusIds.includes(a.id) && !selectedId) ? 1 : 0},
    }));
    map.getSource(SOURCE)?.setData({type: 'FeatureCollection', features});
    for (const id of Object.values(LAYERS)) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    return current;
  }

  function retheme() {
    if (map.getLayer(LAYERS.outline)) map.setPaintProperty(LAYERS.outline, 'line-color', outlineColor());
    if (map.getLayer(LAYERS.selected)) map.setPaintProperty(LAYERS.selected, 'line-color', cssVar('--map-selected-stroke', '#176B82'));
    if (map.getLayer(LAYERS.zero)) map.setPaintProperty(LAYERS.zero, 'line-color', cssVar('--data-zero-outline', '#7D877F'));
  }

  function dispose() {
    for (const id of Object.values(LAYERS)) if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(SOURCE)) map.removeSource(SOURCE);
  }

  return {update, retheme, dispose, model: () => current, layerIds: LAYERS};
}

/**
 * HTML labels for the defined neighborhoods: name + the number the map counts (brands, or one brand's branches).
 * Collision-managed against each other and the map chrome; hidden below z11.5. The chrome includes the bottom
 * controls, the map's credit among them, as the pins keep clear of them (release 0.7.3).
 * installAreaLabels is the general form (province frames reuse it with their
 * own class, zoom window and wording).
 */
export function installNeighborhoodLabels(map, container, options = {}) {
  return installAreaLabels(map, container, {className: 'neighborhood-label', hostId: 'neighborhood-labels', hostLabel: 'ย่านบนแผนที่', minZoom: 11.5, maxZoom: Infinity, verb: 'กดเพื่อสำรวจย่าน', ...options});
}

/**
 * The areas that get a label: those that hold an outlet in the rows on view (every filter and the search applied), and the
 * selected area. An area at zero keeps its zero colour on the map and gets no label: a map of “0” badges says nothing.
 * In the order they get the room: the selected area, the areas in focus, then by what the map counts. Where 39 province
 * labels cannot all stand, the ones that give way are the smallest.
 */
export const labelledAreas = (areas, selectedId = '') => {
  const chosen = a => (a.id === selectedId ? 2 : a.quiet ? 0 : 1), value = a => a.value ?? a.brands;
  return areas.filter(a => a.pos > 0 || a.id === selectedId).sort((a, b) => chosen(b) - chosen(a) || value(b) - value(a) || b.pos - a.pos);
};

/** Where a label may stand when its own place is taken: a little above, below or beside it. */
const AROUND = () => [[0, 0], [0, -30], [0, 30], [-40, 0], [40, 0], [0, -60], [0, 60]];
/**
 * Over the country a label keeps touch with its province: on it, or with one end at it. Further away it would name its
 * neighbour (Samut Prakan stood north of Bangkok).
 */
export const BESIDE = width => { const side = width / 2 + 10; return [[0, 0], [side, 0], [-side, 0], [0, 34], [0, -34], [side, 34], [-side, 34], [-side, -34], [side, -34]]; };

/**
 * `offsets(width)`: the places tried in turn. `few`: {zoom, count}: below that zoom only the first `count` areas are named
 * (labelledAreas gives the order), so that the names of 39 provinces do not hide the map they name; the rest come with
 * the zoom, and all of them stand in the panel's list.
 */
export function installAreaLabels(map, container, {onSelect, reservedBottom = () => 0, className = 'area-label', hostId = 'area-labels', hostLabel = 'พื้นที่บนแผนที่', minZoom = 0, maxZoom = Infinity, verb = 'กดเพื่อสำรวจ', detailZoomClass = true, offsets = AROUND, few = null} = {}) {
  const host = document.createElement('div');
  host.id = hostId;
  host.className = 'area-labels';
  host.setAttribute('aria-label', hostLabel);
  container.append(host);
  let labels = [], frame = 0, boxes = [];
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function layout() {
    const width = container.clientWidth, height = container.clientHeight - reservedBottom();
    const panel = container.closest('.map-panel'), rect = container.getBoundingClientRect();
    const chrome = [...panel.querySelectorAll('.map-toolbar, .map-legend, .map-status, .map-aha, .maplibregl-ctrl-top-right, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-bottom-left')]
      .filter(e => e.offsetWidth && e.offsetHeight)
      .map(e => { const b = e.getBoundingClientRect(); return {left: b.left - rect.left - 4, right: b.right - rect.left + 4, top: b.top - rect.top - 4, bottom: b.bottom - rect.top + 4}; });
    const placed = [];
    const zoom = map.getZoom();
    if (detailZoomClass) panel.classList.toggle('is-detail-zoom', zoom >= FILL_MAX_ZOOM);
    const inWindow = zoom >= minZoom && zoom < maxZoom, named = few && zoom < few.zoom ? few.count : Infinity;
    for (const [order, e] of labels.entries()) {
      const p = map.project(e.center);
      const baseY = p.y;
      e.button.hidden = !(e.visible && inWindow && order < named && p.x > 0 && p.x < width && baseY > 48 && baseY < height);
      if (e.button.hidden) continue;
      const w = e.button.offsetWidth, h = e.button.offsetHeight;
      let position = null;
      for (const [dx, dy] of offsets(w)) {
        const x = p.x + dx, y = baseY + dy;
        const box = {left: x - w / 2 - 4, right: x + w / 2 + 4, top: y - h / 2 - 3, bottom: y + h / 2 + 3};
        if (box.left < 4 || box.right > width - 4 || box.top < 48 || box.bottom > height || placed.some(b => overlaps(box, b)) || chrome.some(b => overlaps(box, b))) continue;
        position = {x, y, box};
        break;
      }
      e.button.hidden = !position;
      if (position) { e.button.style.left = `${position.x}px`; e.button.style.top = `${position.y}px`; placed.push(position.box); }
    }
    boxes = placed;
  }
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(layout); };

  function update(areas, {selectedId = '', visible = true, measure = MEASURES.brands, LngLatBounds} = {}) {
    host.replaceChildren();
    labels = [];
    for (const a of labelledAreas(areas, selectedId)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `${className} is-${a.state}${a.id === selectedId ? ' is-selected' : ''}${a.quiet ? ' is-quiet' : ''}`;
      button.innerHTML = `<span class="label-name"></span><span class="label-count data-number" aria-hidden="true"></span>`;
      button.querySelector('.label-name').textContent = a.name;
      const value = a[measure.field], other = a[measure.other];
      button.querySelector('.label-count').textContent = String(value);
      button.setAttribute('aria-label', `${a.name}: ${value} ${measure.unit}, ${other} ${measure.otherUnit} ${verb}`);
      button.title = `${a.name} · ${value} ${measure.unit} · ${other} ${measure.otherUnit}`;
      button.setAttribute('aria-pressed', String(a.id === selectedId));
      if (a.state === 'measured_zero') { button.classList.add('is-zero'); }
      button.onclick = () => onSelect?.(a.id);
      const center = a.feature ? featureBounds(a.feature, LngLatBounds).getCenter().toArray() : [a.longitude, a.latitude];
      host.append(button);
      labels.push({button, center, visible});
    }
    schedule();
  }
  map.on('move', schedule);
  map.on('resize', schedule);
  /** `boxes()`: the names shown in the last frame, in map-container pixels. */
  return {update, layout: schedule, boxes: () => boxes, dispose() { cancelAnimationFrame(frame); map.off('move', schedule); map.off('resize', schedule); host.remove(); }};
}
