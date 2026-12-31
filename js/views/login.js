import { API } from '../api.js';

export default function LoginView() {
    setTimeout(() => {
        const form = document.getElementById('login-form');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const btn = form.querySelector('button[type="submit"]');

            btn.disabled = true;
            btn.innerText = 'Verificando...';

            try {
                const dados = await API.login(username, password);
                localStorage.setItem('is_logged', 'true');
                localStorage.setItem('user_role', dados.usuario.role);
                localStorage.setItem('user_name', dados.usuario.name);

                const redirectPath = sessionStorage.getItem('redirect_after_login');
                sessionStorage.removeItem('redirect_after_login');

                // A role 'noivos' é a role administrativa dos anfitriões.
                if (dados.usuario.role === 'noivos') {
                    window.history.pushState({}, '', redirectPath || '/dashboard');
                } else {
                    window.history.pushState({}, '', redirectPath || '/confirmar-presenca');
                }
                window.dispatchEvent(new Event('popstate'));
            } catch (err) {
                alert(err.message || 'Erro ao realizar login. Verifique seu login e senha.');
                btn.disabled = false;
                btn.innerText = 'Entrar na Celebração';
            }
        });
    }, 100);

    return `
        <div class="row justify-content-center">
            <div class="col-md-6 col-lg-5 card-celebracao p-4 p-md-5 text-center">
                <div class="mb-4">
                    <div class="fs-1 mb-2" aria-hidden="true">🎂🔑</div>
                    <p class="home-eyebrow mb-2">Alany e Daniel 🤍</p>
                    <h3 class="serif-font mb-2 text-salvia fw-bold">Acesso à Celebração</h3>
                    <p class="texto-convite mx-auto small">
                        Informe o login e a senha enviados com o seu convite para confirmar presença, conferir o local e reservar um mimo.
                    </p>
                </div>

                <form id="login-form" class="text-start">
                    <div class="mb-3">
                        <label class="form-label fw-semibold small" for="username">Login de Acesso</label>
                        <input type="text" id="username" class="form-control py-2" required autocomplete="username" placeholder="Seu login">
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-semibold small" for="password">Senha</label>
                        <input type="password" id="password" class="form-control py-2" required autocomplete="current-password" placeholder="Sua senha">
                    </div>
                    <button type="submit" class="btn btn-celebracao w-100 py-2 mt-3 fw-semibold">Entrar na Celebração</button>
                </form>
            </div>
        </div>
    `;
}
