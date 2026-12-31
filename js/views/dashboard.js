import { API } from '../api.js';
import ConvidadosView from './convidados.js';
import PresentesNoivosView from './presentesNoivos.js';

function formatarMoeda(valor) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
}

function formatarHorario(data) {
    return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(data);
}

function getInitials(nome) {
    if (!nome) return '?';
    const partes = String(nome).trim().split(/\s+/).filter(Boolean);
    if (partes.length >= 2) return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    return (partes[0] || '?').slice(0, 2).toUpperCase();
}

function montarAba(idPane, viewFn) {
    const pane = document.getElementById(idPane);
    if (!pane || pane.dataset.carregado === 'true') return;
    pane.innerHTML = viewFn();
    pane.dataset.carregado = 'true';
}

export default function DashboardView() {
    setTimeout(() => {
        carregarResumo();

        document.getElementById('btn-refresh')?.addEventListener('click', (e) => {
            e.target.disabled = true;
            carregarResumo();
        });

        document.getElementById('btn-migrate')?.addEventListener('click', async (e) => {
            if (!confirm('Executar as migrations do banco de dados agora?')) return;
            e.target.disabled = true;
            e.target.innerText = 'Migrando...';
            try {
                const dados = await API.migrarBanco();
                alert('Migrations executadas com sucesso!\n\n' + (dados.output || ''));
                carregarResumo();
            } catch (err) {
                alert(err.message || 'Erro ao executar migrate.');
            } finally {
                e.target.disabled = false;
                e.target.innerText = 'Migrar Banco';
            }
        });

        document.querySelectorAll('[data-aba]').forEach(tab => {
            tab.addEventListener('click', () => {
                const alvo = tab.getAttribute('data-aba');
                if (alvo === '#aba-convidados') montarAba('aba-convidados', ConvidadosView);
                if (alvo === '#aba-mimos') montarAba('aba-mimos', PresentesNoivosView);
            });
        });

        // Carrega as duas abas de gestão para deixar a navegação imediata
        montarAba('aba-convidados', ConvidadosView);
        montarAba('aba-mimos', PresentesNoivosView);
    }, 100);

    async function carregarResumo() {
        const statusEl = document.getElementById('dashboard-status');
        const btnRefresh = document.getElementById('btn-refresh');

        try {
            const dados = await API.getDashboardAnfitrioes();
            const usuario = dados.usuario || {};

            document.getElementById('perfil-iniciais').innerText = getInitials(usuario.name);
            document.getElementById('perfil-nome').innerText = usuario.name || '';
            document.getElementById('perfil-username').innerText = usuario.username ? '@' + usuario.username : '';
            document.getElementById('perfil-role').innerText = 'Anfitriões';

            document.getElementById('total-confirmados').innerText = dados.total_convidados_confirmados || 0;
            document.getElementById('total-aguardando').innerText = dados.total_aguardando_resposta || 0;
            document.getElementById('total-nao-confirmaram').innerText = dados.total_convidados_nao_confirmaram || 0;
            document.getElementById('total-convidados').innerText = dados.total_convidados || 0;
            document.getElementById('mimos-reservados').innerText = dados.presentes_ganhos || 0;
            document.getElementById('mimos-recebidos').innerText = dados.presentes_recebidos || 0;
            document.getElementById('mimos-disponiveis').innerText = dados.presentes_disponiveis || 0;
            document.getElementById('valor-mimos').innerText = formatarMoeda(dados.valor_total_presentes);

            const lista = document.getElementById('lista-confirmados');
            const confirmados = dados.lista_confirmados || [];
            lista.innerHTML = confirmados.length
                ? confirmados.map(conv => `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span>${conv.nome}</span>
                        <span class="badge badge-pendente rounded-pill">Confirmado ✓</span>
                    </li>
                `).join('')
                : '<li class="list-group-item text-muted">Nenhum convidado confirmou presença ainda.</li>';

            if (statusEl) statusEl.innerHTML = `Atualizado em ${formatarHorario(new Date())}`;
            if (btnRefresh) btnRefresh.disabled = false;
        } catch (err) {
            if (statusEl) statusEl.innerHTML = `<span class="text-danger">Falha ao atualizar: ${err.message}</span>`;
            if (btnRefresh) btnRefresh.disabled = false;
        }
    }

    return `
        <div class="card-celebracao p-4 p-md-5">
            <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                <div>
                    <p class="home-eyebrow mb-1">Entre velinhas e chaves! 🎂🔑</p>
                    <h2 class="serif-font mb-0">Painel da Celebração</h2>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <small id="dashboard-status" class="text-muted"></small>
                    <button id="btn-refresh" class="btn btn-celebracao btn-sm">Atualizar</button>
                    <button id="btn-migrate" class="btn btn-outline-salvia btn-sm">Migrar Banco</button>
                </div>
            </div>

            <div class="mb-4 p-3 rounded-3 border d-flex flex-wrap align-items-center gap-3" style="background: var(--fundo-suave);">
                <span class="avatar-celebracao" id="perfil-iniciais" style="width:52px;height:52px;font-size:1.05rem;">…</span>
                <div class="flex-grow-1">
                    <h4 class="mb-0" id="perfil-nome">Carregando...</h4>
                    <small class="text-muted" id="perfil-username"></small>
                </div>
                <span class="badge badge-disponivel" id="perfil-role">Anfitriões</span>
            </div>

            <ul class="nav nav-tabs nav-tabs-salvia mb-4" id="abas-painel" role="tablist">
                <li class="nav-item" role="presentation">
                    <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#aba-resumo" type="button" role="tab">📊 Resumo</button>
                </li>
                <li class="nav-item" role="presentation">
                    <button class="nav-link" data-bs-toggle="tab" data-bs-target="#aba-convidados" data-aba="#aba-convidados" type="button" role="tab">👥 Lista de Convidados</button>
                </li>
                <li class="nav-item" role="presentation">
                    <button class="nav-link" data-bs-toggle="tab" data-bs-target="#aba-mimos" data-aba="#aba-mimos" type="button" role="tab">🎁 Lista de Mimos</button>
                </li>
            </ul>

            <div class="tab-content" id="conteudo-painel">
                <div class="tab-pane fade show active" id="aba-resumo" role="tabpanel">
                    <div class="row text-center g-3 mb-4">
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Confirmados</small>
                                <h2 id="total-confirmados" class="text-salvia mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Pendentes</small>
                                <h2 id="total-aguardando" class="mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Não comparecerão</small>
                                <h2 id="total-nao-confirmaram" class="mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Total de convidados</small>
                                <h2 id="total-convidados" class="mb-0">...</h2>
                            </div>
                        </div>
                    </div>

                    <div class="row text-center g-3 mb-4">
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Mimos reservados</small>
                                <h2 id="mimos-reservados" class="text-salvia mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Mimos recebidos</small>
                                <h2 id="mimos-recebidos" class="mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Mimos disponíveis</small>
                                <h2 id="mimos-disponiveis" class="mb-0">...</h2>
                            </div>
                        </div>
                        <div class="col-6 col-md-3">
                            <div class="p-3 rounded-3 border bg-white h-100">
                                <small class="text-muted d-block">Valor reservado</small>
                                <h3 id="valor-mimos" class="text-salvia mb-0" style="font-size:1.35rem;">...</h3>
                            </div>
                        </div>
                    </div>

                    <h5 class="mb-3">Convidados Confirmados</h5>
                    <ul id="lista-confirmados" class="list-group mb-4"></ul>

                    <div class="d-flex flex-wrap gap-3">
                        <button class="btn btn-celebracao" data-bs-toggle="tab" data-bs-target="#aba-convidados" data-aba="#aba-convidados" type="button">Gerenciar Convidados</button>
                        <button class="btn btn-outline-salvia" data-bs-toggle="tab" data-bs-target="#aba-mimos" data-aba="#aba-mimos" type="button">Gerenciar Lista de Mimos</button>
                    </div>
                </div>

                <div class="tab-pane fade" id="aba-convidados" role="tabpanel"></div>
                <div class="tab-pane fade" id="aba-mimos" role="tabpanel"></div>
            </div>
        </div>
    `;
}
