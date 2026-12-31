import { API } from '../api.js';

function escapeHtml(texto) {
    return String(texto ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function formatarValorInput(valor) {
    if (valor === null || valor === undefined || valor === '') return '';
    return String(valor).replace('.', ',');
}

function parseValor(valorRaw) {
    const bruto = String(valorRaw ?? '').trim();
    if (bruto === '') return null;
    const normalizado = bruto.includes(',')
        ? bruto.replace(/\./g, '').replace(',', '.')
        : bruto;
    const numero = parseFloat(normalizado);
    return Number.isFinite(numero) ? numero : null;
}

function abrirModalEdicao(mimo, aoSalvar) {
    let modalEl = document.getElementById('modal-editar-mimo');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'modal-editar-mimo';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        document.body.appendChild(modalEl);
    }

    modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius: 20px;">
                <div class="modal-header border-0 pb-0">
                    <h5 class="modal-title serif-font fw-bold text-salvia">✏️ Editar Mimo</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
                </div>
                <form id="form-editar-mimo">
                    <div class="modal-body p-4">
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Nome do mimo *</label>
                            <input type="text" id="editar-mimo-nome" class="form-control" required maxlength="255" value="${escapeHtml(mimo.nome)}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Valor (R$)</label>
                            <input type="text" id="editar-mimo-valor" class="form-control" inputmode="decimal" value="${formatarValorInput(mimo.valor_estimado)}" placeholder="Ex.: 150,00">
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Descrição curta (opcional)</label>
                            <textarea id="editar-mimo-descricao" class="form-control" maxlength="500" rows="2" placeholder="Ex.: Um carinho para o novo lar">${escapeHtml(mimo.descricao || '')}</textarea>
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Ícone / Imagem (URL opcional)</label>
                            <input type="text" id="editar-mimo-imagem" class="form-control" placeholder="/images/sofa.png ou https://..." value="${escapeHtml(mimo.imagem_url || '')}">
                        </div>
                    </div>
                    <div class="modal-footer border-0 justify-content-center pt-0 pb-4">
                        <button type="button" class="btn btn-outline-salvia px-4" data-bs-dismiss="modal">Cancelar</button>
                        <button type="submit" id="btn-salvar-mimo" class="btn btn-celebracao px-4">Salvar Alterações</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();

    document.getElementById('form-editar-mimo').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-salvar-mimo');
        const nome = document.getElementById('editar-mimo-nome').value.trim();
        const valor = parseValor(document.getElementById('editar-mimo-valor').value);
        const descricao = document.getElementById('editar-mimo-descricao').value.trim();
        const imagemUrl = document.getElementById('editar-mimo-imagem').value.trim();

        btn.disabled = true;
        btn.innerText = 'Salvando...';
        try {
            await aoSalvar(mimo.id, nome, valor, descricao, imagemUrl);
            bsModal.hide();
        } catch (err) {
            alert(err.message || 'Erro ao salvar mimo.');
            btn.disabled = false;
            btn.innerText = 'Salvar Alterações';
        }
    });
}

