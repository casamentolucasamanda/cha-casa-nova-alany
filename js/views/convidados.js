import { API } from '../api.js';

function escapeHtml(texto) {
    return String(texto ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function badgeRsvp(status) {
    if (status === 'Confirmado') return '<span class="badge badge-disponivel">Confirmado ✓</span>';
    if (status === 'Não comparecerá') return '<span class="badge badge-ausente">Não comparecerá</span>';
    return '<span class="badge badge-pendente">Pendente</span>';
}

function abrirModalEdicao(convidado, aoSalvar) {
    let modalEl = document.getElementById('modal-editar-convidado');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'modal-editar-convidado';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        document.body.appendChild(modalEl);
    }

    modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius: 20px;">
                <div class="modal-header border-0 pb-0">
                    <h5 class="modal-title serif-font fw-bold text-salvia">✏️ Editar Convidado</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
                </div>
                <form id="form-editar-convidado">
                    <div class="modal-body p-4">
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Nome do convidado *</label>
                            <input type="text" id="editar-convidado-nome" class="form-control" required maxlength="255" value="${escapeHtml(convidado.name)}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Login *</label>
                            <input type="text" id="editar-convidado-username" class="form-control" required maxlength="255" value="${escapeHtml(convidado.username)}">
                            <div class="form-text small text-muted">Usado junto com a senha para acessar o site.</div>
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Nova Senha <span class="text-muted fw-normal">(deixe em branco para manter)</span></label>
                            <input type="password" id="editar-convidado-senha" class="form-control" minlength="6" autocomplete="new-password" placeholder="••••••">
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-semibold">Permissão</label>
                            <select id="editar-convidado-role" class="form-select">
                                <option value="convidado" ${convidado.role === 'convidado' ? 'selected' : ''}>Convidado</option>
                                <option value="noivos" ${convidado.role === 'noivos' ? 'selected' : ''}>Anfitrião (administrador)</option>
                            </select>
                        </div>
                    </div>
                    <div class="modal-footer border-0 justify-content-center pt-0 pb-4">
                        <button type="button" class="btn btn-outline-salvia px-4" data-bs-dismiss="modal">Cancelar</button>
                        <button type="submit" id="btn-salvar-convidado" class="btn btn-celebracao px-4">Salvar Alterações</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();

    document.getElementById('form-editar-convidado').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-salvar-convidado');
        const name = document.getElementById('editar-convidado-nome').value.trim();
        const username = document.getElementById('editar-convidado-username').value.trim();
        const senha = document.getElementById('editar-convidado-senha').value;
        const role = document.getElementById('editar-convidado-role').value;

        btn.disabled = true;
        btn.innerText = 'Salvando...';
        try {
            await aoSalvar(convidado.id, name, username, senha, role);
            bsModal.hide();
        } catch (err) {
            alert(err.message || 'Erro ao salvar convidado.');
            btn.disabled = false;
            btn.innerText = 'Salvar Alterações';
        }
    });
}

