const coordinateOverrides = window.coordinateOverrides || {};
const registros = Array.isArray(window.registros)
    ? window.registros.map(hotel => {
        const override = coordinateOverrides[hotel.id];
        if (!override) return hotel;

        return {
            ...hotel,
            coordenadas: {
                ...override,
                fonte: "OpenStreetMap Nominatim"
            }
        };
    })
    : [];

const searchInput = document.getElementById("search");
const stateFilter = document.getElementById("stateFilter");
const destinationFilter = document.getElementById("destinationFilter");
const categoryFilter = document.getElementById("categoryFilter");
const hotelList = document.getElementById("hotelList");
const total = document.getElementById("total");
const mapStatus = document.getElementById("mapStatus");

let map = null;
let markerGroup = null;
const markersById = new Map();

function texto(valor, padrao = "") {
    return valor == null || String(valor).trim() === ""
        ? padrao
        : String(valor).trim();
}

function preencherFiltros() {
    const ufs = [...new Set(registros.map(hotel => texto(hotel.uf).toUpperCase()))]
        .filter(Boolean)
        .sort();
    const destinacoes = [...new Set(registros.map(hotel => texto(hotel.destinacao)))]
        .filter(Boolean)
        .sort();
    const categorias = [...new Set(registros.map(hotel => texto(hotel.categoria, "Não informada")))]
        .sort();

    adicionarOpcoes(stateFilter, ufs);
    adicionarOpcoes(destinationFilter, destinacoes);
    adicionarOpcoes(categoryFilter, categorias);
}

function adicionarOpcoes(select, values) {
    values.forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });
}

function prepararMapa() {
    if (!window.L || typeof L.markerClusterGroup !== "function") {
        mapStatus.textContent = "O mapa não carregou. Verifique a conexão e recarregue a página.";
        console.error("Leaflet ou o agrupador de marcadores não foi carregado.");
        return;
    }

    map = L.map("map", {
        touchZoom: true,
        scrollWheelZoom: true,
        tap: true
    }).setView([-14.2, -51.9], 4);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);

    markerGroup = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 45,
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true
    });
    map.addLayer(markerGroup);
    L.control.scale({ imperial: false }).addTo(map);
}

function adicionarDetalhes(container, hotel) {
    (hotel.detalhes || []).forEach(section => {
        const sectionElement = document.createElement("section");
        sectionElement.className = "detail-section";
        const heading = document.createElement("h4");
        heading.textContent = texto(section.titulo, "Informações");
        sectionElement.appendChild(heading);
        (section.itens || []).forEach(item => {
            const paragraph = document.createElement("p");
            paragraph.textContent = item;
            sectionElement.appendChild(paragraph);
        });
        container.appendChild(sectionElement);
    });

    (hotel.linksDetalhes || []).forEach(sourceLink => {
        const link = criarLinkFonte(sourceLink);
        if (link) container.appendChild(link);
    });
}

function criarPopup(hotel) {
    const popup = document.createElement("div");
    popup.className = "map-popup";

    const title = document.createElement("h3");
    title.textContent = texto(hotel.nome, "Meio de hospedagem");
    popup.appendChild(title);

    adicionarParagrafo(
        popup,
        "Localidade",
        `${texto(hotel.municipio, "Não informada")} - ${texto(hotel.uf, "UF não informada")}`
    );
    adicionarParagrafo(popup, "Endereço", texto(hotel.endereco, "Não informado"));
    adicionarParagrafo(popup, "Região Militar", texto(hotel.regiao, "Não informada"));
    adicionarParagrafo(popup, "Destinação", texto(hotel.destinacao, "Não informada"));
    adicionarParagrafo(popup, "Categoria", texto(hotel.categoria, "Não informada"));

    if (hotel.coordenadas?.precisao !== "endereco") {
        const accuracy = document.createElement("p");
        accuracy.className = "coordinate-note";
        accuracy.textContent = hotel.coordenadas?.precisao === "logradouro"
            ? "Pin aproximado na via; o número do hotel pode não coincidir. Use as rotas para o endereço exato."
            : "Pin aproximado no município; use as rotas para chegar ao endereço exato.";
        popup.appendChild(accuracy);
    }

    const contacts = document.createElement("div");
    contacts.className = "contact-links";
    (hotel.contatos || []).forEach(url => {
        const link = criarLinkContato(url);
        if (link) contacts.appendChild(link);
    });
    if (contacts.childElementCount) popup.appendChild(contacts);

    const route = (hotel.links || []).find(link => /rotas/i.test(link.rotulo));
    if (route) {
        const routeLink = criarLinkFonte(route);
        if (routeLink) {
            routeLink.textContent = "Abrir rotas para o endereço";
            popup.appendChild(routeLink);
        }
    }

    const details = document.createElement("details");
    details.className = "hotel-details";
    details.open = true;
    const summary = document.createElement("summary");
    summary.textContent = "Detalhes da hospedagem";
    details.appendChild(summary);
    adicionarDetalhes(details, hotel);
    popup.appendChild(details);

    if (hotel.fonte) {
        const source = document.createElement("a");
        source.href = hotel.fonte;
        source.textContent = "Consultar catálogo oficial da DAP";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.className = "source-link";
        popup.appendChild(source);
    }

    return popup;
}

