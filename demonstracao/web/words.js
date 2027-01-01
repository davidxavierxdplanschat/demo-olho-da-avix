const keys =
  'flights weather traffic news sun moon light motto enter remember city empty wait failed none flightsNear wind rain segment normal closed home search theme globe'.split(
    ' ',
  );
const text = {
  'pt-BR':
    'Voos|Clima|Trânsito|Notícias|Sol|Lua|Dia e noite|Enxergando o melhor do mundo para você.|Entrar com a Avix|Não mostrar novamente|Buscar cidade|Nenhum resultado para este lugar.|Carregando…|Serviço indisponível. Tente de novo.|Nenhuma API configurada. Explore o globo.|voos próximos|Vento|Chuva|Trecho próximo ao centro|Trânsito livre|Via interditada|Abrir boas-vindas|Buscar|Tema|Ver o globo',
  en: 'Flights|Weather|Traffic|News|Sun|Moon|Day & night|Seeing the best of the world for you.|Enter with Avix|Do not show again|Search city|No results for this place.|Loading…|Service unavailable. Try again.|No API configured. Explore the globe.|nearby flights|Wind|Rain|Road near the city center|Free flow|Road closed|Open welcome|Search|Theme|View globe',
  es: 'Vuelos|Clima|Tráfico|Noticias|Sol|Luna|Día y noche|Viendo lo mejor del mundo para ti.|Entrar con Avix|No volver a mostrar|Buscar ciudad|Sin resultados para este lugar.|Cargando…|Servicio no disponible. Inténtalo de nuevo.|Sin API configurada. Explora el globo.|vuelos cercanos|Viento|Lluvia|Tramo cerca del centro|Tráfico libre|Vía cerrada|Abrir bienvenida|Buscar|Tema|Ver globo',
};
export function words(language) {
  const values = text[language].split('|');
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
}
