import type { z } from 'zod';
import { loginSchema, signupSchema } from '../../auth/http/auth.schema';
import { setCartItemSchema } from '../../cart/http/cart.schema';
import {
  changeOrderStatusSchema,
  listOrdersSchema,
} from '../../orders/http/order.schema';
import { payOrderSchema } from '../../orders/http/payment.schema';
import {
  createProductSchema,
  listCategoriesSchema,
  listProductsSchema,
  reorderImagesSchema,
  updateProductSchema,
} from '../../products/http/product.schema';
import {
  fromZod,
  integer,
  listOf,
  ref,
  type Schema,
  schemas,
  text,
} from './schemas';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Access = 'public' | 'account' | 'admin';

interface Endpoint {
  summary: string;
  description?: string;
  access: Access;
  query?: z.ZodType;
  body?: z.ZodType;
  upload?: boolean;
  status?: number;
  response?: Schema;
  contentType?: string;
  errors?: number[];
  unlimited?: boolean;
}

type Endpoints = Record<string, Partial<Record<Method, Endpoint>>>;

const ERROR_DESCRIPTIONS: Record<number, string> = {
  400: 'Dados inválidos',
  401: 'Token ausente ou inválido, ou credenciais erradas',
  403: 'A conta não tem o papel exigido',
  404: 'Não encontrado',
  409: 'Conflito com o estado atual',
  413: 'Arquivo acima de 5 MB',
  429: 'Requisições ou tentativas demais',
  503: 'Banco indisponível',
};

const UPLOAD_BODY: Schema = {
  'multipart/form-data': {
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  },
};

const PAGINATION = '`page` começa em 1. `limit` vai até 100, com padrão 20.';

const json = (schema: Schema): Schema => ({ 'application/json': { schema } });

const pathParameters = (path: string): Schema[] =>
  [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: name === 'file' ? text : integer,
  }));

const queryParameters = (query: z.ZodType): Schema[] => {
  const { properties = {}, required = [] } = fromZod(query) as {
    properties?: Record<string, Schema>;
    required?: string[];
  };
  return Object.entries(properties).map(([name, schema]) => ({
    name,
    in: 'query',
    required: required.includes(name),
    schema,
  }));
};

