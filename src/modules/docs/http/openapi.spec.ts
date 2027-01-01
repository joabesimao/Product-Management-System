import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RequestMethod, type Type } from '@nestjs/common';
import {
  HTTP_CODE_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Public } from '../../../shared/decorators/public.decorator';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { DocsController } from './docs.controller';
import { openApiDocument } from './openapi';

interface Operation {
  summary: string;
  description?: string;
  security?: unknown[];
  parameters?: Array<{ name: string; in: string }>;
  requestBody?: { content: Record<string, { schema: unknown }> };
  responses: Record<string, unknown>;
}

interface Route {
  key: string;
  isPublic: boolean;
  isAdmin: boolean;
  status: number;
}

const MODULES = join(__dirname, '../..');
const reflector = new Reflector();

const loadControllers = (): Type[] =>
  readdirSync(MODULES, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.controller.ts'))
    .flatMap((file) =>
      Object.values(
        jest.requireActual<Record<string, Type>>(join(MODULES, file)),
      ),
    )
    .filter(
      (exported) =>
        typeof exported === 'function' &&
        Reflect.hasMetadata(PATH_METADATA, exported) &&
        exported !== DocsController,
    );

const routesOf = (controller: Type): Route[] => {
  const prototype = controller.prototype as Record<string, () => unknown>;
  return Object.getOwnPropertyNames(prototype)
    .map((name) => prototype[name])
    .filter((handler) => Reflect.hasMetadata(METHOD_METADATA, handler))
    .map((handler) => {
      const method = Reflect.getMetadata(
        METHOD_METADATA,
        handler,
      ) as RequestMethod;
      const path = [controller, handler]
        .map((target) => Reflect.getMetadata(PATH_METADATA, target) as string)
        .join('/')
        .split('/')
        .filter(Boolean)
        .map((part) => part.replace(/^:(\w+)$/, '{$1}'))
        .join('/');
      const targets = [handler, controller];
      const defaultStatus = method === RequestMethod.POST ? 201 : 200;
      return {
        key: `${RequestMethod[method].toLowerCase()} /${path}`,
        isPublic: reflector.getAllAndOverride(Public, targets) ?? false,
        isAdmin: Boolean(reflector.getAllAndOverride(Roles, targets)),
        status:
          (Reflect.getMetadata(HTTP_CODE_METADATA, handler) as
            | number
            | undefined) ?? defaultStatus,
      };
    });
};

const operations = Object.entries(openApiDocument.paths).flatMap(
  ([path, methods]) =>
    Object.entries(methods as unknown as Record<string, Operation>).map(
      ([method, operation]) => ({ key: `${method} ${path}`, operation }),
    ),
);

const operation = (key: string): Operation => {
  const found = operations.find((item) => item.key === key);
  if (!found) throw new Error(`${key} is not documented`);
  return found.operation;
};

const byKey = (a: Route, b: Route): number => a.key.localeCompare(b.key);

describe('openApiDocument', () => {
  it('documents every route with its access and success status', () => {
    const registered = loadControllers().flatMap(routesOf).sort(byKey);
    const documented = operations
      .map(({ key, operation }) => ({
        key,
        isPublic: operation.security?.length === 0,
        isAdmin: '403' in operation.responses,
        status: Number(
          Object.keys(operation.responses).find((code) => Number(code) < 300),
        ),
      }))
      .sort(byKey);

    expect(registered.length).toBeGreaterThan(0);
    expect(documented).toEqual(registered);
  });

  it('only references schemas that exist', () => {
    const references = [
      ...JSON.stringify(openApiDocument).matchAll(
        /"#\/components\/schemas\/(\w+)"/g,
      ),
    ].map(([, name]) => name);

    expect(references.length).toBeGreaterThan(0);
    expect(Object.keys(openApiDocument.components.schemas)).toEqual(
      expect.arrayContaining(references),
    );
  });

  it('describes the body with the rules that validate it', () => {
    const { schema } =
      operation('post /products').requestBody!.content['application/json'];

    expect(schema).toMatchObject({
      required: ['name', 'description', 'price', 'stock', 'category', 'status'],
      properties: {
        name: { type: 'string', minLength: 3 },
        description: { type: 'string', minLength: 10, maxLength: 1000 },
      },
    });
  });

  it('describes the query with the rules that validate it', () => {
    const names = operation('get /products').parameters!.map(
      (parameter) => `${parameter.in} ${parameter.name}`,
    );

    expect(names).toEqual([
      'query page',
      'query limit',
      'query search',
      'query minPrice',
      'query maxPrice',
      'query inStock',
      'query category',
      'query sort',
    ]);
  });

  it('describes the photo upload as multipart', () => {
    expect(
      operation('post /products/{id}/images').requestBody!.content,
    ).toHaveProperty(['multipart/form-data', 'schema', 'properties', 'file'], {
      type: 'string',
      format: 'binary',
    });
  });
});
