import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { MAX_INT4 } from '../constants/int4';

@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^[1-9]\d*$/.test(value) ? Number(value) : NaN;

    if (!Number.isSafeInteger(id) || id > MAX_INT4) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: ['id: must be a positive integer'],
      });
    }

    return id;
  }
}
