import {
  Controller as NestController,
  Post,
  Body,
  HttpCode,
} from '@nestjs/common';

import { LoginController } from '../../../presentation/controllers/login/login-controller';
import { SignupController } from '../../../presentation/controllers/signup/account';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
} from '../schemas/auth.schema';

@NestController('auth')
export class AuthController {
  constructor(
    private readonly loginController: LoginController,
    private readonly signupController: SignupController,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput) {
    return NestRouteAdapter.adapt(this.loginController, { body });
  }

  @Post('signup')
  signup(@Body(new ZodValidationPipe(signupSchema)) body: SignupInput) {
    return NestRouteAdapter.adapt(this.signupController, { body });
  }
}
