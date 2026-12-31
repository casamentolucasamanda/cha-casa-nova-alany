import HomeView from './views/home.js';
import LoginView from './views/login.js';
import PresencaView from './views/presenca.js';
import PresentesView from './views/presentes.js';
import LocalView from './views/local.js';
import DashboardView from './views/dashboard.js';
import PresentesNoivosView from './views/presentesNoivos.js';
import ConvidadosView from './views/convidados.js';
import { API } from './api.js';

const routes = {
    '/': HomeView,
    '/login': LoginView,
    '/confirmar-presenca': PresencaView,
    '/lista-de-mimos': PresentesView,
    '/lista-de-presentes': PresentesView, // compatibilidade com links antigos
    '/local': LocalView,
    '/dashboard': DashboardView,
    '/painel-mimos': PresentesNoivosView,
    '/painel-presentes': PresentesNoivosView, // compatibilidade com links antigos
    '/gerenciar-convidados': ConvidadosView
};

function isAuthenticated() {
    return localStorage.getItem('is_logged') === 'true';
}

// Iniciais do nome para o avatar (ex.: "Alany e Daniel" -> "AD")
function getInitials(nome) {
    if (!nome) return '?';
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length >= 2) {
        return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    }
    return (partes[0] || '?').slice(0, 2).toUpperCase();
}

// Atualiza dinamicamente a navbar baseada no estado de autenticação
function atualizarMenu() {
    const loginBtnContainer = document.getElementById('nav-login-container');
    const anfitrioesContainer = document.getElementById('nav-anfitrioes-container');
    const autenticado = isAuthenticated();
    // A role 'noivos' é mantida internamente como papel administrativo.
    const isAnfitriao = autenticado && localStorage.getItem('user_role') === 'noivos';

    if (anfitrioesContainer) {
        anfitrioesContainer.innerHTML = isAnfitriao
            ? `
            <div class="dropdown">
                <a class="nav-link py-2 px-3 fw-semibold text-nowrap dropdown-toggle" href="#" data-bs-toggle="dropdown" role="button" aria-expanded="false">Painel</a>
                <ul class="dropdown-menu dropdown-menu-end">
                    <li><a class="dropdown-item" href="/dashboard" data-link>Resumo do Painel</a></li>
                    <li><a class="dropdown-item" href="/gerenciar-convidados" data-link>Lista de Convidados</a></li>
                    <li><a class="dropdown-item" href="/painel-mimos" data-link>Lista de Mimos</a></li>
                </ul>
            </div>`
            : '';
    }

    if (!loginBtnContainer) return;

    if (autenticado) {
        const nome = localStorage.getItem('user_name') || 'Convidado';
        loginBtnContainer.innerHTML = `
            <div class="dropdown">
                <a class="nav-link py-2 px-2 d-flex align-items-center gap-2 text-nowrap" href="#" data-bs-toggle="dropdown" role="button" aria-expanded="false" title="${nome}">
                    <span class="avatar-celebracao">${getInitials(nome)}</span>
                    <span class="fw-semibold small">${nome}</span>
                </a>
                <ul class="dropdown-menu dropdown-menu-end">
                    <li><span class="dropdown-item-text small text-muted">Logado como ${nome}</span></li>
                    <li><hr class="dropdown-divider"></li>
                    <li><button class="dropdown-item text-danger" id="btn-logout">Sair</button></li>
                </ul>
            </div>`;
    } else {
        loginBtnContainer.innerHTML = `
            <a class="btn btn-celebracao px-4 text-nowrap ms-lg-2" href="/login" data-link>Entrar</a>`;
    }
}

let sessaoVerificada = false;

const router = async () => {
    const path = window.location.pathname;
    const rotasProtegidas = [
        '/confirmar-presenca', '/lista-de-mimos', '/lista-de-presentes', '/local',
        '/dashboard', '/painel-mimos', '/painel-presentes', '/gerenciar-convidados'
    ];

    if (!sessaoVerificada && (isAuthenticated() || rotasProtegidas.includes(path))) {
        try {
            const dataMe = await API.getMe();
            if (dataMe && dataMe.usuario) {
                localStorage.setItem('is_logged', 'true');
                localStorage.setItem('user_role', dataMe.usuario.role);
                localStorage.setItem('user_name', dataMe.usuario.name);
            }
            sessaoVerificada = true;
        } catch (e) {
            sessaoVerificada = true;
            if (rotasProtegidas.includes(path)) {
                sessionStorage.setItem('redirect_after_login', path);
                window.history.pushState({}, '', '/login');
                const loginView = routes['/login'];
                document.getElementById('app').innerHTML = await loginView();
                atualizarMenu();
                return;
            }
        }
    }

    if (rotasProtegidas.includes(path) && !isAuthenticated()) {
        sessionStorage.setItem('redirect_after_login', path);
        window.history.pushState({}, '', '/login');
        const loginView = routes['/login'];
        document.getElementById('app').innerHTML = await loginView();
        atualizarMenu();
        return;
    }

    // Painel e gestão são exclusivos dos anfitriões (role administrativa 'noivos')
    const rotasAdmin = ['/dashboard', '/painel-mimos', '/painel-presentes', '/gerenciar-convidados'];
    if (rotasAdmin.includes(path) && localStorage.getItem('user_role') !== 'noivos') {
        window.history.pushState({}, '', '/');
        const homeView = routes['/'];
        document.getElementById('app').innerHTML = await homeView();
        atualizarMenu();
        return;
    }

    const view = routes[path] || (() => '<h2 class="text-center mt-5">Página não encontrada</h2>');
    const htmlContent = await view();
    document.getElementById('app').innerHTML = htmlContent;
    atualizarMenu();
};

function fecharDropdowns() {
    document.querySelectorAll('.dropdown-menu.show').forEach(menu => {
        menu.classList.remove('show');
        const toggle = menu.previousElementSibling;
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
}

function fecharNavbar() {
    const navbar = document.getElementById('navbarNav');
    if (navbar && navbar.classList.contains('show')) {
        const toggler = document.querySelector('.navbar-toggler');
        if (toggler) toggler.click();
    }
}

document.addEventListener('click', async e => {
    const link = e.target.closest('[data-link]');
    if (link) {
        e.preventDefault();
        fecharDropdowns();
        fecharNavbar();
        window.history.pushState({}, '', link.href);
        router();
        return;
    }

    if (!e.target.closest('.navbar')) {
        fecharDropdowns();
        fecharNavbar();
    } else if (!e.target.closest('.dropdown')) {
        fecharDropdowns();
    }

    if (e.target.id === 'btn-logout') {
        try {
            await API.logout();
            window.history.pushState({}, '', '/');
            router();
        } catch (err) {
            localStorage.removeItem('is_logged');
            localStorage.removeItem('user_role');
            localStorage.removeItem('user_name');
            window.history.pushState({}, '', '/login');
            router();
        }
    }
});

window.addEventListener('popstate', router);
document.addEventListener('DOMContentLoaded', router);
