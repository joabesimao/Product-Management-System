import { Controller } from '../../protocols/controller/controller';
import { HttpRequestWithBody, HttpResponse } from '../../protocols/http/http';
import { serverError, unauthorized, ok } from '../../helpers/http/http-helper';
import { DbAuthentication } from '../../../data/usecases/authentication-usecases/db-authentication';
import { Injectable } from '@nestjs/common';
import { AuthenticationModel } from '../../../domain/usecases/authentication/authentication';
@Injectable()
export class LoginController implements Controller {
  constructor(private readonly authentication: DbAuthentication) {}
  async handle(
    httpRequest: HttpRequestWithBody<AuthenticationModel>,
  ): Promise<HttpResponse> {
    try {
      const { email, password } = httpRequest.body;
      const accessToken = await this.authentication.auth({ email, password });
      if (!accessToken) {
        return unauthorized();
      }
      return ok({ accessToken });
    } catch (error) {
      return serverError(error);
    }
  }
}
