import { API } from '../api.js';

function badgeStatus(status) {
    if (status === 'Confirmado') return '<span class="badge badge-disponivel fs-6 px-3 py-2">✓ Confirmado</span>';
    if (status === 'Não comparecerá') return '<span class="badge badge-ausente fs-6 px-3 py-2">Não comparecerá</span>';
    return '<span class="badge badge-pendente fs-6 px-3 py-2">Pendente</span>';
}

export default async function PresencaView() {
    let presencaData = { ja_respondido: false, confirmado: null, status: 'Pendente', observacoes: '' };

    try {
        presencaData = await API.getPresenca();
    } catch (err) {
        console.error('Erro ao carregar presença:', err);
    }

    setTimeout(() => {
        const form = document.getElementById('form-presenca');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSubmit = form.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            btnSubmit.innerText = 'Salvando resposta...';

            const confirmado = document.getElementById('confirmado-sim').checked;
            const observacoes = document.getElementById('observacoes').value.trim();

            try {
                const res = await API.confirmarPresenca(confirmado, observacoes);
                window.history.pushState({}, '', '/confirmar-presenca');
                window.dispatchEvent(new Event('popstate'));
                setTimeout(() => {
                    const alerta = document.getElementById('rsvp-feedback');
                    if (alerta) {
                        alerta.textContent = res.mensagem || 'Resposta registrada com sucesso!';
                        alerta.classList.remove('d-none');
                    }
                }, 100);
            } catch (err) {
                alert(err.message || 'Erro ao registrar sua resposta.');
                btnSubmit.disabled = false;
                btnSubmit.innerText = 'Salvar Minha Resposta';
            }
        });
    }, 50);

    const statusAtual = presencaData.status || 'Pendente';

    return `
        <div class="row justify-content-center">
            <div class="col-md-7 col-lg-6 card-celebracao p-4 p-md-5">
                <div class="text-center mb-4">
                    <p class="home-eyebrow mb-2">Entre velinhas e chaves! 🎂🔑</p>
                    <h2 class="serif-font mb-2">Confirmar Presença</h2>
                    <p class="texto-convite mx-auto small">
                        Confirme sua presença para o jantar de aniversário e Chá de Casa Nova no <strong>Restaurante Camarões</strong>, em 09/01/2027 às 18h30.
                    </p>
                </div>

                <div id="rsvp-feedback" class="alert alert-success d-none text-center small py-2" role="alert"></div>

                <div class="p-3 rounded-3 bg-light border text-center mb-4">
                    <small class="text-muted d-block mb-2">Seu status atual</small>
                    ${badgeStatus(statusAtual)}
                    ${presencaData.updated_at ? `<div class="text-muted mt-2" style="font-size:0.78rem;">Registrado em ${presencaData.updated_at}</div>` : ''}
                </div>

                <form id="form-presenca" class="text-start">
                    <div class="mb-4">
                        <label class="form-label fw-semibold d-block">Você vai celebrar com a gente?</label>
                        <div class="d-flex flex-column flex-sm-row gap-3">
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="confirmado" id="confirmado-sim" value="1"
                                    ${presencaData.confirmado !== false ? 'checked' : ''}>
                                <label class="form-check-label fw-medium" for="confirmado-sim">Sim, estarei lá! 🥂</label>
                            </div>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="confirmado" id="confirmado-nao" value="0"
                                    ${presencaData.confirmado === false ? 'checked' : ''}>
                                <label class="form-check-label" for="confirmado-nao">Infelizmente não poderei ir</label>
                            </div>
                        </div>
                    </div>

                    <div class="mb-4">
                        <label class="form-label fw-semibold">Observações ou restrições alimentares (opcional)</label>
                        <textarea id="observacoes" class="form-control" rows="3"
                            placeholder="Ex.: alergias, intolerâncias ou um recado carinhoso...">${presencaData.observacoes || ''}</textarea>
                    </div>

                    <button type="submit" class="btn btn-celebracao w-100 py-2">
                        ${presencaData.ja_respondido ? 'Atualizar Minha Resposta' : 'Salvar Minha Resposta'}
                    </button>
                </form>

                <div class="text-center mt-4">
                    <a href="/" data-link class="small text-salvia fw-semibold text-decoration-none">← Voltar ao Início</a>
                </div>
            </div>
        </div>
    `;
}
