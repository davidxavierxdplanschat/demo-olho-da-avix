<p align="center"><img src="web/avix-logo-3d.webp" alt="Olho da Avix pelo Mundo" width="720"></p>

# Olho da Avix pelo Mundo · Demonstração

**Esta é a demonstração do Olho da Avix pelo Mundo, da XD Plans.** Baixe, teste no seu computador e coloque as suas próprias APIs: cada pessoa usa o próprio limite e aprende a gerar a própria chave. Sem nenhuma API, você já explora o globo; com clima, voos, trânsito ou notícias, só aparece no pop-up o que você ativou.

▶️ **Teste online:** https://demo-olho-da-avix.vercel.app

Este é o código resumido de demonstração. Para o código completo, com todos os recursos, entre em contato com a XD Plans: https://www.xdplans.com.br

Aplicação independente da XD Plans, baseada em God’s Eye View, de Bilawal Sidhu (MIT). O pacote tem um servidor HTTP em Node.js e um site estático com CesiumJS. Não depende do repositório pai. Somente um recurso de dados fica em foco por vez. O globo, busca por cidade, Sol, Lua, dia/noite, seis temas e três idiomas permanecem disponíveis.

## Testar localmente

Use Node.js 24 atualizado e um navegador com WebGL 2. Entre na pasta que contém este README e execute

```sh
npm ci
npm run dev
```

No primeiro uso, o terminal pergunta se deve ativar voos e clima e pede as duas chaves opcionais sem exibir o texto digitado. Enter deixa o recurso desligado. Abra [localhost na porta 4180](http://localhost:4180/). Para trocar a configuração, pare o processo, execute `npm run configurar` e reinicie com `npm run dev`. O assistente pede confirmação antes de substituir o arquivo local inteiro.

`npm test` testa a API com dados de teste. `npm run build` gera o site em `dist/`. `npm start` serve o site gerado e a API, sem perguntas, para automação e hospedagem. PORT troca a porta. O servidor local usa a interface de loopback.

## Configuração do administrador

| Recurso | Variável no servidor | Comportamento |
| --- | --- | --- |
| Voos | FLIGHTS_API=adsb.lol | Consulta até 500 aviões a 100 milhas náuticas do centro. Atualiza aproximadamente a cada 31 segundos. Clique num voo da lista para aproximar. |
| Clima | WEATHER_API=open-meteo | Temperatura, vento e precipitação atuais. Para a modalidade comercial, use WEATHER_API=customer e OPEN_METEO_KEY. |
| Trânsito | TOMTOM_API_KEY | Mostra a velocidade e desenha um segmento de via próximo ao centro da cidade. Não representa a malha inteira. |
| Notícias | WORLDNEWSAPI_KEY | Busca até oito manchetes que mencionam a cidade. Podem aparecer outros idiomas ou cidades homônimas. |

Use `off` para desativar qualquer provedor ou chave opcional. Valores ausentes ou vazios deixam o recurso desligado. Só clima exige WEATHER_API configurada e os demais serviços desligados. A ausência de todos preserva a navegação pelo globo.

O servidor lê a configuração ao iniciar. A rota `GET /api/features` devolve somente quatro booleanos. O pop-up e o painel usam essa mesma lista. Rotas sem autorização ou inexistentes respondem 404. O servidor não executa um teste de cobrança na inicialização. Uma chave preenchida mas recusada, falta de cota ou falha temporária resulta em aviso de indisponibilidade na consulta. A busca em `/api/cities?q=Curitiba` usa a base local Wikidata. Cada consulta de dados recebe apenas o identificador da cidade em `?city=`.

O arquivo .env é privado, fora do site, ignorado no Git desta pasta. Nunca publique arquivos .env, nem o .env do projeto principal. As únicas preferências locais do navegador são tema, idioma e dispensa do pop-up. Clique no logo para reabrir.

## Implantação futura

1. Este repositório já contém somente a demonstração na raiz, livre de credenciais no conteúdo e no histórico.
2. No Render, crie um Blueprint com o caminho `render.yaml`. No primeiro cadastro, informe os provedores da tabela, as chaves aplicáveis e `off` nos campos não usados. Para servir tudo pelo Render, deixe DEMO_API_ORIGIN ausente e use `off` em ALLOWED_ORIGINS. Verifique /api/features antes de prosseguir.
3. Para usar a Vercel com a API do Render, selecione a raiz do repositório e configure apenas `DEMO_API_ORIGIN` na Vercel com a origem HTTPS pública do serviço Render, sem caminho nem barra final. O build grava somente esse endereço em config.js. Defina `ALLOWED_ORIGINS` no Render com as origens HTTPS exatas do frontend, separadas por vírgula. Reinicie o servidor após ajustes e refaça o build se trocar a origem da API.
4. No site XD, vincule a URL do frontend ou use um iframe com título e largura de 100%. Para servir em subpasta, use o conteúdo de dist com a origem da API configurada no build e libere a origem do site no Render.
5. Teste o domínio final com nenhuma API, só clima e depois as quatro. Verifique cotas, disponibilidade dos mapas e licenças dos provedores antes de abrir ao público. Um serviço adormecido pode demorar para responder. Recarregue se o primeiro acesso exceder o tempo de espera.

O cache e os limites por instância são locais ao processo. São até 30 consultas externas novas por minuto por recurso, cinco para notícias. CORS limita a leitura de respostas no navegador. A API da Demo é pública. Use cotas no provedor e proteção de tráfego antes de uma campanha.

## Próxima etapa XD Plans

Não há cadastro, cobrança ou banco paralelo. Em uma fase posterior, validar no servidor a sessão da API de login existente da XD Plans, buscar as permissões e credenciais do titular e usar o mesmo resultado na rota de recursos e na autorização de cada consulta. Separar caches e cotas por titular. Manter segredos em armazenamento protegido no servidor, com referências no banco da XD Plans. A assinatura completa deverá ser validada pelo servidor da aplicação completa. Esta exportação não inclui o painel completo.

## Créditos

- [God’s Eye View](https://github.com/bilawalsidhu/gods-eye-view), Bilawal Sidhu, licença MIT em LICENSE. Identidade Avix e adaptação da XD Plans. THIRD_PARTY_NOTICES.md preserva os avisos do projeto original.
- [CesiumJS](https://cesium.com/platform/cesiumjs/), Apache 2.0. Licença e avisos distribuídos em dist/cesium. Terra de [Natural Earth](https://www.naturalearthdata.com/), cidades [Wikidata](https://www.wikidata.org/), CC0, com metadados em cities.json. Ruas © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Observe a [política de uso dos mapas](https://operations.osmfoundation.org/policies/tiles/).
- [adsb.lol](https://adsb.lol/), ODbL. [Open-Meteo](https://open-meteo.com/en/licence), CC BY 4.0, consulte os [termos do plano](https://open-meteo.com/en/terms) antes de uso comercial. [TomTom](https://developer.tomtom.com/traffic-api/) e [World News API](https://worldnewsapi.com/), conforme os respectivos planos. As notícias abrem nas fontes originais.
- Configuração de [Blueprints do Render](https://render.com/docs/blueprint-spec) e [projetos da Vercel](https://vercel.com/docs/project-configuration/vercel-json).
