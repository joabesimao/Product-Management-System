import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { EmailInUseError } from '../../../shared/errors';
import { Account, NewAccount } from '../domain/account';
import { AccountRepository } from '../domain/account.repository';

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

@Injectable()
export class PrismaAccountRepository implements AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(account: NewAccount): Promise<Account> {
    try {
      return await this.prisma.account.create({
        data: {
          name: account.name,
          email: account.email,
          password: account.password,
          role: account.role,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new EmailInUseError();
      throw error;
    }
  }

  async loadByEmail(email: string): Promise<Account | null> {
    return this.prisma.account.findUnique({ where: { email } });
  }
}
