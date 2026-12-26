import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { LoadAccountByEmailRepository } from '../../../../data/protocols/authentication/load-account-by-email';
import { AddAccountRepository } from '../../../../data/protocols/account-usecases/add-account-repository';
import { AccountModel } from '../../../../domain/models/account/account';
import { PrismaService } from '../../prisma/prisma-service';
import { AddAccountModel } from '../../../../domain/usecases/signup/add-account';
import { EmailInUseError } from '../../../../shared/errors';

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

@Injectable()
export class AccountPostgresRepository
  implements AddAccountRepository, LoadAccountByEmailRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async add(data: AddAccountModel): Promise<AccountModel> {
    try {
      return await this.prisma.account.create({ data });
    } catch (error) {
      if (isUniqueViolation(error)) throw new EmailInUseError();
      throw error;
    }
  }

  async loadAccountByEmail(email: string): Promise<AccountModel | null> {
    return await this.prisma.account.findUnique({
      where: { email },
    });
  }
}
