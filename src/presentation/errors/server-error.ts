export class ServerError extends Error {
  constructor(cause?: unknown) {
    super('Internal server error', { cause });
    this.name = 'ServerError';
  }
}
