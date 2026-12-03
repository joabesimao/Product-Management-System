import {
  Controller as NestController,
  Post,
  Body,
  HttpCode,
} from '@nestjs/common';

import type { AuthenticationModel } from '../../../domain/usecases/authentication/authentication';
import type { AddAccountModel } from '../../../domain/usecases/signup/add-account';
import { LoginController } from '../../../presentation/controllers/login/login-controller';
import { SignupController } from '../../../presentation/controllers/signup/account';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';
import { JoiValidationPipe } from '../../pipes/joi-validation-pipe';
import { loginSchema, signupSchema } from '../../pipes/validations';

@NestController('auth')
export class AuthController {
  constructor(
    private readonly loginController: LoginController,
    private readonly signupController: SignupController,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body(new JoiValidationPipe(loginSchema)) body: AuthenticationModel) {
    return NestRouteAdapter.adapt(this.loginController, { body });
  }

  @Post('signup')
  signup(@Body(new JoiValidationPipe(signupSchema)) body: AddAccountModel) {
    return NestRouteAdapter.adapt(this.signupController, { body });
  }
}
