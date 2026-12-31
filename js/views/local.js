const MAPA_CAMAROES = 'https://www.google.com/maps/search/?api=1&query=Restaurante+Camar%C3%B5es+Natal+RN';

const eventoPadrao = {
    nome: 'Restaurante Camarões',
    endereco: 'Natal / RN',
    cidadeUf: 'Natal - RN',
    horario: '18h30',
    mapsUrl: MAPA_CAMAROES,
    mapaIframe: '<iframe src="https://www.google.com/maps?q=Restaurante+Camar%C3%B5es+Natal+RN&output=embed" width="100%" height="100%" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>'
};

export default async function LocalView() {
    let evento = { ...eventoPadrao };

    try {
        const dados = await API.getLocal();
        const localData = Array.isArray(dados) ? (dados.find(l => l.tipo === 'EVENTO') || dados[0]) : dados;
        if (localData && localData.nome) {
            const enderecoCompleto = [localData.endereco, localData.cidade_uf].filter(Boolean).join(', ');
            evento = {
                nome: localData.nome,
                endereco: localData.endereco || evento.endereco,
                cidadeUf: localData.cidade_uf || evento.cidadeUf,
                horario: localData.horario || evento.horario,
                mapsUrl: enderecoCompleto
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoCompleto)}`
                    : evento.mapsUrl,
                mapaIframe: localData.mapa_iframe || evento.mapaIframe
            };
        }
    } catch (err) {
        console.log('Exibindo dados padrão do local da celebração.');
    }

    return `
        <div class="row justify-content-center">
            <div class="col-md-9 col-lg-8 card-celebracao p-4 p-md-5 text-center">
                <div class="mb-4">
                    <p class="home-eyebrow mb-2">Onde vamos brindar</p>
                    <h2 class="serif-font mb-2">Local da Celebração</h2>
                    <p class="texto-convite mx-auto">Jantar de aniversário + Chá de Casa Nova de Alany e Daniel 🤍</p>
                </div>

                <div class="row g-3 mb-4 text-start">
                    <div class="col-md-4">
                        <div class="p-3 rounded-3 bg-white border h-100">
                            <span class="d-block fs-4 mb-1" aria-hidden="true">📅</span>
                            <small class="text-muted d-block">Data</small>
                            <strong>09/01/2027</strong>
                            <small class="text-muted d-block">Sábado</small>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="p-3 rounded-3 bg-white border h-100">
                            <span class="d-block fs-4 mb-1" aria-hidden="true">⏰</span>
                            <small class="text-muted d-block">Horário</small>
                            <strong>18h30</strong>
                        </div>
                    </div>
                    <div class="col-md-5">
                        <div class="p-3 rounded-3 bg-white border h-100">
                            <span class="d-block fs-4 mb-1" aria-hidden="true">📍</span>
                            <small class="text-muted d-block">Local</small>
                            <strong>${evento.nome}</strong>
                            <small class="text-muted d-block">${evento.cidadeUf || ''}</small>
                        </div>
                    </div>
                </div>

                <div class="border rounded-3 p-4 bg-white mb-4 shadow-sm">
                    <h3 class="serif-font fw-bold text-salvia mb-2">${evento.nome}</h3>
                    <p class="mb-1 text-dark fw-medium">${evento.endereco}</p>
                    <p class="text-muted small mb-3">${evento.cidadeUf || ''} · ${evento.horario}</p>

                    <a href="${evento.mapsUrl}" target="_blank" rel="noopener noreferrer"
                        class="btn btn-celebracao px-4 py-2 d-inline-flex align-items-center gap-2">
                        <img src="/images/icone-local.png" alt="Local" class="badge-icon-local"> Abrir no Mapa
                    </a>
                </div>

                <div class="ratio ratio-16x9 bg-light rounded border overflow-hidden shadow-sm mb-4">
                    ${evento.mapaIframe}
                </div>

                <div class="d-flex justify-content-center gap-3 flex-wrap mt-4">
                    <a href="/confirmar-presenca" data-link class="btn btn-celebracao px-4 py-2">Confirmar Presença</a>
                    <a href="/" data-link class="btn btn-outline-salvia px-4 py-2">Voltar ao Início</a>
                </div>
            </div>
        </div>
    `;
}
