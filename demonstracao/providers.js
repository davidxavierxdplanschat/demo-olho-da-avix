import { rows } from './places.js';

const configured = (key) =>
  !!key?.trim() && !/^(off|false|0|null|undefined)$/i.test(key.trim());
export function features(env) {
  return {
    flights: env.FLIGHTS_API === 'adsb.lol',
    weather:
      env.WEATHER_API === 'open-meteo' ||
      (env.WEATHER_API === 'customer' && configured(env.OPEN_METEO_KEY)),
    traffic: configured(env.TOMTOM_API_KEY),
    news: configured(env.WORLDNEWSAPI_KEY),
  };
}

export async function query(id, city, env, request = fetch) {
  const [name, lat, lon] = rows[city];
  async function read(url, headers) {
    const response = await request(url, {
      headers,
      signal: AbortSignal.timeout(9000),
      redirect: 'error',
    });
    if (!response.ok) throw Error('Provider unavailable');
    return response.json();
  }
  switch (id) {
    case 'weather': {
      const paid = env.WEATHER_API === 'customer';
      const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,wind_speed_10m,precipitation,weather_code',
      });
      if (paid) params.set('apikey', env.OPEN_METEO_KEY);
      const { current } = await read(
        'https://' +
          (paid ? 'customer-' : '') +
          'api.open-meteo.com/v1/forecast?' +
          params,
      );
      const { temperature_2m, wind_speed_10m, precipitation, weather_code } =
        current;
      if (!Number.isFinite(temperature_2m)) throw Error();
      return {
        temperature: temperature_2m,
        wind: wind_speed_10m,
        rain: precipitation,
        code: weather_code,
      };
    }
    case 'flights': {
      const { ac } = await read(
        'https://api.adsb.lol/v2/lat/' + lat + '/lon/' + lon + '/dist/100',
      );
      return ac
        .filter(
          (a) =>
            Number.isFinite(a.lat) &&
            Number.isFinite(a.lon) &&
            a.alt_baro !== 'ground' &&
            a.seen_pos < 120,
        )
        .slice(0, 500)
        .map((a) => ({
          name: a.flight?.trim() || a.hex,
          lat: a.lat,
          lon: a.lon,
          height: Math.round((Number(a.alt_baro) || 0) * 0.3048),
          heading: a.track || 0,
        }));
    }
    case 'traffic': {
      const params = new URLSearchParams({
        point: lat + ',' + lon,
        key: env.TOMTOM_API_KEY.trim(),
        unit: 'KMPH',
      });
      const { flowSegmentData: flow } = await read(
        'https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/12/json?' +
          params,
      );
      if (!Number.isFinite(flow.currentSpeed)) throw Error();
      return {
        speed: flow.currentSpeed,
        normal: flow.freeFlowSpeed,
        closed: flow.roadClosure,
        path: flow.coordinates.coordinate.flatMap((p) => [
          p.longitude,
          p.latitude,
        ]),
      };
    }
    case 'news': {
      const params = new URLSearchParams({
        text: name,
        sort: 'publish-time',
        'sort-direction': 'DESC',
        number: '8',
      });
      const { news } = await read(
        'https://api.worldnewsapi.com/search-news?' + params,
        { 'x-api-key': env.WORLDNEWSAPI_KEY.trim() },
      );
      return news
        .filter((a) => /^https?:\/\//i.test(a.url) && a.title)
        .map((a) => ({
          title: a.title,
          url: a.url,
          date: a.publish_date?.slice(0, 10),
        }));
    }
    default:
      throw Error();
  }
}
