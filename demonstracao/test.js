import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from './server.js';
import { features } from './providers.js';
import { search } from './places.js';

async function client(
  t,
  env,
  upstream = () => {
    throw Error('unexpected');
  },
) {
  const server = createDemo(env, upstream);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  return (path, opts) =>
    fetch('http://127.0.0.1:' + server.address().port + path, opts);
}
test('all sixteen combinations are explicit and independent', () => {
  for (let i = 0; i < 16; i++) {
    const flags = features({
      FLIGHTS_API: i & 1 ? 'adsb.lol' : 'off',
      WEATHER_API: i & 2 ? 'open-meteo' : '',
      TOMTOM_API_KEY: i & 4 ? 'fixture' : 'off',
      WORLDNEWSAPI_KEY: i & 8 ? 'fixture' : ' ',
    });
    assert.deepEqual(
      Object.values(flags),
      [1, 2, 4, 8].map((bit) => Boolean(i & bit)),
    );
  }
  assert.equal(features({ WEATHER_API: 'customer' }).weather, false);
});
test('weather only, unknown routes and files denied, no upstream leakage', async (t) => {
  let calls = 0;
  const get = await client(
    t,
    { WEATHER_API: 'open-meteo', ALLOWED_ORIGINS: 'https://xd.example' },
    async () => {
      calls++;
      return Response.json({
        current: { temperature_2m: 27 },
        secret: 'PRIVATE',
      });
    },
  );
  for (const path of [
    '/api/flights',
    '/api/traffic',
    '/api/news',
    '/api/toString',
    '/api/military',
    '/api/satellites',
    '/api/voice',
    '/.env',
    '/server.js',
    '/cities.json',
  ]) {
    assert.equal((await get(path + '?city=23&enabled=true')).status, 404);
  }
  assert.equal((await get('/api/weather?city=-1')).status, 400);
  assert.equal((await get('/api/weather', { method: 'POST' })).status, 405);
  assert.equal(
    (
      await get('/api/weather?city=23', {
        headers: { Origin: 'https://evil.example' },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await get('/api/features', { headers: { Origin: 'https://xd.example' } })
    ).headers.get('access-control-allow-origin'),
    'https://xd.example',
  );
  const results = await Promise.all([
    get('/api/weather?city=23'),
    get('/api/weather?city=23'),
  ]);
  for (const r of results)
    assert.deepEqual(await r.json(), { temperature: 27 });
  assert.equal(calls, 1);
});
test('provider failure never returns credentials or upstream text', async (t) => {
  const get = await client(t, { TOMTOM_API_KEY: 'PRIVATE' }, () => {
    throw Error('PRIVATE');
  });
  const r = await get('/api/traffic?city=23');
  assert.equal(r.status, 502);
  assert.equal((await r.text()).includes('PRIVATE'), false);
  assert.equal(
    (await (await get('/api/features')).text()).includes('PRIVATE'),
    false,
  );
});
test('local search matches accents and the default city', () => {
  assert.deepEqual(search('sao paulo')[0], {
    id: 23,
    name: 'São Paulo',
    lon: -46.634,
    lat: -23.55,
    country: 'BR',
  });
  assert.equal(search('curitiba')[0].country, 'BR');
});