function criarCard(hotel) {
    const card = document.createElement("article");
    card.className = "hotel-card";
    card.dataset.hotelId = hotel.id;

    const nome = texto(hotel.nome, "Meio de hospedagem");
    const title = document.createElement("h3");
    title.textContent = nome;
    card.appendChild(title);

    adicionarParagrafo(card, "Localidade", `${texto(hotel.municipio, "Não informado")} - ${texto(hotel.uf, "UF não informada")}`);
    adicionarParagrafo(card, "Endereço", texto(hotel.endereco, "Endereço não informado"));
    adicionarParagrafo(card, "Região Militar", texto(hotel.regiao, "Não informada"));
    adicionarParagrafo(card, "Destinação", texto(hotel.destinacao, "Não informada"));
    adicionarParagrafo(card, "Categoria", texto(hotel.categoria, "Não informada"));

    if (hotel.organizacao) {
        adicionarParagrafo(card, "OM responsável", hotel.organizacao);
    }

    const stats = Array.isArray(hotel.estatisticas) ? hotel.estatisticas : [];
    if (stats.length) {
        const statsText = stats
            .map(stat => `${texto(stat.valor, "—")} ${texto(stat.tipo)}`)
            .join(" · ");
        adicionarParagrafo(card, "Estrutura", statsText);
    }

    if (Array.isArray(hotel.selos) && hotel.selos.length) {
        adicionarParagrafo(card, "Recursos", hotel.selos.join(" · "));
    }

    const contactList = document.createElement("div");
    contactList.className = "contact-links";
    (hotel.contatos || []).forEach(url => {
        const contact = criarLinkContato(url);
        if (contact) contactList.appendChild(contact);
    });
    if (contactList.childElementCount) card.appendChild(contactList);

    const actions = document.createElement("div");
    actions.className = "hotel-actions";
    const locate = document.createElement("button");
    locate.type = "button";
    locate.className = "locate-button";
    locate.textContent = "Ver no mapa";
    locate.addEventListener("click", () => mostrarNoMapa(hotel));
    actions.appendChild(locate);

    const route = (hotel.links || []).find(link => /rotas/i.test(link.rotulo));
    if (route) {
        const routeLink = criarLinkFonte(route);
        if (routeLink) {
            routeLink.textContent = "Rotas";
            routeLink.className = "route-link";
            actions.appendChild(routeLink);
        }
    }
    card.appendChild(actions);

    const details = document.createElement("details");
    details.className = "hotel-details";
    const summary = document.createElement("summary");
    summary.textContent = "Ver todos os detalhes";
    details.appendChild(summary);
    adicionarDetalhes(details, hotel);

    if (Array.isArray(hotel.fotos) && hotel.fotos.length) {
        hotel.fotos.forEach((url, index) => {
            if (!url.startsWith("https://www.dap.eb.mil.br/")) return;
            const photo = document.createElement("a");
            photo.href = url;
            photo.textContent = `Ver foto ${index + 1}`;
            photo.className = "detail-source-link";
            photo.target = "_blank";
            photo.rel = "noopener noreferrer";
            details.appendChild(photo);
        });
    }
    if (hotel.fonte) {
        const source = document.createElement("a");
        source.href = hotel.fonte;
        source.textContent = "Fonte oficial";
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.className = "source-link";
        details.appendChild(source);
    }
    card.appendChild(details);

    return card;
}

function criarLinkFonte(sourceLink) {
    if (!sourceLink || typeof sourceLink.url !== "string" ||
        !/^(https?:|mailto:|tel:)/i.test(sourceLink.url)) {
        return null;
    }

    const link = document.createElement("a");
    link.href = sourceLink.url;
    link.textContent = texto(sourceLink.rotulo, sourceLink.url);
    link.className = "detail-source-link";
    if (/^https?:/i.test(sourceLink.url)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }
    return link;
}

function adicionarParagrafo(container, label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.append(strong, document.createTextNode(value));
    container.appendChild(paragraph);
}

function criarLinkContato(url) {
    if (typeof url !== "string" || !/^(mailto:|tel:|https:\/\/wa\.me\/)/i.test(url)) {
        return null;
    }

    const link = document.createElement("a");
    link.href = url;
    link.textContent = url.startsWith("mailto:")
        ? `E-mail: ${decodeURIComponent(url.slice(7).split("?")[0])}`
        : url.startsWith("tel:")
            ? `Telefone: ${url.slice(4)}`
            : `WhatsApp: ${url.slice("https://wa.me/".length)}`;
    if (url.startsWith("https:")) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }
    return link;
}

