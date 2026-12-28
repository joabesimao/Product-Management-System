# Product Management System

API REST desenvolvida com Node.js + NestJS + TypeScript, seguindo Clean Architecture, utilizando Prisma ORM com PostgreSQL, autenticação com JWT, criptografia com bcrypt e validação de dados com Zod.

Projeto focado em boas práticas de arquitetura, separação de responsabilidades e escalabilidade.

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](https://opensource.org/licenses/MIT)

## Resumo

- [Requisitos](#Requisitos)
- [Instalação](#Instalação)
- [Testes](#Testes)
- [Arquitetura](##Arquitetura)
- [Banco de Dados](#BancodeDados)
- [Tecnologias](#Tecnologias)

---

## Requisitos

- [NodeJs](https://nodejs.org/en/download/current)
- Editor de Texto (e.g [VsCode](http://code.visualstudio.com/download))
- [Git](https://git-scm.com/install/windows)

## ▶️ Instalação

```bash
git clone https://github.com/joabesimao/Product-Management-System.git
npm install
```

Requer também [Docker](https://docs.docker.com/get-docker/) com Docker Compose.

#### ⚙️ Variáveis de ambiente

Copie o modelo e troque o `JWT_SECRET` por um valor aleatório (ex.: `openssl rand -hex 32`):

```bash
cp .env.example .env
```

O Postgres local roda na porta `5433` para não conflitar com outro Postgres na `5432`.

### Banco de dados

```bash
npm run db:up
npm run db:migrate
```

| Script                | O que faz                                  |
| --------------------- | ------------------------------------------ |
| `npm run db:up`       | Sobe o Postgres no Docker                  |
| `npm run db:down`     | Para os containers (os dados ficam salvos) |
| `npm run db:migrate`  | Cria/aplica migrações em desenvolvimento   |
| `npm run db:deploy`   | Aplica migrações existentes (produção)     |
| `npm run db:generate` | Gera o Prisma Client                       |
| `npm run db:studio`   | Abre o Prisma Studio                       |

### Primeiro administrador

O cadastro pela API sempre cria contas `CUSTOMER`, e só um `ADMIN` altera produtos. Com o banco migrado, crie o administrador pelo terminal (senha de no mínimo 12 caracteres; `ADMIN_NAME` é opcional):

```bash
npm run build
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL=admin@exemplo.com npm run admin:create
unset ADMIN_PASSWORD
```

Com a API em container, troque o `npm run build` e o `npm run admin:create` por:

```bash
docker compose exec -e ADMIN_EMAIL=admin@exemplo.com -e ADMIN_PASSWORD api npm run admin:create
```

O `read` evita que a senha fique no histórico do terminal. Se o e-mail já tiver conta, o comando falha sem alterar nada.

### Rodando o projeto

```bash
npm run start:dev
```

Ou tudo em containers (API + banco), na porta `3000`:

```bash
docker compose --profile app up -d --build
```

## Testes

Para rodar os testes do projeto, execute os seguintes comandos:

**Unit Tests**

```bash
$ npm run test:unit
```

or

```bash
$ yarn test:unit
```

**Testes de integração**

Precisam do Postgres no ar (`npm run db:up`). Usam um banco próprio, `emarket_test`, criado na primeira execução e
esvaziado a cada teste. Para usar outro, defina `TEST_DATABASE_URL`; o nome do banco precisa terminar em `_test`.

```bash
npm run test:integration
```

**Lint**

```bash
$ npm run lint
```

or

```bash
$ yarn lint
```

**Style Check**

```bash
npm run style:check
npm run style:fix
yarn style:check
yarn style:fix
```

**All Tests**

```bash
npm test
```

or

```bash
yarn test
```

### Servidor padrão

```bash
http://localhost:3000

```

## Arquitetura

O projeto segue os princípios da **Clean Architecture**, organizado por funcionalidade:

```
src/
├── modules/
│   ├── auth/ # Cadastro, login e guard que valida o token
│   ├── cart/ # Carrinho de compras de cada conta
│   ├── orders/ # Pedidos feitos a partir do carrinho
│   └── products/ # Catálogo de produtos
├── infra/ # Configuração, Prisma e módulos de infraestrutura
├── shared/ # Decorators, erros, filtros, pipes e constantes comuns
└── main.ts # Bootstrap da aplicação
```

### 📌 Camadas de cada módulo

- **domain**: modelos e contratos (classes abstratas), sem depender das outras camadas
- **application**: casos de uso, que dependem dos contratos do domínio
- **http**: controllers do Nest e schemas de validação
- **infra**: implementações dos contratos (Prisma, bcrypt)

## 🔐 Autenticação

- Cadastro de usuário (**signup**)
- Login (**login**)
- Autenticação via **JWT**, no cabeçalho `Authorization: Bearer <token>`

Toda rota exige token, exceto as marcadas com `@Public()`: cadastro, login e leitura de produtos.

### Papéis

| Papel      | Permissões                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `CUSTOMER` | Padrão de todo cadastro; não altera produtos                                                                              |
| `ADMIN`    | Também vê produtos inativos e os pedidos de todas as contas, cria, atualiza e remove produtos e muda o status dos pedidos |

Rotas restritas usam `@Roles([Role.ADMIN])` e respondem `403` para outros papéis. O papel vai no token, que vale 1 hora: tokens já emitidos mantêm o papel antigo até expirar.

### Rotas

| Método | Rota           | Descrição   |
| ------ | -------------- | ----------- |
| POST   | `/auth/signup` | Criar conta |
| POST   | `/auth/login`  | Autenticar  |

### Limite de tentativas

| Rota           | Limite                                                     |
| -------------- | ---------------------------------------------------------- |
| `/auth/login`  | 10 por e-mail e IP a cada 15 minutos; 30 por IP por minuto |
| `/auth/signup` | 30 por IP por minuto                                       |

Os limites contam separadamente em cada rota, e logins bem-sucedidos também contam. Acima do limite, a API responde `429` com o cabeçalho `Retry-After` (em segundos), e o bloqueio dura a janela inteira a partir da tentativa excedente.

A contagem fica na memória do processo: reiniciar a API zera os limites, e rodar várias instâncias exige um armazenamento compartilhado, como Redis.

**Em produção atrás de um proxy ou balanceador, defina `TRUST_PROXY`** com o número exato de proxies na frente da API. Com um valor menor, todos os clientes parecem ter o mesmo IP: dividem o mesmo limite, e qualquer pessoa consegue bloquear o login de outra. Com um valor maior, o cliente consegue forjar o IP e escapar do limite.

## 📦 Produtos

CRUD completo de produtos.

### Rotas

| Método | Rota                   | Acesso  | Descrição                             |
| ------ | ---------------------- | ------- | ------------------------------------- |
| GET    | `/products`            | Público | Listar produtos ativos                |
| GET    | `/products/categories` | Público | Listar categorias dos produtos ativos |
| GET    | `/products/:id`        | Público | Buscar produto ativo                  |
| GET    | `/admin/products`      | `ADMIN` | Listar produtos, ativos e inativos    |
| GET    | `/admin/products/:id`  | `ADMIN` | Buscar produto, ativo ou inativo      |
| POST   | `/products`            | `ADMIN` | Criar produto                         |
| PUT    | `/products/:id`        | `ADMIN` | Atualizar produto                     |
| DELETE | `/products/:id`        | `ADMIN` | Remover produto                       |

Um produto está inativo quando `status` é `false`. Nas rotas públicas ele não aparece na lista, e a busca por id responde `404`, como se não existisse.

O `DELETE` responde `204`, sem corpo; se o produto não existir, responde `404`.

### Paginação, filtros e ordenação

`GET /products` e `GET /admin/products` devolvem uma página por vez, por padrão em ordem de `id`:

| Parâmetro | Padrão | Regra                 |
| --------- | ------ | --------------------- |
| `page`    | `1`    | Inteiro a partir de 1 |
| `limit`   | `20`   | Inteiro de 1 a 100    |

```json
{ "items": [], "total": 57, "page": 1, "limit": 20 }
```

Os filtros são opcionais e podem ser combinados:

| Parâmetro  | Regra                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `category` | Categoria exata, diferenciando maiúsculas                                                                                             |
| `search`   | Todas as palavras precisam aparecer no nome, na categoria ou na descrição, sem diferenciar maiúsculas nem acentos; até 100 caracteres |
| `minPrice` | Preço mínimo, a partir de `0`, com até 2 casas decimais (ponto) e no máximo `99999999.99`                                             |
| `maxPrice` | Preço máximo, com as mesmas regras de `minPrice`; menor que `minPrice` devolve lista vazia                                            |
| `inStock`  | `true` devolve só produtos com estoque; `false` não filtra                                                                            |
| `sort`     | `newest` (mais recentes), `price_asc` (menor preço), `price_desc` (maior preço) ou `name_asc` (nome, de A a Z)                        |

Exemplo: `GET /products?category=Food&search=coffee&sort=price_asc`

`total` é a quantidade de produtos que atendem aos filtros, em todas as páginas. Uma página além da última responde `200` com `items` vazio; um valor inválido ou vazio (ex.: `?search=`) responde `400`, então omita o parâmetro que não for usar.

### Categorias

`GET /products/categories` devolve as categorias dos produtos ativos, em ordem alfabética, com a quantidade de produtos e o menor preço de cada uma:

```json
[{ "name": "Food", "total": 12, "minPrice": 4.5 }]
```

Aceita `search`, `minPrice`, `maxPrice` e `inStock`, com as mesmas regras da lista de produtos.

## 🛒 Carrinho

Cada conta tem um carrinho, guardado no banco. Todas as rotas exigem token e só acessam o carrinho da própria conta.

| Método | Rota                     | Descrição                                    |
| ------ | ------------------------ | -------------------------------------------- |
| GET    | `/cart`                  | Ver o carrinho                               |
| PUT    | `/cart/items/:productId` | Adicionar o produto ou trocar sua quantidade |
| DELETE | `/cart/items/:productId` | Remover o produto do carrinho (`204`)        |

O `PUT` recebe `{ "quantity": 2 }`, um inteiro de 1 a 999 que **substitui** a quantidade anterior, e responde com o carrinho atualizado:

```json
{
  "items": [
    {
      "productId": 1,
      "name": "Café",
      "price": 19.9,
      "stock": 8,
      "quantity": 2,
      "subtotal": 39.8,
      "available": true
    }
  ],
  "total": 39.8
}
```

- Produto inexistente ou inativo responde `404`; quantidade acima do estoque, `409`.
- Remover um produto que não está no carrinho responde `404`.
- O carrinho **não reserva estoque** e mostra sempre o preço atual do produto.
- `available` fica `false` quando o produto é desativado ou o estoque deixa de cobrir a quantidade. O item continua no carrinho e no `total`.
- Um produto excluído do catálogo sai dos carrinhos.

## 📋 Pedidos

| Método | Rota                       | Acesso       | Descrição                                |
| ------ | -------------------------- | ------------ | ---------------------------------------- |
| POST   | `/orders`                  | Conta logada | Transformar o carrinho em pedido (`201`) |
| GET    | `/orders`                  | Conta logada | Listar os próprios pedidos               |
| GET    | `/orders/:id`              | Conta logada | Buscar um pedido próprio                 |
| POST   | `/orders/:id/cancel`       | Conta logada | Cancelar um pedido próprio               |
| GET    | `/admin/orders`            | `ADMIN`      | Listar os pedidos de todas as contas     |
| GET    | `/admin/orders/:id`        | `ADMIN`      | Buscar qualquer pedido                   |
| PATCH  | `/admin/orders/:id/status` | `ADMIN`      | Mudar o status de um pedido              |

O `POST` não recebe corpo: os itens vêm do carrinho, e os preços, do catálogo.

```json
{
  "id": 1,
  "status": "PENDING",
  "items": [
    {
      "productId": 1,
      "name": "Café",
      "price": 19.9,
      "quantity": 2,
      "subtotal": 39.8
    }
  ],
  "total": 39.8,
  "createdAt": "2026-12-27T18:00:00.000Z"
}
```

- Criar o pedido, baixar o estoque e esvaziar o carrinho acontecem em uma única transação: se algo falhar, nada muda.
- Se algum item estiver indisponível, responde `409` (`UnavailableItemsError`); consulte `available` em `GET /cart` para saber qual. Carrinho vazio também responde `409` (`EmptyCartError`).
- O pedido guarda o nome e o preço do momento da compra. Se o produto for excluído depois, o item continua no pedido, com `productId` nulo.
- O pagamento ainda não é integrado: todo pedido começa como `PENDING`, e um administrador o marca como `PAID`.
- As listas vêm do pedido mais recente para o mais antigo, com `page` e `limit` como na lista de produtos, e aceitam o filtro `status` (`PENDING`, `PAID`, `SHIPPED`, `DELIVERED` ou `CANCELLED`).
- Em `/orders/:id`, um pedido de outra conta responde `404`, como se não existisse.
- As rotas de administrador incluem `customer`, com `id`, `name` e `email` de quem comprou.

### Status e cancelamento

O pedido segue `PENDING → PAID → SHIPPED → DELIVERED`, sem pular nem voltar etapas. O administrador envia o próximo status no `PATCH`, por exemplo `{ "status": "PAID" }`.

| Quem cancela | Status em que pode cancelar | Como                                    |
| ------------ | --------------------------- | --------------------------------------- |
| Cliente      | `PENDING`                   | `POST /orders/:id/cancel`, sem corpo    |
| `ADMIN`      | `PENDING` ou `PAID`         | `PATCH` com `{ "status": "CANCELLED" }` |

Cancelar devolve as unidades ao estoque dos produtos que ainda existem. Cancelar um pedido `PAID` não estorna pagamento, que ainda não é integrado. Uma mudança não permitida responde `409` (`InvalidOrderStatusError`), inclusive cancelar de novo.

## 🧪 Validação

A validação dos dados é feita com **Zod**, pelo `ZodValidationPipe` (`src/shared/pipes`) e pelos schemas na pasta `http` de cada módulo (`src/modules/*/http`).

Exemplo:

- Email obrigatório
- Senha mínima
- Campos desconhecidos removidos
- Tipos do corpo não são convertidos (ex.: `"10"` não vira `10`); `page` e `limit`, que chegam como texto na URL, viram números
- `price` maior que zero, com até 2 casas decimais e no máximo `99999999.99`

## 🗄️ Banco de Dados

### Prisma

- ORM responsável pela comunicação com o PostgreSQL
- Migrations versionadas
- Prisma Client gerado automaticamente

---

## Exemplos de Utilização da API:

Para fins de validação, seguem CURLs de exemplo de utilização dos endpoints da API.
Copie e cole o CURL no seu client preferido e.g. [Insomnia](https://insomnia.rest/download), [Postman](https://www.postman.com/downloads/).

### Login Usuario:

```javascript
curl --location 'http://localhost:3000/auth/login' \
--header 'Content-Type: application/json' \
--data-raw '{
"email":"exemplo@email.com",
"password": "12345678"
}'
```

Obs: criar, atualizar e remover produtos exige uma conta `ADMIN`. Após o login, envie o valor do campo `accessToken` no cabeçalho `Authorization: Bearer <token>`. A leitura de produtos ativos é pública.

### Listar produtos:

```javascript
curl --request GET \
 --url 'http://localhost:3000/products?page=1&limit=20' \
 --header 'User-Agent: insomnia/12.3.0'
```

### Buscar um produto por id :

```javascript
curl --request GET \
 --url http://localhost:3000/products \:id
--header 'User-Agent: insomnia/12.3.0'
```

### Criar um produto:

```javascript
curl --location 'http://localhost:3000/products/' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer <token>' \
--data '{
"name": "produto",
"description": "novo produto",
"price": 19.9,
"stock": 10,
"category":"eletronicos",
"status": true
}'
```

### Atualizar um produto:

```javascript
curl --location --request PUT 'http://localhost:3000/products/1' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer <token>' \
--data '{
"name": "produto 2",
"description": "novo produto",
"price": 19.9,
"stock": 10,
"category":"eletronicos",
"status": true
}'
```

### Deletar um produto:

```javascript
curl --request DELETE \
  --url http://localhost:3000/products/1 \
  --header 'Content-Type: application/json' \
  --header 'Authorization: Bearer <token>'
```

### Cadastrar um Usuario:

```javascript
curl --location 'http://localhost:3000/auth/signup' \
--header 'Content-Type: application/json' \
--data-raw '{
"name": "user",
"email":"exemplo@email.com",
"password": "12345678"
}'
```

---

## Autor

- [@JoabeSimao](https://github.com/joabesimao)

## Tecnologias

Neste projeto foram usadas as seguintes tecnologias

- Node.js

- NestJS

- TypeScript

- Prisma ORM

- PostgreSQL

- JWT (@nestjs/jwt)

- bcrypt

- Zod (validação)

![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white) ![Jest](https://img.shields.io/badge/-jest-%23C21325?style=for-the-badge&logo=jest&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-4B3263?style=for-the-badge&logo=eslint&logoColor=white) ![Visual Studio Code](https://img.shields.io/badge/VisualStudioCode-0078d7.svg?style=for-the-badge&logo=visual-studio-code&logoColor=white)

- [Node.js](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/)- editor de texto com os plugins instalados: - [DotENV](https://github.com/mikestead/vscode-dotenv), [ESLint](https://github.com/Microsoft/vscode-eslint), [GitLens](https://github.com/eamodio/vscode-gitlens) e [vscode-icons](https://github.com/vscode-icons/vscode-icons).
- [Jest](https://jestjs.io/) - Javascript Test Framework.
- [ESLint](https://github.com/eslint/eslint) - ESLint para padronização.
- [Prettier](https://prettier.io/) - para formatação.
