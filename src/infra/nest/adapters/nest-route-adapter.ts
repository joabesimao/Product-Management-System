import { HttpException, Logger } from '@nestjs/common';
import { Controller } from '../../../presentation/protocols/controller/controller';
import {
  HttpRequest,
  HttpResponse,
} from '../../../presentation/protocols/http/http';

export class NestRouteAdapter {
  private static readonly logger = new Logger(NestRouteAdapter.name);

  static async adapt(controller: Controller, request: HttpRequest) {
    const httpRequest: HttpRequest = {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      body: request.body,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      params: request.params,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      query: request.query,
    };

    const httpResponse = await controller.handle(httpRequest);

    if (httpResponse.statusCode >= 500) {
      NestRouteAdapter.logServerError(httpResponse);
    }

    if (httpResponse.statusCode >= 400) {
      throw new HttpException(
        NestRouteAdapter.toErrorBody(httpResponse),
        httpResponse.statusCode,
      );
    }

    return httpResponse.body;
  }

  private static toErrorBody({ statusCode, body }: HttpResponse) {
    if (body instanceof Error) {
      return { statusCode, error: body.name, message: body.message };
    }
    return body as Record<string, unknown>;
  }

  private static logServerError({ body }: HttpResponse) {
    const cause = body instanceof Error ? body.cause : body;
    if (cause instanceof Error) {
      NestRouteAdapter.logger.error(cause.message, cause.stack);
      return;
    }
    NestRouteAdapter.logger.error(cause);
  }
}
