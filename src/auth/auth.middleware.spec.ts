import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { AuthMiddleware } from './auth.middleware';

const secret = 'any_secret';

const makeRequest = (authorization?: string) =>
  ({ headers: { authorization } }) as Request;

const makeSut = () => {
  const jwtService = new JwtService({ secret });
  const sut = new AuthMiddleware(jwtService);
  const next = jest.fn();
  const token = jwtService.sign({ sub: 1 });
  return { sut, next, token };
};

describe('AuthMiddleware', () => {
  it('Should call next with a valid Bearer token', () => {
    const { sut, next, token } = makeSut();
    sut.use(makeRequest(`Bearer ${token}`), {} as Response, next);
    expect(next).toHaveBeenCalled();
  });

  it('Should accept the scheme in any case', () => {
    const { sut, next, token } = makeSut();
    sut.use(makeRequest(`bearer ${token}`), {} as Response, next);
    expect(next).toHaveBeenCalled();
  });

  it('Should throw 401 without the authorization header', () => {
    const { sut, next } = makeSut();
    expect(() => sut.use(makeRequest(), {} as Response, next)).toThrow(
      UnauthorizedException,
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('Should throw 401 when the token is sent without the Bearer scheme', () => {
    const { sut, next, token } = makeSut();
    expect(() => sut.use(makeRequest(token), {} as Response, next)).toThrow(
      UnauthorizedException,
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('Should throw 401 with an invalid token', () => {
    const { sut, next } = makeSut();
    expect(() =>
      sut.use(makeRequest('Bearer invalid_token'), {} as Response, next),
    ).toThrow(UnauthorizedException);
    expect(next).not.toHaveBeenCalled();
  });

  it('Should throw 401 with a token signed by another secret', () => {
    const { sut, next } = makeSut();
    const foreignToken = new JwtService({ secret: 'other_secret' }).sign({
      sub: 1,
    });
    expect(() =>
      sut.use(makeRequest(`Bearer ${foreignToken}`), {} as Response, next),
    ).toThrow(UnauthorizedException);
    expect(next).not.toHaveBeenCalled();
  });
});
