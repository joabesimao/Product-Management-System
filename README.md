# Product Management System

API REST de uma loja virtual: catálogo de produtos, contas com papéis, carrinho e pedidos com baixa de estoque. Feita com NestJS, TypeScript, Prisma e PostgreSQL, em Clean Architecture organizada por funcionalidade.

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](https://opensource.org/licenses/MIT)

## Sumário

- [Visão geral](#visão-geral)
- [Como rodar](#como-rodar)
- [Scripts](#scripts)
- [Testes](#testes)
- [Arquitetura](#arquitetura)
- [Decisões técnicas](#decisões-técnicas)
- [API](#api)
- [Exemplo de uso](#exemplo-de-uso)
- [Produção](#produção)
- [Autor](#autor)

## Visão geral

**O que a API faz**

- **Catálogo público**, com paginação, busca sem acentos, filtros, ordenação e categorias.
- **Fotos dos produtos**, com até 5 por produto, convertidas para WebP em dois tamanhos.
- **Contas** com login por JWT, papéis de cliente e administrador e limite de tentativas.
- **Carrinho** por conta, guardado no banco.
- **Pedidos** criados a partir do carrinho, com baixa de estoque segura em compras simultâneas, acompanhamento de status e cancelamento.

**O que ainda não faz**

- Pagamento real: um administrador marca o pedido como pago.
- Endereço de entrega e frete.
- Carrinho para visitante sem conta.

**Tecnologias**

| Tecnologia               | Uso                                 |
| ------------------------ | ----------------------------------- |
| NestJS 11 e TypeScript   | Aplicação                           |
| PostgreSQL 17 e Prisma 6 | Banco, migrações e acesso aos dados |
| Zod                      | Validação das entradas e do `.env`  |
| sharp                    | Processamento das fotos             |
| JWT e bcrypt             | Autenticação e hash de senhas       |
| Jest e Supertest         | Testes unitários e de integração    |
| Docker e GitHub Actions  | Ambiente local, imagem e CI         |

## Como rodar

### Requisitos

- [Node.js](https://nodejs.org/) 22.22.1 ou superior
- [Docker](https://docs.docker.com/get-docker/) com Docker Compose

### Instalação

```bash
git clone https://github.com/joabesimao/Product-Management-System.git
cd Product-Management-System
npm install
cp .env.example .env
```

No `.env`, troque o `JWT_SECRET` por um valor aleatório, como o gerado por `openssl rand -hex 32`. Depois, suba o banco, aplique as migrações e inicie a API:

```bash
npm run db:up
npm run db:migrate
npm run start:dev
```

A API responde em `http://localhost:3000`. O banco começa vazio: use os [produtos de exemplo](#produtos-de-exemplo) ou [crie um administrador](#primeiro-administrador) para cadastrar os seus.

### Variáveis de ambiente

A API confere as variáveis ao iniciar e não sobe se alguma for inválida.

| Variável                 | Obrigatória | Padrão        | Descrição                                                                                           |
| ------------------------ | ----------- | ------------- | --------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`           | Sim         |               | Conexão com o PostgreSQL                                                                            |
| `JWT_SECRET`             | Sim         |               | Chave que assina os tokens, com no mínimo 32 caracteres                                             |
| `NODE_ENV`               | Não         | `development` | `development`, `test` ou `production`                                                               |
| `PORT`                   | Não         | `3000`        | Porta da API                                                                                        |
| `TRUST_PROXY`            | Não         | `0`           | Número de proxies na frente da API; veja [Produção](#produção)                                      |
| `IMAGE_STORAGE`          | Não         | `local`       | Onde ficam as fotos: `local` (disco) ou `database` (PostgreSQL); veja [Produção](#produção)         |
| `IMAGES_DIR`             | Não         | `./uploads`   | Pasta das fotos, criada ao iniciar; veja [Fotos](#fotos)                                            |
| `RATE_LIMIT_PER_MINUTE`  | Não         | `300`         | Requisições por minuto que cada IP pode fazer; veja [Limite de requisições](#limite-de-requisições) |
| `ORDER_EXPIRATION_HOURS` | Não         | `24`          | Horas até um pedido não pago ser cancelado; aceita frações, como `0.5`                              |

As variáveis `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e `POSTGRES_PORT` configuram só o banco do Docker Compose. Ele usa a porta `5433` para não conflitar com outro Postgres na `5432`, e só aceita conexões da própria máquina. Se mudar alguma, ajuste também a `DATABASE_URL`.

### Primeiro administrador

O cadastro pela API sempre cria contas `CUSTOMER`, e só um `ADMIN` altera produtos. Com o banco migrado, crie o administrador pelo terminal:

```bash
npm run build
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL=admin@exemplo.com npm run admin:create
unset ADMIN_PASSWORD
```

O `read` espera você digitar a senha, de no mínimo 12 caracteres, sem deixá-la no histórico do terminal. `ADMIN_NAME` é opcional. Se o e-mail já tiver conta, o comando falha sem alterar nada.

### Produtos de exemplo

Com o banco migrado, cadastre 47 produtos de marcas conhecidas, com fotos:

```bash
npm run db:seed
```

- Precisa de internet: as fotos são baixadas do [DummyJSON](https://dummyjson.com/) e não ficam no repositório.
- Pode ser repetido: produtos com o mesmo nome são mantidos como estão. Se um download falhar, rode de novo para continuar.
- Os preços são estimativas e os estoques são fictícios. Com `NODE_ENV=production`, o comando não roda.

### Tudo em containers

Para rodar a API e o banco no Docker, com o `.env` já preenchido:

```bash
docker compose --profile app up -d --build
```

As migrações são aplicadas quando o container inicia, e as fotos ficam no volume `uploads`. Para criar o administrador, dispense o `npm run build` e troque o `npm run admin:create` por:

```bash
docker compose exec -e ADMIN_EMAIL=admin@exemplo.com -e ADMIN_PASSWORD api npm run admin:create
```

## Scripts

| Script                     | O que faz                                                  |
| -------------------------- | ---------------------------------------------------------- |
| `npm run start:dev`        | Inicia a API e reinicia a cada mudança                     |
| `npm run build`            | Compila para `dist/`                                       |
| `npm run start:prod`       | Inicia a versão compilada                                  |
| `npm run admin:create`     | Cria um administrador (exige o build)                      |
| `npm test`                 | Testes unitários                                           |
| `npm run test:cov`         | Testes unitários com cobertura                             |
| `npm run test:integration` | Testes de integração (exige o banco no ar)                 |
| `npm run typecheck`        | Confere os tipos                                           |
| `npm run lint:check`       | Confere lint e formatação                                  |
| `npm run lint`             | Corrige lint e formatação                                  |
| `npm run db:up`            | Sobe o Postgres no Docker                                  |
| `npm run db:down`          | Remove os containers; os dados ficam salvos no volume      |
| `npm run db:migrate`       | Cria e aplica migrações em desenvolvimento                 |
| `npm run db:deploy`        | Aplica as migrações existentes, sem criar novas (produção) |
| `npm run db:generate`      | Gera o Prisma Client                                       |
| `npm run db:seed`          | Cadastra os produtos de exemplo                            |
| `npm run db:studio`        | Abre o Prisma Studio                                       |

## Testes

```bash
npm test
npm run db:up
npm run test:integration
```

- **Unitários:** ficam ao lado do código, em `src/**/*.spec.ts`, e não precisam de banco.
- **Integração:** ficam em `test/` e usam um Postgres real. Cobrem o catálogo e o fluxo de compra por HTTP e, direto nos repositórios, compras, pagamentos, cancelamentos e expirações simultâneos.

Os testes de integração usam um banco próprio, `emarket_test`, criado na primeira execução e **esvaziado a cada teste**. Para usar outro, defina `TEST_DATABASE_URL`; o nome do banco precisa terminar em `_test`.

O CI roda typecheck, lint, build e os dois tipos de teste em cada pull request. Localmente, os hooks do Git conferem o lint e a mensagem do commit ([Conventional Commits](https://www.conventionalcommits.org/pt-br/)) e, antes do push, os tipos e os testes unitários.

## Arquitetura

```
src/
├── modules/
│   ├── auth/       # Cadastro, login, papéis e proteção das rotas
│   ├── products/   # Catálogo
│   ├── cart/       # Carrinho de cada conta
│   ├── orders/     # Pedidos feitos a partir do carrinho
│   └── health/     # Verificação de saúde da API
├── infra/          # Variáveis de ambiente e Prisma
├── shared/         # Decorators, erros, filtros, paginação, pipes e validações comuns
├── seed/           # Produtos de exemplo
├── create-admin.ts # Comando que cria o administrador
├── seed-database.ts # Comando que cadastra os produtos de exemplo
└── main.ts         # Inicialização da API
prisma/             # Schema e migrações
test/               # Testes de integração
```

Cada módulo tem até cinco camadas:

| Camada        | Responsabilidade                                              |
| ------------- | ------------------------------------------------------------- |
| `domain`      | Modelos, regras e contratos com o mundo externo               |
| `application` | Casos de uso, que dependem dos contratos do domínio           |
| `http`        | Controllers e schemas de validação                            |
| `jobs`        | Tarefas periódicas, que chamam os casos de uso                |
| `infra`       | Implementações dos contratos, com Prisma, bcrypt, JWT e sharp |

Os contratos são classes abstratas, que servem ao mesmo tempo de tipo e de token de injeção do Nest. Assim, os casos de uso não conhecem o Prisma e são testados sem banco.

O lint recusa importações na direção errada:

- `domain` não depende de outra camada nem de bibliotecas.
- `application` depende só de `domain`.
- `http` e `jobs` dependem de `application` e `domain`, nunca da `infra` de um módulo.
- `infra` depende de `domain`. A `infra` de um módulo é privada: o que dois módulos usam fica em `src/infra`.
- `shared` e `src/infra` não dependem dos módulos.

Os arquivos `*.module.ts` ligam os contratos às implementações, por isso ficam fora dessas regras.

## Decisões técnicas

- **Estoque sem venda dupla.** O pedido é criado em uma transação que trava os produtos do carrinho antes de conferir o estoque. A trava segue sempre a ordem de `id`, o que evita que duas compras travem uma à outra (deadlock).
- **Estoque nunca negativo.** Além das travas, uma restrição `CHECK` no banco recusa qualquer gravação abaixo de zero.
- **Pedido como registro histórico.** Cada item guarda uma cópia do nome e do preço da compra. Alterar ou excluir o produto não muda pedidos antigos.
- **Status mudam de forma condicional.** A atualização só vale se o pedido ainda estiver no status esperado. Em um pagamento e um cancelamento simultâneos, só um vence, e o estoque volta uma única vez.
- **Um só desfecho por pedido.** Pagar, cancelar e expirar travam o pedido antes de mudar o status. Um pagamento que chega depois do cancelamento é estornado, e o pedido nunca é pago duas vezes.
- **Preço em `Decimal(10,2)`.** O banco guarda o valor exato, e as somas do carrinho são feitas em centavos, sem erro de arredondamento.
- **Rotas fechadas por padrão.** Toda rota exige token, a menos que use `@Public()`. Esquecer o decorator bloqueia o acesso em vez de expor a rota.
- **Papel dentro do token.** A API não carrega a conta a cada requisição. Em troca, uma mudança de papel só vale no próximo login.
- **Sair encerra a sessão na API.** Cada token tem um identificador, e sair grava esse identificador até o token vencer. Custa uma consulta por chave primária em cada requisição autenticada; os outros aparelhos da conta continuam conectados.
- **Login não revela contas.** E-mail inexistente e senha errada recebem a mesma resposta e passam pela mesma comparação de hash. O cadastro, porém, informa quando o e-mail já está em uso.
- **Busca sem acentos no banco.** Uma coluna gerada guarda o texto normalizado, com índice de trigramas (`pg_trgm`).

## API

A documentação interativa (Swagger) fica em `GET /docs`, com a especificação OpenAPI em `GET /docs/openapi.json`. Em produção: <https://loja-joabesimao-api.vercel.app/docs>.

### Convenções

- Corpo e resposta em JSON, exceto no envio e na entrega de fotos. As respostas trazem o dado diretamente, sem envelope.
- Rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`.
- Campos desconhecidos no corpo são ignorados.
- Tipos do corpo não são convertidos: `"10"` não vale como `10`.

#### Erros

```json
{
  "statusCode": 404,
  "error": "NotFoundError",
  "message": "Product not found"
}
```

Os erros de validação seguem o mesmo formato e acrescentam `errors`, com cada campo inválido:

```json
{
  "statusCode": 400,
  "error": "ValidationError",
  "message": "Validation failed",
  "errors": ["price: must have at most 2 decimal places"]
}
```

| Código | Quando acontece                                                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | Dados inválidos                                                                                                                                                               |
| `401`  | Token ausente, inválido, expirado ou de uma sessão encerrada; e-mail ou senha errados                                                                                         |
| `403`  | A conta não tem o papel exigido                                                                                                                                               |
| `404`  | O recurso não existe ou não pode ser visto por quem pediu                                                                                                                     |
| `409`  | E-mail em uso, estoque insuficiente ou alterado por outra operação, carrinho vazio, status incompatível, limite de fotos, ordem de fotos inválida ou pedidos não pagos demais |
| `413`  | Arquivo acima de 5 MB                                                                                                                                                         |
| `429`  | Requisições demais, ou tentativas demais no login ou no cadastro                                                                                                              |
| `500`  | Erro inesperado; o detalhe fica só no log da API                                                                                                                              |
| `503`  | Banco indisponível, só em `/health`                                                                                                                                           |

### Saúde

`GET /health` é público e confere a conexão com o banco. Responde `200` com `{ "status": "ok" }` ou `503` se o banco não responder.

### Autenticação

| Método | Rota           | Acesso    | Descrição                                          |
| ------ | -------------- | --------- | -------------------------------------------------- |
| POST   | `/auth/signup` | Público   | Criar conta (`201`)                                |
| POST   | `/auth/login`  | Público   | Entrar; devolve `{ "accessToken": "…" }`           |
| POST   | `/auth/logout` | Com token | Sair; encerra só a sessão do token enviado (`204`) |

| Campo      | Regra                                                                         |
| ---------- | ----------------------------------------------------------------------------- |
| `name`     | Só no cadastro, de 3 a 100 caracteres                                         |
| `email`    | E-mail válido de até 254 caracteres; maiúsculas e minúsculas são equivalentes |
| `password` | De 6 caracteres a 72 bytes no cadastro; letras com acento ocupam 2 bytes      |

#### Papéis

| Papel      | Permissões                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `CUSTOMER` | Padrão de todo cadastro; não altera produtos                                                                              |
| `ADMIN`    | Também vê produtos inativos e os pedidos de todas as contas, cria, atualiza e remove produtos e muda o status dos pedidos |

Rotas restritas usam `@Roles([Role.ADMIN])` e respondem `403` para outros papéis. O papel vai no token, que vale 1 hora: tokens já emitidos mantêm o papel antigo até expirar.

#### Limite de requisições

Cada IP pode fazer 300 requisições por minuto, somando todas as rotas. O valor muda em `RATE_LIMIT_PER_MINUTE`. As fotos e `/health` ficam de fora. Acima do limite, a API responde `429` com `Retry-After`, e o bloqueio dura 1 minuto.

#### Limite de tentativas

O login e o cadastro têm também limites próprios:

| Rota           | Limite                                                     |
| -------------- | ---------------------------------------------------------- |
| `/auth/login`  | 10 por e-mail e IP a cada 15 minutos; 30 por IP por minuto |
| `/auth/signup` | 30 por IP por minuto                                       |

Os limites contam separadamente em cada rota, e logins bem-sucedidos também contam. Acima do limite, a API responde `429` com o cabeçalho `Retry-After` (em segundos), e o bloqueio dura a janela inteira a partir da tentativa excedente.

### Produtos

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

O `POST` exige todos os campos. O `PUT` aceita só os que vão mudar, com pelo menos um:

| Campo         | Regra                                                                     |
| ------------- | ------------------------------------------------------------------------- |
| `name`        | Texto com no mínimo 3 caracteres                                          |
| `description` | Texto de 10 a 1000 caracteres                                             |
| `price`       | Número maior que zero, com até 2 casas decimais e no máximo `99999999.99` |
| `stock`       | Inteiro de 0 a 2147483647                                                 |
| `category`    | Texto com no mínimo 3 caracteres                                          |
| `status`      | `true` (ativo) ou `false` (inativo)                                       |

No `PUT`, envie junto com `stock` o campo opcional `expectedStock`, com o estoque que você leu. Se ele mudou desde então, por uma venda ou um cancelamento, a API responde `409` (`StockChangedError`) e não altera nada. Sem `expectedStock`, o novo valor substitui o atual, e uma venda feita nesse intervalo se perde da conta.

O `DELETE` responde `204`, sem corpo; se o produto não existir, responde `404`. As fotos do produto são apagadas junto.

#### Fotos

Todo produto traz o campo `images`, na ordem definida pelo administrador. A primeira é a capa, e a lista é vazia quando não há fotos:

```json
{
  "images": [
    {
      "id": 1,
      "thumb": "/images/3f2b8c1a-9d4e-4f6a-b2c3-1a2b3c4d5e6f-400.webp",
      "full": "/images/3f2b8c1a-9d4e-4f6a-b2c3-1a2b3c4d5e6f-1200.webp"
    }
  ]
}
```

Os caminhos são relativos à URL da API.

| Método | Rota                            | Acesso  | Descrição                |
| ------ | ------------------------------- | ------- | ------------------------ |
| POST   | `/products/:id/images`          | `ADMIN` | Enviar uma foto (`201`)  |
| PUT    | `/products/:id/images/order`    | `ADMIN` | Reordenar as fotos       |
| DELETE | `/products/:id/images/:imageId` | `ADMIN` | Remover uma foto (`204`) |
| GET    | `/images/:file`                 | Público | Baixar uma foto          |

- O envio é `multipart/form-data`, com um único arquivo no campo `file`, sem outros campos, de até 5 MB (5 × 1024 × 1024 bytes).
- São aceitos JPEG, PNG e WebP, reconhecidos pelo conteúdo, não pelo nome, com até 50 milhões de pixels.
- A foto é girada conforme a orientação EXIF e salva em WebP com 400 e 1200 pixels de largura, sem ampliar e sem metadados (como a localização GPS). O original não é guardado.
- Cada produto aceita até 5 fotos; a sexta responde `409` (`ImageLimitError`). Produtos inativos também aceitam.
- A reordenação recebe `{ "imageIds": [2, 1] }`, com todas as fotos do produto, cada uma uma vez, e devolve a lista na nova ordem. Outro conjunto responde `409` (`InvalidImageOrderError`).
- `GET /images/:file` responde `image/webp`, com cache de um ano: o nome do arquivo nunca é reaproveitado.

```bash
curl -s "$API/products/1/images" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F file=@foto.jpg
```

#### Paginação, filtros e ordenação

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

#### Categorias

`GET /products/categories` devolve as categorias dos produtos ativos, em ordem alfabética, com a quantidade de produtos e o menor preço de cada uma:

```json
[{ "name": "Food", "total": 12, "minPrice": 4.5 }]
```

Aceita `search`, `minPrice`, `maxPrice` e `inStock`, com as mesmas regras da lista de produtos.

### Carrinho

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
      "available": true,
      "image": null
    }
  ],
  "total": 39.8
}
```

- `image` é a capa do produto, no formato dos itens de `images`, ou `null` se não houver foto.
- Produto inexistente ou inativo responde `404`; quantidade acima do estoque, `409`.
- Remover um produto que não está no carrinho responde `404`.
- O carrinho **não reserva estoque** e mostra sempre o preço atual do produto.
- `available` fica `false` quando o produto é desativado ou o estoque deixa de cobrir a quantidade. O item continua no carrinho e no `total`.
- Um produto excluído do catálogo sai dos carrinhos.

### Pedidos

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
  "payment": null,
  "createdAt": "2026-12-27T18:00:00.000Z"
}
```

- Criar o pedido, baixar o estoque e esvaziar o carrinho acontecem em uma única transação: se algo falhar, nada muda.
- Se algum item estiver indisponível, responde `409` (`UnavailableItemsError`); consulte `available` em `GET /cart` para saber qual. Carrinho vazio também responde `409` (`EmptyCartError`).
- O pedido guarda o nome e o preço do momento da compra. Se o produto for excluído depois, o item continua no pedido, com `productId` nulo.
- Todo pedido começa como `PENDING` e passa a `PAID` quando o [pagamento](#pagamento) é aprovado. Um administrador também pode marcá-lo como pago.
- `payment` traz o pagamento mais recente do pedido, ou `null`.
- As listas vêm do pedido mais recente para o mais antigo, com `page` e `limit` como na lista de produtos, e aceitam o filtro `status` (`PENDING`, `PAID`, `SHIPPED`, `DELIVERED` ou `CANCELLED`).
- Em `/orders/:id`, um pedido de outra conta responde `404`, como se não existisse.
- As rotas de administrador incluem `customer`, com `id`, `name` e `email` de quem comprou.

#### Pagamento

> **O pagamento é simulado.** Este é um projeto de portfólio: nenhum dinheiro é movimentado, e a API não recebe dados de cartão. Para vender de verdade, implemente `PaymentGateway` com um provedor real e troque a rota `simulate` pela notificação dele.

| Método | Rota                                       | Acesso       | Descrição                              |
| ------ | ------------------------------------------ | ------------ | -------------------------------------- |
| POST   | `/orders/:id/payments`                     | Conta logada | Pagar um pedido próprio (`201`)        |
| POST   | `/orders/:id/payments/:paymentId/simulate` | Conta logada | Simular que o Pix ou o boleto foi pago |

| `method` | O que acontece                                                                          |
| -------- | --------------------------------------------------------------------------------------- |
| `CARD`   | Exige `cardToken`. `test_card_approved` aprova na hora; qualquer outro valor é recusado |
| `PIX`    | Fica `PENDING`, com um código falso em `code`                                           |
| `BOLETO` | Fica `PENDING`, com uma linha digitável falsa em `code`                                 |

```json
{
  "id": 1,
  "method": "PIX",
  "status": "PENDING",
  "amount": 39.8,
  "code": "PIX-SIMULADO-3f2b8c1a-9d4e-4f6a-b2c3-1a2b3c4d5e6f",
  "createdAt": "2026-12-29T18:00:00.000Z"
}
```

- Um cartão recusado também responde `201`, com `status` `DECLINED`. O pedido continua `PENDING` e aceita outra tentativa.
- Começar outro pagamento cancela o anterior (`CANCELLED`). Se o anterior for pago mesmo assim, é estornado (`REFUNDED`).
- Um pedido que não está `PENDING` responde `409` (`InvalidOrderStatusError`).
- Cancelar um pedido pago estorna o pagamento.

#### Pedidos não pagos

Um pedido `PENDING` reserva o estoque. Para que ele não fique preso:

- Cada conta pode ter até 3 pedidos `PENDING`. O próximo responde `409` (`PendingOrderLimitError`) e mantém o carrinho.
- Depois de `ORDER_EXPIRATION_HOURS`, o pedido é cancelado e o estoque volta. A API procura pedidos vencidos a cada 5 minutos, então o cancelamento pode atrasar esse tempo.
- Várias instâncias podem fazer essa verificação ao mesmo tempo: cada pedido é cancelado uma única vez.

#### Status e cancelamento

O pedido segue `PENDING → PAID → SHIPPED → DELIVERED`, sem pular nem voltar etapas. O administrador envia o próximo status no `PATCH`, por exemplo `{ "status": "PAID" }`.

| Quem cancela | Status em que pode cancelar | Como                                    |
| ------------ | --------------------------- | --------------------------------------- |
| Cliente      | `PENDING`                   | `POST /orders/:id/cancel`, sem corpo    |
| `ADMIN`      | `PENDING` ou `PAID`         | `PATCH` com `{ "status": "CANCELLED" }` |

Cancelar devolve as unidades ao estoque dos produtos que ainda existem. Cancelar um pedido `PAID` marca o pagamento como estornado (`REFUNDED`). Uma mudança não permitida responde `409` (`InvalidOrderStatusError`), inclusive cancelar de novo.

## Exemplo de uso

Uma compra completa pelo terminal. Precisa do [jq](https://jqlang.org/) e de um administrador já criado; troque o e-mail e a senha dele no primeiro login.

```bash
API=http://localhost:3000

# Administrador cadastra um produto
ADMIN_TOKEN=$(curl -s "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{ "email": "admin@exemplo.com", "password": "senha-do-admin" }' | jq -r .accessToken)

PRODUCT_ID=$(curl -s "$API/products" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Café torrado",
    "description": "Café em grãos, pacote de 500 g",
    "price": 19.9,
    "stock": 10,
    "category": "Alimentos",
    "status": true
  }' | jq -r .id)

# Qualquer pessoa consulta o catálogo
curl -s "$API/products?search=cafe&sort=price_asc" | jq

# Cliente cria a conta e entra
curl -s "$API/auth/signup" \
  -H 'Content-Type: application/json' \
  -d '{ "name": "Cliente", "email": "cliente@exemplo.com", "password": "12345678" }' | jq

TOKEN=$(curl -s "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{ "email": "cliente@exemplo.com", "password": "12345678" }' | jq -r .accessToken)

# Coloca 2 unidades no carrinho e fecha o pedido
curl -s -X PUT "$API/cart/items/$PRODUCT_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{ "quantity": 2 }' | jq

ORDER_ID=$(curl -s -X POST "$API/orders" \
  -H "Authorization: Bearer $TOKEN" | jq -r .id)

# Administrador confirma o pagamento
curl -s -X PATCH "$API/admin/orders/$ORDER_ID/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{ "status": "PAID" }' | jq
```

## Produção

- **`TRUST_PROXY`:** atrás de um proxy ou balanceador, informe o número exato de proxies na frente da API. Com um valor menor, todos os clientes parecem ter o mesmo IP: dividem o mesmo limite de requisições, e qualquer pessoa consegue bloquear a loja inteira ou o login de outra. Com um valor maior, o cliente consegue forjar o IP e escapar do limite.
- **Fotos:** por padrão ficam no disco, em `IMAGES_DIR`. Use um volume persistente e inclua-o no backup junto com o banco. Várias instâncias precisam compartilhar o mesmo armazenamento. Onde não há disco persistente, como na Vercel, use `IMAGE_STORAGE=database`: as fotos vão para o PostgreSQL. Trocar a opção não move as fotos existentes.
- **Vercel:** o `vercel.json` já define o build. Aplique as migrações com `npm run db:deploy` antes de publicar. Há duas limitações: uma requisição aceita até 4,5 MB, então fotos maiores falham, e a expiração de pedidos só roda enquanto há uma instância ativa.
- **Várias instâncias:** os limites de requisições e de tentativas ficam na memória de cada processo e zeram quando ele reinicia. Para rodar mais de uma instância, é preciso um armazenamento compartilhado, como Redis.
- **Saúde:** aponte o balanceador ou o monitoramento para `GET /health`. O `docker-compose.yml` já faz essa verificação.
- **Encerramento:** ao receber `SIGTERM`, a API para de aceitar conexões, termina as requisições em andamento e só então desconecta do banco. Dê a ela tempo para isso antes de forçar a parada; o Docker espera 10 segundos por padrão.
- **Pedidos não pagos:** na primeira execução desta versão, os pedidos `PENDING` mais antigos que `ORDER_EXPIRATION_HOURS` são cancelados. Marque antes como `PAID` os que já foram pagos.
- **Migrações:** a imagem Docker aplica as migrações pendentes ao iniciar. Fora do Docker, rode `npm run db:deploy` antes de subir a nova versão.
- **Estoque negativo:** a migração `add_product_stock_check` falha se já houver um produto com estoque abaixo de zero. Confira antes com `SELECT "id", "stock" FROM "Product" WHERE "stock" < 0`.
- **Banco com dados de versões antigas:** a migração `product_price_decimal` arredonda os preços existentes para 2 casas. Faça backup e confira os preços antes de aplicá-la.
- **`JWT_SECRET`:** use um valor próprio para cada ambiente. Trocá-lo invalida todos os tokens emitidos.

## Autor

[@joabesimao](https://github.com/joabesimao)
