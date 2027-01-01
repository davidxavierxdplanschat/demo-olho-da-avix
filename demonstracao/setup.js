import { existsSync, writeFileSync, renameSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
if (process.argv.includes('--first') && existsSync('.env')) process.exit(0);
if (!process.stdin.isTTY) throw Error('Use npm run configurar em um terminal.');
let secret = false;
const output = new Writable({
  write(chunk, _, done) {
    if (!secret) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: true,
  historySize: 0,
});
try {
  if (
    existsSync('.env') &&
    (await rl.question(
      'Substituir a configuração local .env inteira? [s/N] ',
    )) !== 's'
  )
    process.exit(0);
  const lines = [];
  for (const [name, value] of [
    ['FLIGHTS_API', 'adsb.lol'],
    ['WEATHER_API', 'open-meteo'],
  ]) {
    const yes = await rl.question('Ativar ' + value + '? [s/N] ');
    lines.push(name + '=' + (yes.toLowerCase() === 's' ? value : 'off'));
  }
  for (const key of ['TOMTOM_API_KEY', 'WORLDNEWSAPI_KEY']) {
    process.stdout.write(key + ' (oculta, Enter desativa) ');
    secret = true;
    const value = (await rl.question('')).trim();
    secret = false;
    console.log();
    if (!/^[a-zA-Z0-9._~-]*$/.test(value))
      throw Error('Formato de chave inválido.');
    lines.push(key + '=' + value);
  }
  const tmp = '.env.' + process.pid;
  writeFileSync(tmp, lines.join('\n') + '\n', { mode: 0o600, flag: 'wx' });
  renameSync(tmp, '.env');
} finally {
  rl.close();
}