function atualizarMapa(resultados) {
    if (!map || !markerGroup) return;

    markerGroup.clearLayers();
    markersById.clear();
    const localizados = resultados.filter(hotel => {
        const point = hotel.coordenadas;
        return point &&
            Number.isFinite(point.latitude) &&
            Number.isFinite(point.longitude);
    });

    const markers = localizados.map(hotel => {
        const marker = L.marker(
            [hotel.coordenadas.latitude, hotel.coordenadas.longitude],
            { title: texto(hotel.nome), alt: texto(hotel.nome) }
        );
        marker.bindPopup(criarPopup(hotel), { maxWidth: 360, maxHeight: 420 });
        marker.on("popupopen", () => selecionarCard(hotel.id));
        markersById.set(hotel.id, marker);
        return marker;
    });
    markerGroup.addLayers(markers);

    if (localizados.length) {
        const points = localizados.map(hotel => [
            hotel.coordenadas.latitude,
            hotel.coordenadas.longitude
        ]);
        if (localizados.length === 1) {
            const hotel = localizados[0];
            const zoom = hotel.coordenadas.precisao === "logradouro" ? 13 : 11;
            map.setView(points[0], zoom);
        } else {
            const bounds = L.latLngBounds(points);
            const maxZoom = localizados.length <= 8 ? 11 : 5;
            map.fitBounds(bounds.pad(0.08), { maxZoom, animate: false });
        }
    }

    const byAddress = localizados.filter(
        hotel => hotel.coordenadas.precisao === "endereco"
    ).length;
    const byMunicipality = localizados.filter(
        hotel => hotel.coordenadas.precisao === "municipio"
    ).length;
    const byStreet = localizados.filter(
        hotel => hotel.coordenadas.precisao === "logradouro"
    ).length;
    mapStatus.textContent = localizados.length
        ? `${localizados.length} hospedagens no mapa; ${byAddress} em endereço/instalação, ${byStreet} por via sem número confirmado e ${byMunicipality} aproximados por município.`
        : "Nenhuma hospedagem com coordenadas para os filtros atuais.";
}

function selecionarCard(id) {
    document.querySelectorAll(".hotel-card.selected").forEach(card => {
        card.classList.remove("selected");
    });
    const card = [...document.querySelectorAll(".hotel-card")]
        .find(candidate => candidate.dataset.hotelId === id);
    if (card) card.classList.add("selected");
}

function mostrarNoMapa(hotel) {
    const marker = markersById.get(hotel.id);
    if (!marker || !markerGroup) {
        mapStatus.textContent = "Este hotel não possui uma localização mapeada.";
        return;
    }

    markerGroup.zoomToShowLayer(marker, () => marker.openPopup());
}

function renderHotels() {
    hotelList.replaceChildren();

    const termo = searchInput.value.trim().toLocaleLowerCase("pt-BR");
    const ufSelecionada = stateFilter.value;
    const destinacaoSelecionada = destinationFilter.value;
    const categoriaSelecionada = categoryFilter.value;

    const resultados = registros.filter(hotel => {
        const searchable = [
            hotel.nome,
            hotel.municipio,
            hotel.uf,
            hotel.endereco,
            hotel.regiao,
            hotel.destinacao,
            hotel.categoria,
            hotel.organizacao,
            ...(hotel.contatos || []),
            ...(hotel.detalhes || []).flatMap(section => section.itens || [])
        ].join(" ").toLocaleLowerCase("pt-BR");
        const uf = texto(hotel.uf).toUpperCase();
        const destinacao = texto(hotel.destinacao);
        const categoria = texto(hotel.categoria, "Não informada");

        return (!termo || searchable.includes(termo)) &&
            (!ufSelecionada || uf === ufSelecionada) &&
            (!destinacaoSelecionada || destinacao === destinacaoSelecionada) &&
            (!categoriaSelecionada || categoria === categoriaSelecionada);
    });

    total.textContent = `${resultados.length} de ${registros.length} hospedagens`;
    atualizarMapa(resultados);

    if (resultados.length === 0) {
        const message = document.createElement("p");
        message.textContent = "Nenhum registro encontrado com esses filtros.";
        hotelList.appendChild(message);
        return;
    }

    resultados.forEach(hotel => hotelList.appendChild(criarCard(hotel)));
}

if (registros.length === 0) {
    total.textContent = "Não foi possível carregar os dados das hospedagens.";
}

prepararMapa();
preencherFiltros();
renderHotels();

searchInput.addEventListener("input", renderHotels);
stateFilter.addEventListener("change", renderHotels);
destinationFilter.addEventListener("change", renderHotels);
categoryFilter.addEventListener("change", renderHotels);
