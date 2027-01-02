import { Module } from '@nestjs/common';
import { DocsController } from './http/docs.controller';

@Module({ controllers: [DocsController] })
export class DocsModule {}
