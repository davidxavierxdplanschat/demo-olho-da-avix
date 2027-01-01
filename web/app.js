import { api } from './config.js';
import { words } from './words.js';
const el = (id) => document.getElementById(id);
const dialog = el('welcome');
const defaultCity = {
  id: 23,
  name: 'São Paulo',
  lon: -46.634,
  lat: -23.55,
  country: 'BR',
};
const save = (k, v) => {
  try {
    localStorage.setItem('xd.demo.' + k, v);
  } catch {}
};
const get = (k) => {
  try {
    return localStorage.getItem('xd.demo.' + k);
  } catch {}
};
const paths = {
  flights:
    'M12 2q2 0 2 3v4l8 5v2l-8-2v5l3 2v1l-5-1-5 1v-1l3-2v-5l-8 2v-2l8-5V5q0-3 2-3Z',
  weather:
    'M7 19a5 5 0 0 1-1-10 6 6 0 0 1 12 2 4 4 0 0 1 0 8Z M16 3v1m5 2-1 1M9 22v-1m5 1v-1',
  traffic: 'M3 17v-6l3-6h12l3 6v6H3Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3',
  news: 'M3 4h15v15a2 2 0 0 0 4 0V9h-4M3 4v15a2 2 0 0 0 2 2h15M6 8h9M6 12h4v5H6Zm7 0h2m-2 4h2',
};
function add(parent, tag, text, click) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (click) {
    node.type = 'button';
    node.onclick = click;
  }
  parent.append(node);
  return node;
}
function link(title, url) {
  const a = add(el('info'), 'a', title);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
}
async function read(route) {
  const response = await fetch(api + '/api/' + route, {
    signal: AbortSignal.timeout(16000),
  });
  if (!response.ok) throw Error();
  return response.json();
}
const language = el('language'),
  theme = el('theme');
language.value = get('language') || 'pt-BR';
if (!language.value) language.selectedIndex = 0;
theme.value = get('theme') || 'Avix-Red';
if (!theme.value) theme.selectedIndex = 0;
theme.onchange = () => {
  document.documentElement.style.setProperty(
    '--accent',
    ['#ff4659', '#42edce', '#8bbdf8', '#ced0df', '#ff9347', '#d399ff'][
      theme.selectedIndex
    ],
  );
  save('theme', theme.value);
};
theme.onchange();
let t = words(language.value),
  active,
  current,
  available = [],
  revision = 0,
  timer,
  data,
  failed = false;
const sky = { sun: true, moon: true, light: true };
let globe, scene, C;
function boot() {
  C = window.Cesium;
  globe = new C.CesiumWidget('globe', {
    baseLayer: false,
    requestRenderMode: true,
    maximumRenderTimeChange: 30,
    useBrowserRecommendedResolution: true,
    msaaSamples: 1,
  });
  scene = globe.scene;
  scene.globe.enableLighting = true;
  scene.globe.showGroundAtmosphere = true;
  globe.clock.shouldAnimate = true;
  scene.imageryLayers.add(
    C.ImageryLayer.fromProviderAsync(
      C.TileMapServiceImageryProvider.fromUrl(
        './cesium/Assets/Textures/NaturalEarthII/',
        { credit: 'Natural Earth' },
      ),
    ),
  );
  const streets = scene.imageryLayers.addImageryProvider(
    new C.OpenStreetMapImageryProvider({
      url: 'https://tile.openstreetmap.org/',
      maximumLevel: 18,
    }),
  );
  streets.show = false;
  scene.preRender.addEventListener(() => {
    streets.show = globe.camera.positionCartographic.height < 600000;
    el('osm').hidden = !streets.show;
  });
  globe.camera.setView({
    destination: C.Cartesian3.fromDegrees(-52, -13, 17000000),
  });
}
function fly(lon, lat, height) {
  if (!scene) return;
  globe.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(lon, lat, height),
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.35,
  });
}
let overlay;
const plane = document.createElement('canvas');
plane.width = plane.height = 64;
const ctx = plane.getContext('2d');
ctx.scale(2.6, 2.6);
ctx.fillStyle = 'white';
ctx.strokeStyle = '#11192c';
ctx.lineWidth = 1.5;
const shape = new Path2D(paths.flights);
ctx.stroke(shape);
ctx.fill(shape);

