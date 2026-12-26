import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { DbAddAccount } from '../application/db-add-account';
import { DbAuthentication } from '../application/db-authentication';
import type { PublicAccount } from '../domain/account';
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
} from './auth.schema';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authentication: DbAuthentication,
    private readonly addAccount: DbAddAccount,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
  ): Promise<{ accessToken: string }> {
    return { accessToken: await this.authentication.auth(body) };
  }

  @Post('signup')
  signup(
    @Body(new ZodValidationPipe(signupSchema)) body: SignupInput,
  ): Promise<PublicAccount> {
    return this.addAccount.add(body);
  }
}
