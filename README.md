# Entre velinhas e chaves! 🎂🔑 — Alany e Daniel

Site de **Aniversário + Chá de Casa Nova** com confirmação de presença (RSVP), lista de mimos simbólicos e painel administrativo dos anfitriões.

- **Data:** 09 de janeiro de 2027 (sábado)
- **Horário:** 18h30
- **Local:** Restaurante Camarões (Natal/RN)

## Arquitetura

A aplicação é um monólito em duas camadas servidas pelo mesmo domínio/origem, sem mudanças de infraestrutura em relação ao projeto original:

| Camada | Onde vive | O que é |
|---|---|---|
| **SPA (frontend)** | Raiz do repositório (`index.html`, `js/`, `css/`) | SPA em JavaScript puro (ES Modules, sem build). Roteamento por `history.pushState` em `js/app.js`; paleta verde sálvia em `css/style.css`. |
| **API (backend)** | `laravel_core/` | Laravel 11 + Sanctum (sessão via cookie), autenticação por **login e senha**, MySQL. |

O `.htaccess` da raiz encaminha `/api/*` e `/sanctum/*` para `index.php` (Laravel) e qualquer outra URL para `index.html` (SPA). O document root é a **raiz do repositório**.

### Persistência e autenticação

Todos os dados ficam no **MySQL** (tabelas `users`, `presencas`, `presentes`, `locais`, `mensagens`, `pix_configs`, `sessions`). Não há Firebase, Supabase ou JSON.

- O login usa `username` + `password` (hash bcrypt) e sessão cookie via Sanctum (`auth:sanctum`).
- A role administrativa dos anfitriões continua sendo `'noivos'` **internamente** (compatibilidade com `CheckNoivosRole` e `bootstrap/app.php`), exibida na interface como **Anfitriões**.
- Convidados têm role `'convidado'`: acessam RSVP, local e lista de mimos; não acessam o painel.

## Subindo localmente com Docker Compose

Pré-requisitos: Docker Engine 24+ e Docker Compose v2.20+. Portas livres: **80** (site) e **3307** (MySQL).

```bash
docker compose up -d --build
# Primeira vez (ou para repopular os mimos/convidados de exemplo):
docker compose exec web php artisan db:seed --force
```

Acesse: **http://localhost** · phpMyAdmin opcional: `docker compose --profile tools up -d` → http://localhost:8081 (`celebracao` / `celebracao`).

> `APP_KEY` já está definida no `docker-compose.yml`; não é necessário criar `laravel_core/.env` para o ambiente local.

### Credenciais de demonstração (após `db:seed`)

| Perfil | Login | Senha |
|---|---|---|
| Anfitriões (admin) | `alany` | `CasaNova2027` |
| Convidado de teste | `convidado` | `Celebracao2027` |

> **Antes de publicar:** altere essas senhas (no painel: aba *Lista de Convidados* → editar o anfitrião; ou via banco) e cadastre os convidados reais com login e senha individuais. O `db:seed` usa `firstOrCreate` e não duplica dados.

## Funcionalidades

### Convidado (após login)
- **Confirmar Presença (RSVP):** confirma ou recusa presença para o jantar no Restaurante Camarões; exibe o status atual (`Confirmado`, `Pendente`, `Não comparecerá`) e observações/restrições alimentares.
- **Lista de Mimos:** exibe nome, valor e status (`Disponível` / `Reservado`). Um mimo disponível pode ser reservado por um único convidado; o sistema registra automaticamente o nome de quem reservou e bloqueia novas reservas do mesmo item. Se configurado PIX, oferece copia-e-cola opcional para contribuição.
- **Local:** data `09/01/2027`, horário `18h30`, Restaurante Camarões, botão **Abrir no Mapa** e mapa incorporado.

### Painel dos Anfitriões (`/dashboard`)
Abas **Resumo**, **Lista de Convidados** e **Lista de Mimos**:
- **Convidados:** cadastrar (nome, login, senha), editar, excluir e visualizar status de RSVP.
- **Mimos:** cadastrar/editar (nome, valor R$, descrição e imagem/ícone opcionais), visualizar status da reserva e quem reservou, confirmar/desmarcar recebimento (com data do registro), liberar reserva e excluir mimo.
- **Configuração PIX (opcional):** chave, nome do recebedor e cidade; sem chave configurada, o botão PIX não aparece para os convidados.

Rotas principais: `/`, `/login`, `/confirmar-presenca`, `/lista-de-mimos`, `/local`, `/dashboard`, `/gerenciar-convidados`, `/painel-mimos` (mantidas aliases `/lista-de-presentes` e `/painel-presentes`).

## Configuração para publicação

1. **`.env` de produção (InfinityFree/hosting):** manter as credenciais do MySQL de produção, `APP_URL` com o domínio real, `SANCTUM_STATEFUL_DOMAINS` incluindo o domínio (com porta, se houver), `SESSION_DOMAIN`, `APP_KEY` válida e `APP_DEBUG=false`. **Não** use as credenciais do `docker-compose.yml` em produção.
2. **Migrations:** executar `php artisan migrate --force` no servidor (ou pelo botão *Migrar Banco* do painel). A migration `2027_01_01_000001_adaptar_celebracao_velinhas_e_chaves` adapta o banco antigo e adiciona `recebido_em`.
3. **Dados:** rodar `php artisan db:seed --force` uma vez para criar a conta de anfitrião, o local e os mimos iniciais; depois ajustar/excluir os mimos e convidados de exemplo no painel.
4. **Mapa:** o botão *Abrir no Mapa* usa uma busca por “Restaurante Camarões Natal RN”. Se souber a unidade exata, substitua `MAPA_CAMAROES` em `js/views/home.js` e `js/views/local.js` (e o `mapa_iframe` em `LocalSeeder.php` / registro `locais` do banco).
5. **PIX:** se quiser contribuições via PIX, preencha a chave real no painel (*Lista de Mimos → Configuração opcional do PIX*). Nenhuma chave fictícia é semeada.

## Comandos úteis

```bash
docker compose ps                    # status dos serviços
docker compose logs -f web           # logs do Apache/PHP
docker compose logs migrate          # resultado das migrations
docker compose exec web php artisan db:seed --force
docker compose exec web php artisan migrate:fresh --seed  # zera e repopula o banco local
docker compose down                  # para os containers (dados preservados)
docker compose down -v               # para e apaga o volume do banco (destrutivo!)
```
