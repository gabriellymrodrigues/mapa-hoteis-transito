# Mapa de Meios de Hospedagem

Diretório interativo e independente com informações públicas dos meios de
hospedagem do Exército Brasileiro. O catálogo permite pesquisar, filtrar e
consultar detalhes e endereços de cada hospedagem.

## Recursos

- HTML5
- CSS3
- JavaScript
- Leaflet e OpenStreetMap
- Pins agrupados, com zoom por toque ou controles do mapa
- GitHub Pages

## Dados

Os 198 registros foram consultados no catálogo público da [Diretoria de
Assistência ao Pessoal (DAP)](https://www.dap.eb.mil.br/index.php/meios-de-hospedagem?view=catalogo)
em 19/12/2026. A base local contém endereço, organização responsável,
destinação, categoria, informações de hospedagem, contatos, regras e links
disponíveis nos detalhes do catálogo. Dez registros não tinham categoria
informada na fonte e permanecem sem categoria.

O catálogo oficial não publica coordenadas. Os pins são posições estáticas
geocodificadas com [Nominatim/OpenStreetMap](https://operations.osmfoundation.org/policies/nominatim/)
e armazenadas em `js/coordinate-overrides.js`. Quando o geocodificador confirma
o número do endereço ou identifica a instalação, o pin é marcado como endereço;
quando localiza apenas a via, o número não é confirmado; os demais pins usam
uma posição aproximada do município. O mapa e os popups informam essa diferença.
Use **Rotas** para navegar ao endereço publicado pela DAP. O site não faz
chamadas de geocodificação em tempo real.

O mapa usa os tiles públicos do OpenStreetMap e sua atribuição aparece no
mapa. Esses serviços são gratuitos, sujeitos às políticas e limites dos
provedores, sem garantia de disponibilidade. Confirme endereços e contatos
diretamente na DAP.

## Publicação

Este projeto é estático e não requer servidor, banco de dados, chave de API ou
build. Para publicar gratuitamente:

1. Envie os arquivos do repositório ao GitHub.
2. No repositório, abra **Settings → Pages**.
3. Em **Build and deployment**, selecione **Deploy from a branch**.
4. Escolha a branch `main` e a pasta `/ (root)`, depois salve.
5. Aguarde a URL de publicação aparecer na página do GitHub Pages.

Como o site usa caminhos relativos, funciona em um projeto do GitHub Pages
(por exemplo, `usuario.github.io/nome-do-repositorio/`).
