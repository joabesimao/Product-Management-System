import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { RevokedTokenRepository } from '../domain/revoked-token.repository';
import type { Session } from '../domain/session';

@Injectable()
export class PrismaRevokedTokenRepository implements RevokedTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async revoke({ tokenId, expiresAt }: Session): Promise<void> {
    await this.prisma.revokedToken.createMany({
      data: [{ id: tokenId, expiresAt }],
      skipDuplicates: true,
    });
    await this.prisma.revokedToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }

  async isRevoked(tokenId: string): Promise<boolean> {
    const token = await this.prisma.revokedToken.findUnique({
      where: { id: tokenId },
      select: { id: true },
    });
    return token !== null;
  }
}
