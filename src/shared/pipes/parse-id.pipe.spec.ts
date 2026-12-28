import { BadRequestException } from '@nestjs/common';
import { ParseIdPipe } from './parse-id.pipe';

describe('ParseIdPipe', () => {
  const sut = new ParseIdPipe();

  it.each([
    ['1', 1],
    ['42', 42],
    ['2147483647', 2147483647],
  ])('parses %s', (value, expected) => {
    expect(sut.transform(value)).toBe(expected);
  });

  it.each([
    'abc',
    '0',
    '-1',
    '1.5',
    '1e3',
    '0x10',
    ' 1',
    '01',
    '',
    '2147483648',
  ])('rejects "%s"', (value) => {
    expect(() => sut.transform(value)).toThrow(BadRequestException);
  });

  it('uses the validation error format', () => {
    expect.assertions(1);
    try {
      sut.transform('abc');
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toEqual({
        statusCode: 400,
        error: 'ValidationError',
        message: 'Validation failed',
        errors: ['id: must be a positive integer'],
      });
    }
  });
});
