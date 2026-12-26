import { Controller } from '../../protocols/controller/controller';
import { HttpRequestWithBody, HttpResponse } from '../../protocols/http/http';
import { ok, serverError } from '../../helpers/http/http-helper';
import { DbAddAccount } from '../../../data/usecases/account-usescases/add-account/db-add-account';
import { Injectable } from '@nestjs/common';
import { DomainError } from '../../../shared/errors';
import { AddAccountModel } from '../../../domain/usecases/signup/add-account';

@Injectable()
export class SignupController implements Controller {
  constructor(private readonly addAccount: DbAddAccount) {}

  async handle(
    httpRequest: HttpRequestWithBody<AddAccountModel>,
  ): Promise<HttpResponse> {
    try {
      const account = await this.addAccount.add(httpRequest.body);
      return ok(account);
    } catch (error) {
      if (error instanceof DomainError) throw error;
      return serverError(error);
    }
  }
}
