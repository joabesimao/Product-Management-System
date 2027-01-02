import { Controller, Get, Header } from '@nestjs/common';
import { Public } from '../../../shared/decorators/public.decorator';
import { DOCS_INIT_SCRIPT, DOCS_PAGE, DOCS_SECURITY_POLICY } from './docs-page';
import { openApiDocument } from './openapi';

@Public()
@Controller('docs')
export class DocsController {
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Content-Security-Policy', DOCS_SECURITY_POLICY)
  page(): string {
    return DOCS_PAGE;
  }

  @Get('init.js')
  @Header('Content-Type', 'application/javascript; charset=utf-8')
  initScript(): string {
    return DOCS_INIT_SCRIPT;
  }

  @Get('openapi.json')
  specification(): typeof openApiDocument {
    return openApiDocument;
  }
}
