import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../../shared/decorators/public.decorator';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { DbAddAccount } from '../application/db-add-account';
import { DbAuthentication } from '../application/db-authentication';
import type { PublicAccount } from '../domain/account';
import { AuthThrottlerGuard } from './auth-throttler.guard';
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
} from './auth.schema';

@Public()
@UseGuards(AuthThrottlerGuard)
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

  @SkipThrottle({ account: true })
  @Post('signup')
  signup(
    @Body(new ZodValidationPipe(signupSchema)) body: SignupInput,
  ): Promise<PublicAccount> {
    return this.addAccount.add(body);
  }
}
