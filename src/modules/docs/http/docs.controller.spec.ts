import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { securityHeaders } from '../../../infra/http/security-headers';
import { DocsModule } from '../docs.module';

describe('DocsController', () => {
  let app: NestExpressApplication;
  let url: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [DocsModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    app.use(securityHeaders());
    await app.listen(0, '127.0.0.1');
    const { port } = app.getHttpServer().address() as AddressInfo;
    url = `http://127.0.0.1:${port}`;
  });

  afterAll(() => app.close());

  it('serves the page with a policy that allows only the pinned CDN', async () => {
    const response = await fetch(`${url}/docs`);
    const page = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(response.headers.get('content-security-policy')).toContain(
      "script-src 'self' https://cdn.jsdelivr.net;",
    );
    expect(page).toContain('<div id="swagger-ui"></div>');
    expect(page.match(/integrity="sha384-/g)).toHaveLength(2);
  });

  it('serves the script that starts the page', async () => {
    const response = await fetch(`${url}/docs/init.js`);

    expect(response.headers.get('content-type')).toContain('javascript');
    expect(await response.text()).toContain('/docs/openapi.json');
  });

  it('serves the specification', async () => {
    const response = await fetch(`${url}/docs/openapi.json`);

    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toMatchObject({
      openapi: '3.0.3',
      info: { title: 'Loja API' },
    });
  });
});