export default function PresentesNoivosView() {
    let mimosCache = [];

    setTimeout(() => {
        carregarMimos();

        const formNovoMimo = document.getElementById('form-novo-mimo');
        if (formNovoMimo) {
            formNovoMimo.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = formNovoMimo.querySelector('button[type="submit"]');
                const nome = document.getElementById('novo-mimo-nome').value.trim();
                const valor = parseValor(document.getElementById('novo-mimo-valor').value);
                const descricao = document.getElementById('novo-mimo-descricao').value.trim();
                const imagemUrl = document.getElementById('novo-mimo-imagem').value.trim();

                btn.disabled = true;
                btn.innerText = 'Adicionando...';
                try {
                    await API.cadastrarMimo(nome, valor, descricao, imagemUrl);
                    formNovoMimo.reset();
                    alert('Mimo adicionado com sucesso!');
                    carregarMimos();
                } catch (err) {
                    alert(err.message || 'Erro ao adicionar mimo.');
                } finally {
                    btn.disabled = false;
                    btn.innerText = 'Adicionar Mimo';
                }
            });
        }

        const formPixConfig = document.getElementById('form-pix-config');
        if (formPixConfig) {
            formPixConfig.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = formPixConfig.querySelector('button[type="submit"]');
                const dados = {
                    chave_pix: document.getElementById('pix-config-chave').value.trim(),
                    nome_recebedor: document.getElementById('pix-config-nome').value.trim(),
                    cidade: document.getElementById('pix-config-cidade').value.trim(),
                    mcc: document.getElementById('pix-config-mcc').value.trim() || '0000',
                    txid: document.getElementById('pix-config-txid').value.trim() || '***'
                };

                btn.disabled = true;
                btn.innerText = 'Salvando...';
                try {
                    await API.salvarPixConfig(dados);
                    alert('Configuração PIX salva com sucesso!');
                    carregarMimos();
                } catch (err) {
                    alert(err.message || 'Erro ao salvar configuração PIX.');
                } finally {
                    btn.disabled = false;
                    btn.innerText = 'Salvar Configuração';
                }
            });
        }

        const container = document.getElementById('lista-mimos-noivos');
        if (container) {
            container.addEventListener('click', async (e) => {
                const btn = e.target.closest('button[data-acao]');
                if (!btn) return;
                const acao = btn.getAttribute('data-acao');
                const id = btn.getAttribute('data-id');
                const item = mimosCache.find(m => m.id === id);

                if (acao === 'editar' && item) {
                    abrirModalEdicao(item, async (mid, nome, valor, descricao, imagemUrl) => {
                        await API.atualizarMimo(mid, nome, valor, descricao, imagemUrl);
                        alert('Mimo atualizado com sucesso!');
                        carregarMimos();
                    });
                    return;
                }

                if (acao === 'receber') {
                    btn.disabled = true;
                    try {
                        const resp = await API.alternarRecebimentoMimo(id);
                        alert(resp.mensagem || 'Status atualizado!');
                        carregarMimos();
                    } catch (err) {
                        alert(err.message || 'Erro ao atualizar recebimento.');
                        btn.disabled = false;
                    }
                    return;
                }

                if (acao === 'liberar') {
                    if (!confirm('Liberar a reserva deste mimo? Ele voltará a ficar disponível para outro convidado.')) return;
                    btn.disabled = true;
                    try {
                        await API.liberarReservaMimo(id);
                        alert('Reserva liberada com sucesso!');
                        carregarMimos();
                    } catch (err) {
                        alert(err.message || 'Erro ao liberar reserva.');
                        btn.disabled = false;
                    }
                    return;
                }

                if (acao === 'excluir' && item) {
                    if (!confirm(`Excluir o mimo "${item.nome}"? Esta ação não pode ser desfeita.`)) return;
                    btn.disabled = true;
                    try {
                        await API.removerMimo(id);
                        carregarMimos();
                    } catch (err) {
                        alert(err.message || 'Erro ao excluir mimo.');
                        btn.disabled = false;
                    }
                }
            });
        }
    }, 100);

    function preencherPixConfig(config) {
        const set = (id, valor) => {
            const el = document.getElementById(id);
            if (el) el.value = valor || '';
        };
        set('pix-config-chave', config.chave_pix);
        set('pix-config-nome', config.nome_recebedor);
        set('pix-config-cidade', config.cidade);
        set('pix-config-mcc', config.mcc);
        set('pix-config-txid', config.txid);
    }

    async function carregarMimos() {
        const container = document.getElementById('lista-mimos-noivos');
        if (!container) return;

        try {
            const dados = await API.getPainelMimos();
            const mimos = dados.presentes || [];
            mimosCache = mimos;
            preencherPixConfig(dados.pix_config || {});

            if (!mimos.length) {
                container.innerHTML = '<div class="text-muted text-center py-4">Nenhum mimo cadastrado ainda.</div>';
                return;
            }

            container.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-salvia align-middle">
                        <thead>
                            <tr>
                                <th>Mimo / Valor</th>
                                <th>Status da reserva</th>
                                <th>Quem reservou</th>
                                <th>Recebimento</th>
                                <th class="text-end">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mimos.map(item => `
                                <tr>
                                    <td>
                                        <div class="fw-semibold">${escapeHtml(item.nome)}</div>
                                        <div class="text-salvia small fw-semibold">${escapeHtml(item.valor_formatado || '—')}</div>
                                        ${item.descricao ? `<div class="text-muted small">${escapeHtml(item.descricao)}</div>` : ''}
                                    </td>
                                    <td><span class="badge ${item.reservado ? 'badge-reservado' : 'badge-disponivel'}">${item.reservado ? 'Reservado' : 'Disponível'}</span></td>
                                    <td>${item.reservado ? escapeHtml(item.reservado_por || 'Convidado') : '<span class="text-muted small">—</span>'}</td>
                                    <td>
                                        ${!item.reservado
                                            ? '<span class="text-muted small">—</span>'
                                            : (item.recebido
                                                ? `<span class="badge badge-recebido">Recebido ✓</span>${item.recebido_em ? `<div class="text-muted mt-1" style="font-size:0.72rem;">${escapeHtml(item.recebido_em)}</div>` : ''}`
                                                : '<span class="badge badge-pendente">Pendente</span>')}
                                    </td>
                                    <td class="text-end text-nowrap">
                                        ${item.reservado ? `<button class="btn btn-sm ${item.recebido ? 'btn-outline-secondary' : 'btn-celebracao'} me-1" data-acao="receber" data-id="${escapeHtml(item.id)}" title="${item.recebido ? 'Desmarcar recebimento' : 'Confirmar recebimento'}">${item.recebido ? '↩ Desmarcar' : '✓ Recebido'}</button>` : ''}
                                        ${item.reservado ? `<button class="btn btn-outline-salvia btn-sm me-1" data-acao="liberar" data-id="${escapeHtml(item.id)}" title="Liberar reserva">🔓 Liberar</button>` : ''}
                                        <button class="btn btn-outline-primary btn-sm me-1" data-acao="editar" data-id="${escapeHtml(item.id)}" title="Editar">✏️</button>
                                        <button class="btn btn-outline-danger btn-sm" data-acao="excluir" data-id="${escapeHtml(item.id)}" title="Excluir">🗑️</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<span class="text-danger">Erro ao carregar mimos: ${err.message}</span>`;
        }
    }

    return `
        <div class="card-celebracao p-4 p-md-5">
            <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                <div>
                    <p class="home-eyebrow mb-1">Painel dos Anfitriões</p>
                    <h2 class="serif-font mb-0">Lista de Mimos</h2>
                </div>
                <a class="btn btn-outline-salvia btn-sm" href="/dashboard" data-link>← Voltar ao Resumo</a>
            </div>

            <div class="mb-4 p-3 rounded-3 border bg-white">
                <h5 class="mb-3">Cadastrar Novo Mimo</h5>
                <form id="form-novo-mimo" class="row g-3 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label small fw-semibold mb-1" for="novo-mimo-nome">Nome do mimo *</label>
                        <input type="text" id="novo-mimo-nome" class="form-control" required maxlength="255" placeholder="Ex.: Jogo de panelas">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label small fw-semibold mb-1" for="novo-mimo-valor">Valor (R$)</label>
                        <input type="text" id="novo-mimo-valor" class="form-control" inputmode="decimal" placeholder="Ex.: 150,00">
                    </div>
                    <div class="col-md-3">
                        <label class="form-label small fw-semibold mb-1" for="novo-mimo-descricao">Descrição (opcional)</label>
                        <input type="text" id="novo-mimo-descricao" class="form-control" maxlength="500" placeholder="Ex.: Para a cozinha nova">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label small fw-semibold mb-1" for="novo-mimo-imagem">Ícone / Imagem (opcional)</label>
                        <input type="text" id="novo-mimo-imagem" class="form-control" placeholder="/images/sofa.png">
                    </div>
                    <div class="col-md-2 d-grid">
                        <button type="submit" class="btn btn-celebracao">Adicionar Mimo</button>
                    </div>
                </form>
            </div>

            <h5 class="mb-3">Mimos Cadastrados</h5>
            <div id="lista-mimos-noivos" class="mb-5"></div>

            <details class="p-3 rounded-3 border bg-white">
                <summary class="fw-semibold text-salvia" style="cursor:pointer;">💳 Configuração opcional do PIX (contribuições)</summary>
                <p class="text-muted small mt-3 mb-3">Se desejar permitir contribuição via PIX ao reservar um mimo, preencha os dados abaixo. Sem chave configurada, o botão PIX não aparece para os convidados.</p>
                <form id="form-pix-config" class="row g-3 align-items-end">
                    <div class="col-md-4">
                        <label class="form-label small mb-1" for="pix-config-chave">Chave PIX *</label>
                        <input type="text" id="pix-config-chave" class="form-control" maxlength="255" placeholder="Ex.: alany@email.com">
                    </div>
                    <div class="col-md-3">
                        <label class="form-label small mb-1" for="pix-config-nome">Nome do Recebedor *</label>
                        <input type="text" id="pix-config-nome" class="form-control" maxlength="25" placeholder="Ex.: ALANY E DANIEL">
                    </div>
                    <div class="col-md-2">
                        <label class="form-label small mb-1" for="pix-config-cidade">Cidade *</label>
                        <input type="text" id="pix-config-cidade" class="form-control" maxlength="15" placeholder="Ex.: NATAL">
                    </div>
                    <div class="col-md-1">
                        <label class="form-label small mb-1" for="pix-config-mcc">MCC</label>
                        <input type="text" id="pix-config-mcc" class="form-control" maxlength="4" placeholder="0000">
                    </div>
                    <div class="col-md-2 d-grid">
                        <button type="submit" class="btn btn-outline-salvia">Salvar Configuração</button>
                    </div>
                </form>
                <input type="hidden" id="pix-config-txid" value="***">
            </details>
        </div>
    `;
}
