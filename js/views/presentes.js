import { API } from '../api.js';

function escapeHtml(texto) {
    return String(texto ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function crc16(payload) {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) : (crc << 1);
            crc &= 0xffff;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

function gerarPix(chavePix, valor, nomeRecebedor, cidade, txid = '***') {
    const merchantAccount = '0014BR.GOV.BCB.PIX01' + chavePix.length.toString().padStart(2, '0') + chavePix;
    const txidFormatado = String(txid).substring(0, 25);
    const additionalData = '05' + txidFormatado.length.toString().padStart(2, '0') + txidFormatado;
    const valorFormatado = Number(valor).toFixed(2);
    const semCrc =
        '000201' +
        '26' + merchantAccount.length.toString().padStart(2, '0') + merchantAccount +
        '52040000' +
        '5303986' +
        '54' + valorFormatado.length.toString().padStart(2, '0') + valorFormatado +
        '5802BR' +
        '59' + nomeRecebedor.length.toString().padStart(2, '0') + nomeRecebedor +
        '60' + cidade.length.toString().padStart(2, '0') + cidade +
        '62' + additionalData.length.toString().padStart(2, '0') + additionalData +
        '6304';
    return semCrc + crc16(semCrc);
}

function abrirModalContribuicao(mimo, config) {
    const chave = config.chave_pix;
    const nome = config.nome_recebedor || 'ALANY E DANIEL';
    const cidade = config.cidade || 'NATAL';
    const payload = gerarPix(chave, mimo.valor_estimado || 0, nome, cidade, mimo.nome);

    let modalEl = document.getElementById('modal-contribuicao');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'modal-contribuicao';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        document.body.appendChild(modalEl);
    }

    modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius: 20px;">
                <div class="modal-header border-0 pb-0">
                    <h5 class="modal-title serif-font fw-bold text-salvia">🎁 Contribuição via PIX</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
                </div>
                <div class="modal-body p-4 text-start">
                    <p class="text-muted small mb-1">Você reservou o mimo:</p>
                    <h6 class="fw-bold mb-2">${escapeHtml(mimo.nome)}</h6>
                    <span class="badge badge-pendente mb-3">${escapeHtml(mimo.valor_formatado || '')}</span>

                    <label class="form-label fw-semibold small text-muted">PIX Copia e Cola</label>
                    <div class="input-group mb-3">
                        <textarea id="pix-copia-cola" readonly class="form-control form-control-sm bg-white" rows="3" style="font-size:0.78rem;">${escapeHtml(payload)}</textarea>
                        <button id="btn-copiar-pix" class="btn btn-outline-salvia btn-sm px-3" type="button">Copiar</button>
                    </div>
                    <label class="form-label fw-semibold small text-muted">Chave PIX</label>
                    <input type="text" readonly class="form-control form-control-sm bg-white" value="${escapeHtml(chave)}">
                    <p class="text-muted small mt-3 mb-0">A contribuição é simbólica e opcional; o mais importante é celebrarmos juntos! 🤍</p>
                </div>
                <div class="modal-footer border-0 justify-content-center pt-0 pb-4">
                    <button type="button" class="btn btn-celebracao px-4" data-bs-dismiss="modal">Concluído</button>
                </div>
            </div>
        </div>
    `;

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();

    const btnCopiar = document.getElementById('btn-copiar-pix');
    const txtPix = document.getElementById('pix-copia-cola');
    btnCopiar?.addEventListener('click', () => {
        txtPix.select();
        txtPix.setSelectionRange(0, 99999);
        if (document.execCommand('copy')) {
            btnCopiar.innerText = 'Copiado! ✓';
            setTimeout(() => { btnCopiar.innerText = 'Copiar'; }, 2500);
        }
    });
}

export default async function PresentesView() {
    let mimos = [];
    let pixConfig = {};

    try {
        const dados = await API.getMimos();
        mimos = dados.presentes || [];
        pixConfig = dados.pix_config || {};
    } catch (err) {
        console.error('Erro ao carregar mimos:', err);
    }

    const pixHabilitado = Boolean(pixConfig.chave_pix && pixConfig.chave_pix !== 'chave_pix');

    setTimeout(() => {
        const container = document.getElementById('lista-mimos');
        if (!container) return;

        container.addEventListener('click', async (e) => {
            const btnReservar = e.target.closest('.btn-reservar-mimo');
            if (btnReservar) {
                const id = btnReservar.getAttribute('data-id');
                const mimo = mimos.find(m => m.id === id);
                if (!mimo || mimo.reservado) return;

                btnReservar.disabled = true;
                btnReservar.innerText = 'Reservando...';
                try {
                    const resp = await API.reservarMimo(id);
                    mimo.reservado = true;
                    mimo.status_reserva = 'Reservado';
                    mimo.reservado_por_mim = true;

                    const feedback = document.getElementById('mimos-feedback');
                    if (feedback) {
                        feedback.textContent = resp.mensagem || 'Mimo reservado com sucesso!';
                        feedback.classList.remove('d-none');
                    }
                    renderizar();

                    if (pixHabilitado) {
                        abrirModalContribuicao(mimo, pixConfig);
                    }
                } catch (err) {
                    alert(err.message || 'Não foi possível reservar este mimo.');
                    btnReservar.disabled = false;
                    btnReservar.innerText = 'Reservar mimo 🎁';
                }
                return;
            }

            const btnPix = e.target.closest('.btn-ver-pix');
            if (btnPix) {
                const mimo = mimos.find(m => m.id === btnPix.getAttribute('data-id'));
                if (mimo && pixHabilitado) abrirModalContribuicao(mimo, pixConfig);
            }
        });
    }, 50);

    function renderizar() {
        const container = document.getElementById('lista-mimos');
        if (!container) return;

        const cards = mimos.length ? mimos.map(item => {
            const disponivel = !item.reservado;
            const imagemHtml = item.imagem_url
                ? `<img src="${escapeHtml(item.imagem_url)}" alt="${escapeHtml(item.nome)}" class="w-100" style="height:170px;object-fit:cover;" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fallback-mimo',textContent:'🎁'}))">`
                : `<div class="fallback-mimo">🎁</div>`;

            const acaoHtml = disponivel
                ? `<button class="btn btn-celebracao btn-sm w-100 btn-reservar-mimo" data-id="${escapeHtml(item.id)}">Reservar mimo 🎁</button>`
                : `<button class="btn btn-outline-secondary btn-sm w-100" disabled>Reservado</button>`;

            return `
                <div class="col-sm-6 col-lg-4 mb-4">
                    <div class="card-celebracao h-100 d-flex flex-column overflow-hidden">
                        ${imagemHtml}
                        <div class="card-body d-flex flex-column p-3 text-center">
                            <div class="mb-2">
                                <span class="badge ${disponivel ? 'badge-disponivel' : 'badge-reservado'}">${disponivel ? 'Disponível' : 'Reservado'}</span>
                            </div>
                            <h5 class="serif-font fw-bold h6 mb-2">${escapeHtml(item.nome)}</h5>
                            ${item.descricao ? `<p class="text-muted small mb-2">${escapeHtml(item.descricao)}</p>` : ''}
                            <div class="fw-bold fs-5 text-salvia mb-3">${escapeHtml(item.valor_formatado || 'Contribuição simbólica')}</div>
                            <div class="mt-auto d-grid gap-2">
                                ${acaoHtml}
                                ${!disponivel && item.reservado_por_mim && pixHabilitado
                                    ? `<button class="btn btn-outline-salvia btn-sm btn-ver-pix" data-id="${escapeHtml(item.id)}">Ver PIX para contribuir</button>`
                                    : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('') : '<div class="col-12 text-center text-muted"><p>Nenhum mimo cadastrado ainda.</p></div>';

        container.innerHTML = cards;
    }

    setTimeout(renderizar, 50);

    return `
        <div class="card-celebracao p-4 p-md-5">
            <div class="text-center mb-4">
                <p class="home-eyebrow mb-2">Para o nosso novo lar 🏡</p>
                <h2 class="serif-font mb-3">Lista de Mimos</h2>
                <div class="d-flex justify-content-center mb-3"><span class="divider-salvia"></span></div>
                <p class="texto-convite mx-auto small">
                    Preparamos uma lista de mimos simbólicos, que serão convertidos em contribuições para montarmos nosso novo lar com a nossa cara!
                    Escolha um mimo disponível para reservá-lo 🤍
                </p>
            </div>

            <div id="mimos-feedback" class="alert alert-success d-none text-center small py-2" role="alert"></div>

            <div id="lista-mimos" class="row g-3"></div>

            <div class="text-center mt-3">
                <a href="/" data-link class="btn btn-outline-salvia px-4 py-2">Voltar ao Início</a>
            </div>
        </div>
    `;
}
