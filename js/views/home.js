// Link do mapa: busca a unidade do Restaurante Camarões em Natal/RN.
// Se a unidade exata for informada, basta substituir esta constante pelo link/Place ID.
const MAPA_CAMAROES = 'https://www.google.com/maps/search/?api=1&query=Restaurante+Camar%C3%B5es+Natal+RN';

// Contagem regressiva para 09/01/2027 às 18h30 (horário de Natal/RN)
function proximaDataCelebracao() {
    return new Date(2027, 0, 9, 18, 30, 0);
}

function iniciarCountdown() {
    const container = document.getElementById('countdown');
    if (!container) return;

    const atualizar = () => {
        const agora = new Date();
        const dif = Math.max(0, proximaDataCelebracao() - agora);

        const dias = Math.floor(dif / 86400000);
        const horas = Math.floor((dif % 86400000) / 3600000);
        const minutos = Math.floor((dif % 3600000) / 60000);
        const segundos = Math.floor((dif % 60000) / 1000);

        container.innerHTML = `
            <div class="countdown-item">
                <span class="countdown-numero">${dias}</span>
                <span class="countdown-rotulo">Dias</span>
            </div>
            <div class="countdown-item">
                <span class="countdown-numero">${horas}</span>
                <span class="countdown-rotulo">Horas</span>
            </div>
            <div class="countdown-item">
                <span class="countdown-numero">${minutos}</span>
                <span class="countdown-rotulo">Minutos</span>
            </div>
            <div class="countdown-item">
                <span class="countdown-numero">${segundos}</span>
                <span class="countdown-rotulo">Segundos</span>
            </div>
        `;
    };

    atualizar();
    setInterval(atualizar, 1000);
}

export default function HomeView() {
    setTimeout(iniciarCountdown, 100);

    return `
        <div class="row justify-content-center text-center">
            <div class="col-lg-9">
                <div class="card-celebracao p-4 p-md-5 home-hero">
                    <p class="home-eyebrow mb-2">Aniversário + Chá de Casa Nova</p>
                    <h1 class="display-4 mb-2 serif-font">Entre velinhas e chaves! 🎂🔑</h1>
                    <div class="brand-cursive mb-3">Alany e Daniel 🤍</div>

                    <p class="home-mensagem mx-auto mb-4 fs-5">
                        Um novo ciclo, nova idade e um novo lar, dois motivos especiais para brindar!
                    </p>

                    <div class="d-flex justify-content-center align-items-center gap-3 my-3">
                        <span class="divider-salvia"></span>
                        <span class="fs-5 fw-semibold text-uppercase text-salvia" style="letter-spacing: 2px;">09 de janeiro de 2027 · 18h30</span>
                        <span class="divider-salvia"></span>
                    </div>

                    <div id="countdown" class="countdown d-flex justify-content-center align-items-center my-4"></div>

                    <div class="d-flex justify-content-center gap-3 my-4 flex-wrap align-items-center">
                        <a href="/confirmar-presenca" data-link class="btn btn-celebracao px-4 py-2">Confirmar Presença (RSVP)</a>
                        <a href="/lista-de-mimos" data-link class="btn btn-outline-salvia px-4 py-2">Ver Lista de Mimos</a>
                    </div>
                </div>
            </div>
        </div>

        <div class="row justify-content-center mt-4">
            <div class="col-lg-9">
                <div class="card-celebracao p-4 p-md-5">
                    <div class="text-center mb-4">
                        <p class="home-eyebrow mb-2">Sobre a Celebração</p>
                        <h2 class="serif-font h1 mb-3">Nossa História / O Convite</h2>
                        <div class="d-flex justify-content-center">
                            <span class="divider-salvia"></span>
                        </div>
                    </div>
                    <div class="texto-convite mx-auto">
                        <p class="mb-3">
                            Este ano, além de comemorar meu aniversário, quero celebrar uma conquista muito especial... a conquista do nosso LAR!
                        </p>
                        <p class="mb-3">
                            Como manda a tradição do meu aniversário, vamos comemorar com um jantar no Camarões, na companhia de pessoas especiais!
                        </p>
                        <p class="mb-3">
                            Como muitos amigos têm perguntado sobre os presentes, preparamos uma lista de mimos simbólicos, que serão convertidos em contribuições para montarmos nosso novo lar com a nossa cara!
                        </p>
                        <p class="mb-3">
                            Acima de tudo, queremos compartilhar a alegria desse momento com vocês!
                        </p>
                        <p class="mb-0 fw-semibold text-salvia">
                            Com carinho, Alany e Daniel 🤍
                        </p>
                    </div>
                </div>
            </div>
        </div>

        <div class="row justify-content-center mt-4 mb-3">
            <div class="col-12 text-center mb-3">
                <p class="home-eyebrow mb-2">Detalhes do Evento</p>
                <h2 class="serif-font h1">Quando e onde</h2>
            </div>

            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card-celebracao h-100 p-4 text-center">
                    <div class="mb-3"><span class="fs-1" aria-hidden="true">📅</span></div>
                    <h3 class="serif-font fw-bold h4 mb-2">Data</h3>
                    <p class="mb-1 fw-semibold">09 de janeiro de 2027</p>
                    <p class="text-muted mb-0">Sábado</p>
                </div>
            </div>

            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card-celebracao h-100 p-4 text-center">
                    <div class="mb-3"><span class="fs-1" aria-hidden="true">⏰</span></div>
                    <h3 class="serif-font fw-bold h4 mb-2">Horário</h3>
                    <p class="mb-1 fw-semibold">18h30</p>
                    <p class="text-muted mb-0">Esperamos por você!</p>
                </div>
            </div>

            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card-celebracao h-100 p-4 text-center d-flex flex-column">
                    <div class="mb-3"><span class="fs-1" aria-hidden="true">📍</span></div>
                    <h3 class="serif-font fw-bold h4 mb-2">Local</h3>
                    <p class="mb-1 fw-semibold">Restaurante Camarões</p>
                    <p class="text-muted mb-3">Natal / RN</p>
                    <div class="mt-auto">
                        <a href="${MAPA_CAMAROES}" target="_blank" rel="noopener noreferrer"
                            class="btn btn-outline-salvia btn-sm px-4 py-2 d-inline-flex align-items-center gap-2">
                            <img src="/images/icone-local.png" alt="Local" class="badge-icon-local"> Abrir no Mapa
                        </a>
                    </div>
                </div>
            </div>
        </div>
    `;
}