export default function ConvidadosView() {
    let convidadosCache = [];

    setTimeout(() => {
        carregarConvidados();

        const formNovoConvidado = document.getElementById('form-novo-convidado');
        if (formNovoConvidado) {
            formNovoConvidado.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = formNovoConvidado.querySelector('button[type="submit"]');
                const name = document.getElementById('novo-convidado-nome').value.trim();
                const username = document.getElementById('novo-convidado-username').value.trim();
                const senha = document.getElementById('novo-convidado-senha').value;

                btn.disabled = true;
                btn.innerText = 'Cadastrando...';
                try {
                    await API.cadastrarConvidado(name, username, senha);
                    formNovoConvidado.reset();
                    alert('Convidado cadastrado com sucesso!');
                    carregarConvidados();
                } catch (err) {
                    alert(err.message || 'Erro ao cadastrar convidado.');
                } finally {
                    btn.disabled = false;
                    btn.innerText = 'Cadastrar Convidado';
                }
            });
        }

        const container = document.getElementById('lista-convidados');
        if (container) {
            container.addEventListener('click', async (e) => {
                if (e.target.matches('.btn-editar-convidado')) {
                    const item = convidadosCache.find(c => c.id === e.target.getAttribute('data-convidado-id'));
                    if (!item) return;
                    abrirModalEdicao(item, async (id, name, username, senha, role) => {
                        await API.atualizarConvidado(id, name, username, senha, role);
                        alert('Convidado atualizado com sucesso!');
                        carregarConvidados();
                    });
                }

                if (e.target.matches('.btn-excluir-convidado')) {
                    const id = e.target.getAttribute('data-convidado-id');
                    const item = convidadosCache.find(c => c.id === id);
                    if (!confirm(`Remover o convidado "${item ? item.name : ''}"?\nO acesso será encerrado e o RSVP vinculado será apagado.`)) return;

                    const btn = e.target;
                    btn.disabled = true;
                    btn.innerText = 'Excluindo...';
                    try {
                        await API.removerConvidado(id);
                        carregarConvidados();
                    } catch (err) {
                        alert(err.message || 'Erro ao remover convidado.');
                        btn.disabled = false;
                        btn.innerText = '🗑️';
                    }
                }
            });
        }
    }, 100);

    async function carregarConvidados() {
        const container = document.getElementById('lista-convidados');
        if (!container) return;

        try {
            const convidados = await API.getConvidados();
            convidadosCache = convidados;

            if (!convidados.length) {
                container.innerHTML = '<div class="text-muted text-center py-4">Nenhum convidado cadastrado ainda.</div>';
                return;
            }

            container.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-salvia align-middle">
                        <thead>
                            <tr>
                                <th>Nome do convidado</th>
                                <th>Login</th>
                                <th>RSVP</th>
                                <th class="text-end">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${convidados.map(item => `
                                <tr>
                                    <td>
                                        <strong>${escapeHtml(item.name)}</strong>
                                        ${item.presenca?.observacoes ? `<div class="small text-muted mt-1">📝 ${escapeHtml(item.presenca.observacoes)}</div>` : ''}
                                    </td>
                                    <td><code>${escapeHtml(item.username)}</code></td>
                                    <td>${badgeRsvp(item.presenca?.status || 'Pendente')}</td>
                                    <td class="text-end text-nowrap">
                                        <button class="btn btn-outline-salvia btn-sm btn-editar-convidado" data-convidado-id="${escapeHtml(item.id)}" title="Editar">✏️ Editar</button>
                                        <button class="btn btn-outline-danger btn-sm btn-excluir-convidado ms-1" data-convidado-id="${escapeHtml(item.id)}" title="Excluir">🗑️</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<span class="text-danger">Erro ao carregar convidados: ${err.message}</span>`;
        }
    }

    return `
        <div class="card-celebracao p-4 p-md-5">
            <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                <div>
                    <p class="home-eyebrow mb-1">Painel dos Anfitriões</p>
                    <h2 class="serif-font mb-0">Lista de Convidados</h2>
                </div>
                <a class="btn btn-outline-salvia btn-sm" href="/dashboard" data-link>← Voltar ao Resumo</a>
            </div>

            <div class="mb-4 p-3 rounded-3 border bg-white">
                <h5 class="mb-3">Cadastrar Novo Convidado</h5>
                <form id="form-novo-convidado" class="row g-3 align-items-end">
                    <div class="col-md-4">
                        <label class="form-label small fw-semibold mb-1" for="novo-convidado-nome">Nome do convidado *</label>
                        <input type="text" id="novo-convidado-nome" class="form-control" required maxlength="255" placeholder="Ex.: Maria da Silva">
                    </div>
                    <div class="col-md-3">
                        <label class="form-label small fw-semibold mb-1" for="novo-convidado-username">Login *</label>
                        <input type="text" id="novo-convidado-username" class="form-control" required maxlength="255" placeholder="Ex.: maria_silva">
                    </div>
                    <div class="col-md-3">
                        <label class="form-label small fw-semibold mb-1" for="novo-convidado-senha">Senha * (mín. 6)</label>
                        <input type="password" id="novo-convidado-senha" class="form-control" required minlength="6" autocomplete="new-password" placeholder="••••••">
                    </div>
                    <div class="col-md-2 d-grid">
                        <button type="submit" class="btn btn-celebracao">Cadastrar</button>
                    </div>
                </form>
            </div>

            <div>
                <h5 class="mb-3">Convidados Cadastrados</h5>
                <div id="lista-convidados"></div>
            </div>
        </div>
    `;
}
