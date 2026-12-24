import type { Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { DomainExceptionFilter } from './domain-exception.filter';
import { UnexpectedExceptionFilter } from './unexpected-exception.filter';

export const exceptionFilterProviders: Provider[] = [
  { provide: APP_FILTER, useClass: UnexpectedExceptionFilter },
  { provide: APP_FILTER, useClass: DomainExceptionFilter },
];
