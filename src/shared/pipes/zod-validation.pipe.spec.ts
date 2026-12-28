import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

const schema = z.object({
  name: z.string().min(3),
  age: z.number().int(),
});

const captureError = (fn: () => unknown): unknown => {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the function to throw');
};

describe('ZodValidationPipe', () => {
  const sut = new ZodValidationPipe(schema);

  it('returns the parsed value when it is valid', () => {
    expect(sut.transform({ name: 'Ana', age: 30 })).toEqual({
      name: 'Ana',
      age: 30,
    });
  });

  it('strips unknown keys', () => {
    expect(sut.transform({ name: 'Ana', age: 30, isAdmin: true })).toEqual({
      name: 'Ana',
      age: 30,
    });
  });

  it('does not coerce numeric strings', () => {
    expect(() => sut.transform({ name: 'Ana', age: '30' })).toThrow(
      BadRequestException,
    );
  });

  it('lists every issue with its path', () => {
    const error = captureError(() => sut.transform({ name: 'A' }));

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      error: 'ValidationError',
      message: 'Validation failed',
      errors: [
        expect.stringMatching(/^name: /),
        expect.stringMatching(/^age: /),
      ],
    });
  });

  it('uses "body" when the issue has no path', () => {
    const error = captureError(() => sut.transform('not-an-object'));

    expect((error as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      error: 'ValidationError',
      message: 'Validation failed',
      errors: [expect.stringMatching(/^body: /)],
    });
  });
});
