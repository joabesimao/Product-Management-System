import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { DbLogout } from '../application/db-logout';
import type { Session } from '../domain/session';
import { CurrentSession } from './current-session.decorator';

@Controller('auth')
export class LogoutController {
  constructor(private readonly dbLogout: DbLogout) {}

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@CurrentSession() session: Session): Promise<void> {
    return this.dbLogout.logout(session);
  }
}
