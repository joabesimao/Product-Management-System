import { PipeTransform } from '@nestjs/common';
import { ZodType } from 'zod';
import { ValidationException } from './validation-exception';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new ValidationException(
        result.error.issues.map(
          (issue) =>
            `${issue.path.map(String).join('.') || 'body'}: ${issue.message}`,
        ),
      );
    }

    return result.data;
  }
}