function clear() {
  if (overlay) scene.primitives.remove(overlay);
  overlay = null;
  scene?.requestRender();
}
function draw() {
  clear();
  if (!scene || !data) return;
  if (active === 'flights') {
    overlay = scene.primitives.add(new C.BillboardCollection({ scene }));
    for (const f of data)
      overlay.add({
        position: C.Cartesian3.fromDegrees(f.lon, f.lat, f.height),
        image: plane,
        width: 25,
        height: 25,
        rotation: -C.Math.toRadians(f.heading),
        alignedAxis: C.Cartesian3.UNIT_Z,
      });
  }
  if (active === 'traffic' && data.path.length >= 4) {
    overlay = scene.primitives.add(new C.PolylineCollection());
    overlay.add({
      positions: C.Cartesian3.fromDegreesArrayHeights(
        data.path.flatMap((v, i) => (i % 2 ? [v, 6] : [v])),
      ),
      width: 7,
      material: C.Material.fromType('Color', {
        color:
          data.closed || data.speed < data.normal * 0.6
            ? C.Color.RED
            : C.Color.AQUA,
      }),
    });
  }
  scene.requestRender();
}
function info() {
  const box = el('info');
  box.replaceChildren();
  el('place').textContent = current
    ? current.name + ' · ' + current.country
    : '';
  if (!active) {
    box.textContent = failed ? t.failed : t.none;
    return;
  }
  if (!data) {
    box.textContent = t.wait;
    return;
  }
  if (data.error) {
    box.textContent = t.failed;
    return;
  }
  if (Array.isArray(data) && !data.length) add(box, 'p', t.empty);
  if (active === 'weather') {
    add(box, 'strong', data.temperature + ' °C');
    add(
      box,
      'p',
      t.wind + ' ' + data.wind + ' km/h · ' + t.rain + ' ' + data.rain + ' mm',
    );
    link('Open-Meteo · CC BY 4.0', 'https://open-meteo.com/');
  } else if (active === 'flights') {
    add(box, 'b', data.length + ' ' + t.flightsNear + ' · 185 km');
    add(box, 'small', 'adsb.lol · ODbL');
    for (const f of data)
      add(box, 'button', f.name + ' · ' + f.height + ' m', () =>
        fly(f.lon, f.lat, Math.max(23000, f.height + 12000)),
      );
  } else if (active === 'traffic') {
    add(box, 'strong', data.closed ? t.closed : data.speed + ' km/h');
    add(box, 'p', t.segment + ' · ' + t.normal + ' ' + data.normal + ' km/h');
    add(box, 'small', '© TomTom');
  } else {
    for (const item of data)
      link((item.date || '') + ' ' + item.title, item.url);
    add(box, 'small', 'World News API');
  }
}
async function load(version) {
  try {
    const result = await read(active + '?city=' + current.id);
    if (version !== revision) return;
    data = result;
    draw();
  } catch {
    if (version !== revision) return;
    clear();
    data = { error: true };
  }
  info();
  if (active === 'flights' || active === 'traffic' || active === 'weather')
    timer = setTimeout(
      () => load(version),
      { flights: 31000, traffic: 121000, weather: 601000 }[active],
    );
}
function select(place, id, wide = false) {
  if (id && !available.includes(id)) return;
  searchID++;
  clearTimeout(timer);
  revision++;
  clear();
  data = null;
  current = place;
  active = id;
  save('skip', el('skip').checked ? '1' : '0');
  dialog.close();
  el('panel').hidden = false;
  el('city').value = el('destination').value = place.name;
  el('matches').replaceChildren();
  el('choices').replaceChildren();
  fly(
    place.lon,
    place.lat,
    { flights: 430000, traffic: 4200, weather: 72000, news: 32000 }[id] ||
      (wide ? 17000000 : 130000),
  );
  render();
  if (id) load(revision);
}
let searchID = 0;
async function search(id, inside) {
  const box = el(inside ? 'choices' : 'matches'),
    input = el(inside ? 'destination' : 'city');
  if (!input.reportValidity()) return;
  if (failed && inside) {
    select(defaultCity, undefined, true);
    return;
  }
  const n = ++searchID;
  box.textContent = t.wait;
  try {
    const results = await read('cities?q=' + encodeURIComponent(input.value));
    if (n !== searchID) return;
    box.replaceChildren();
    if (!results.length) box.textContent = t.empty;
    else if (
      results.length === 1 ||
      (results[0].name.localeCompare(input.value.trim(), language.value, {
        sensitivity: 'base',
      }) === 0 &&
        results[1].name !== results[0].name)
    )
      select(results[0], id);
    else
      for (const p of results)
        add(
          box,
          'button',
          p.name + ' · ' + p.country + ' · ' + p.lat + '°, ' + p.lon + '°',
          () => select(p, id),
        );
  } catch {
    if (n === searchID) box.textContent = t.failed;
  }
}
function render() {
  t = words(language.value);
  document.documentElement.lang = language.value;
  for (const id of ['motto', 'remember']) el(id).textContent = t[id];
  el('enter').textContent = t.enter + '  →';
  el('notice').textContent = failed ? t.failed : available.length ? '' : t.none;
  el('theme').ariaLabel = t.theme;
  el('home').ariaLabel = t.home;
  el('lookup').querySelector('button').ariaLabel = t.search;
  for (const id of ['city', 'destination'])
    el(id).placeholder = el(id).ariaLabel = t.city;
  for (const parent of ['cards', 'tools']) {
    const box = el(parent);
    box.replaceChildren();
    for (const id of available) {
      const button = add(box, 'button', t[id], () =>
        parent === 'cards' ? search(id, true) : select(current, id),
      );
      button.dataset.feature = id;
      button.insertAdjacentHTML(
        'afterbegin',
        '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="' +
          paths[id] +
          '"/></svg>',
      );
      if (parent === 'tools') button.ariaPressed = String(active === id);
    }
  }
  const controls = el('sky');
  controls.replaceChildren();
  for (const id of Object.keys(sky)) {
    const button = add(controls, 'button', t[id], () => {
      sky[id] = !sky[id];
      button.ariaPressed = String(sky[id]);
      if (id === 'light') scene.globe.enableLighting = sky[id];
      else scene[id].show = sky[id];
      scene.requestRender();
    });
    button.disabled = !scene;
    button.ariaPressed = String(sky[id]);
  }
  add(controls, 'button', '◎', () => fly(-52, -13, 17000000)).ariaLabel =
    t.globe;
  info();
}
language.onchange = () => {
  save('language', language.value);
  render();
};
el('skip').checked = get('skip') === '1';
el('home').onclick = () => dialog.showModal();
dialog.oncancel = (e) => {
  if (!current) e.preventDefault();
};
el('lookup').onsubmit = (e) => {
  e.preventDefault();
  search(active, false);
};
el('start').onsubmit = (e) => {
  e.preventDefault();
  search(active || available[0], true);
};
for (const id of ['city', 'destination'])
  el(id).oninput = () => {
    searchID++;
    el(id === 'city' ? 'matches' : 'choices').replaceChildren();
  };
if (!el('skip').checked) dialog.showModal();
const features = read('features').catch(() => {
  failed = true;
  return {};
});
try {
  boot();
} catch {
  el('error').textContent = 'Cesium · WebGL 2 ' + t.failed;
}
const flags = await features;
available = Object.keys(paths).filter((key) => flags[key] === true);
render();
el('enter').disabled = false;
if (el('skip').checked) select(defaultCity, available[0], true);