const errorsOf = (path: string, endpoint: Endpoint): number[] => {
  const validates =
    endpoint.body ||
    endpoint.query ||
    endpoint.upload ||
    /\{(?!file)/.test(path);
  return [
    ...(validates ? [400] : []),
    ...(endpoint.access === 'public' ? [] : [401]),
    ...(endpoint.access === 'admin' ? [403] : []),
    ...(endpoint.unlimited ? [] : [429]),
    ...(endpoint.errors ?? []),
  ].sort((a, b) => a - b);
};

const contentOf = ({ body, upload }: Endpoint): Schema | undefined => {
  if (upload) return UPLOAD_BODY;
  return body && json(fromZod(body));
};

const toOperation = (tag: string, path: string, endpoint: Endpoint): Schema => {
  const { access, response, contentType = 'application/json' } = endpoint;
  const parameters = [
    ...pathParameters(path),
    ...(endpoint.query ? queryParameters(endpoint.query) : []),
  ];
  const content = contentOf(endpoint);
  const description = [
    access === 'admin' ? 'Exige o papel `ADMIN`.' : '',
    endpoint.description ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    tags: [tag],
    summary: endpoint.summary,
    ...(description ? { description } : {}),
    ...(access === 'public' ? { security: [] } : {}),
    ...(parameters.length ? { parameters } : {}),
    ...(content ? { requestBody: { required: true, content } } : {}),
    responses: {
      [endpoint.status ?? 200]: {
        description: 'Sucesso',
        ...(response
          ? { content: { [contentType]: { schema: response } } }
          : {}),
      },
      ...Object.fromEntries(
        errorsOf(path, endpoint).map((status) => [
          status,
          {
            description: ERROR_DESCRIPTIONS[status],
            content: json(ref('Error')),
          },
        ]),
      ),
    },
  };
};

const groups: Record<string, Endpoints> = {
  Autenticação: {
    '/auth/signup': {
      post: {
        summary: 'Cria uma conta de cliente',
        access: 'public',
        body: signupSchema,
        status: 201,
        response: ref('Account'),
        errors: [409],
      },
    },
    '/auth/login': {
      post: {
        summary: 'Autentica a conta e devolve o token',
        description: 'O token vale 1 hora.',
        access: 'public',
        body: loginSchema,
        response: ref('Session'),
        errors: [401],
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Encerra a sessão do token enviado',
        access: 'account',
        status: 204,
      },
    },
  },
  Catálogo: {
    '/products': {
      get: {
        summary: 'Lista os produtos ativos',
        description: PAGINATION,
        access: 'public',
        query: listProductsSchema,
        response: ref('ProductPage'),
      },
      post: {
        summary: 'Cadastra um produto',
        access: 'admin',
        body: createProductSchema,
        status: 201,
        response: ref('Product'),
      },
    },
    '/products/categories': {
      get: {
        summary: 'Lista as categorias, com total e menor preço',
        access: 'public',
        query: listCategoriesSchema,
        response: listOf(ref('CategorySummary')),
      },
    },
    '/products/{id}': {
      get: {
        summary: 'Detalha um produto ativo',
        access: 'public',
        response: ref('Product'),
        errors: [404],
      },
      put: {
        summary: 'Atualiza os campos enviados',
        description:
          'Envie ao menos um campo. Com `expectedStock`, responde 409 se o estoque mudou desde a leitura.',
        access: 'admin',
        body: updateProductSchema,
        response: ref('Product'),
        errors: [404, 409],
      },
      delete: {
        summary: 'Remove um produto e as fotos dele',
        access: 'admin',
        status: 204,
        errors: [404],
      },
    },
    '/admin/products': {
      get: {
        summary: 'Lista os produtos ativos e inativos',
        description: PAGINATION,
        access: 'admin',
        query: listProductsSchema,
        response: ref('ProductPage'),
      },
    },
    '/admin/products/{id}': {
      get: {
        summary: 'Detalha um produto ativo ou inativo',
        access: 'admin',
        response: ref('Product'),
        errors: [404],
      },
    },
  },
  Fotos: {
    '/products/{id}/images': {
      post: {
        summary: 'Envia uma foto do produto',
        description: 'Aceita JPEG, PNG e WebP, com até 5 fotos por produto.',
        access: 'admin',
        upload: true,
        status: 201,
        response: ref('ProductImage'),
        errors: [404, 409, 413],
      },
    },
    '/products/{id}/images/order': {
      put: {
        summary: 'Reordena as fotos',
        description: 'Envie todas as fotos do produto. A primeira é a capa.',
        access: 'admin',
        body: reorderImagesSchema,
        response: listOf(ref('ProductImage')),
        errors: [404, 409],
      },
    },
    '/products/{id}/images/{imageId}': {
      delete: {
        summary: 'Remove uma foto',
        access: 'admin',
        status: 204,
        errors: [404],
      },
    },
    '/images/{file}': {
      get: {
        summary: 'Baixa uma foto em WebP',
        access: 'public',
        response: { type: 'string', format: 'binary' },
        contentType: 'image/webp',
        errors: [404],
        unlimited: true,
      },
    },
  },
  Carrinho: {
    '/cart': {
      get: {
        summary: 'Mostra o carrinho da conta',
        access: 'account',
        response: ref('Cart'),
      },
    },
    '/cart/items/{productId}': {
      put: {
        summary: 'Adiciona o produto ou troca a quantidade',
        access: 'account',
        body: setCartItemSchema,
        response: ref('Cart'),
        errors: [404, 409],
      },
      delete: {
        summary: 'Remove o produto do carrinho',
        access: 'account',
        status: 204,
        errors: [404],
      },
    },
  },
  Pedidos: {
    '/orders': {
      get: {
        summary: 'Lista os pedidos da conta',
        description: PAGINATION,
        access: 'account',
        query: listOrdersSchema,
        response: ref('OrderPage'),
      },
      post: {
        summary: 'Transforma o carrinho em pedido',
        description: 'Baixa o estoque e esvazia o carrinho. Não recebe corpo.',
        access: 'account',
        status: 201,
        response: ref('Order'),
        errors: [409],
      },
    },
    '/orders/{id}': {
      get: {
        summary: 'Detalha um pedido da conta',
        access: 'account',
        response: ref('Order'),
        errors: [404],
      },
    },
    '/orders/{id}/cancel': {
      post: {
        summary: 'Cancela um pedido pendente da conta',
        access: 'account',
        response: ref('Order'),
        errors: [404, 409],
      },
    },
    '/admin/orders': {
      get: {
        summary: 'Lista os pedidos de todas as contas',
        description: PAGINATION,
        access: 'admin',
        query: listOrdersSchema,
        response: ref('CustomerOrderPage'),
      },
    },
    '/admin/orders/{id}': {
      get: {
        summary: 'Detalha qualquer pedido',
        access: 'admin',
        response: ref('CustomerOrder'),
        errors: [404],
      },
    },
    '/admin/orders/{id}/status': {
      patch: {
        summary: 'Muda o status de um pedido',
        description:
          'Segue PENDING, PAID, SHIPPED e DELIVERED, sem pular etapas.',
        access: 'admin',
        body: changeOrderStatusSchema,
        response: ref('CustomerOrder'),
        errors: [404, 409],
      },
    },
  },
  Pagamentos: {
    '/orders/{id}/payments': {
      post: {
        summary: 'Paga um pedido da conta',
        description:
          'Pagamento simulado. Com `CARD`, o token `test_card_approved` aprova, e qualquer outro é recusado.',
        access: 'account',
        body: payOrderSchema,
        status: 201,
        response: ref('Payment'),
        errors: [404, 409],
      },
    },
    '/orders/{id}/payments/{paymentId}/simulate': {
      post: {
        summary: 'Simula que o Pix ou o boleto foi pago',
        access: 'account',
        response: ref('Payment'),
        errors: [404],
      },
    },
  },
  Saúde: {
    '/health': {
      get: {
        summary: 'Confere a conexão com o banco',
        access: 'public',
        response: ref('Health'),
        errors: [503],
        unlimited: true,
      },
    },
  },
};

const paths = Object.fromEntries(
  Object.entries(groups).flatMap(([tag, endpoints]) =>
    Object.entries(endpoints).map(([path, operations]) => [
      path,
      Object.fromEntries(
        Object.entries(operations).map(([method, endpoint]) => [
          method,
          toOperation(tag, path, endpoint),
        ]),
      ),
    ]),
  ),
);

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Loja API',
    version: '1.0.0',
    description:
      'API REST de uma loja virtual: catálogo, carrinho, pedidos e pagamento simulado. As rotas protegidas exigem o token devolvido por `POST /auth/login`, informado em **Authorize**.',
  },
  servers: [{ url: '/' }],
  tags: Object.keys(groups).map((name) => ({ name })),
  security: [{ accessToken: [] }],
  paths,
  components: {
    securitySchemes: { accessToken: { type: 'http', scheme: 'bearer' } },
    schemas,
  },
};
