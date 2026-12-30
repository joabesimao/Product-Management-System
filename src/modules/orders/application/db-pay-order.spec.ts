import { NotFoundError } from '../../../shared/errors';
import type { Payment } from '../domain/payment';
import { DbPayOrder } from './db-pay-order';

const payment: Payment = {
  id: 5,
  method: 'CARD',
  status: 'PENDING',
  amount: 59.7,
  code: null,
  createdAt: new Date('2026-12-29T12:00:00.000Z'),
};

const makeSut = () => {
  const repository = {
    open: jest.fn().mockResolvedValue(payment),
    saveCode: jest.fn().mockResolvedValue({ ...payment, code: 'any_code' }),
    settle: jest.fn().mockResolvedValue({ ...payment, status: 'APPROVED' }),
  };
  const gateway = {
    charge: jest.fn().mockResolvedValue({ status: 'APPROVED' }),
  };
  return { sut: new DbPayOrder(repository, gateway), repository, gateway };
};

describe('DbPayOrder', () => {
  it('charges the order total and settles the answer', async () => {
    const { sut, repository, gateway } = makeSut();

    await expect(
      sut.pay(1, 10, { method: 'CARD', cardToken: 'any_token' }),
    ).resolves.toEqual({ ...payment, status: 'APPROVED' });
    expect(repository.open).toHaveBeenCalledWith(1, 10, 'CARD');
    expect(gateway.charge).toHaveBeenCalledWith({
      paymentId: 5,
      amount: 59.7,
      method: 'CARD',
      cardToken: 'any_token',
    });
    expect(repository.settle).toHaveBeenCalledWith(1, 10, 5, 'APPROVED');
  });

  it('keeps the payment open with its code while it waits', async () => {
    const { sut, repository, gateway } = makeSut();
    gateway.charge.mockResolvedValueOnce({
      status: 'PENDING',
      code: 'any_code',
    });

    await expect(sut.pay(1, 10, { method: 'PIX' })).resolves.toEqual({
      ...payment,
      code: 'any_code',
    });
    expect(repository.saveCode).toHaveBeenCalledWith(5, 'any_code');
    expect(repository.settle).not.toHaveBeenCalled();
  });

  it('charges nothing when the order does not exist', async () => {
    const { sut, repository, gateway } = makeSut();
    repository.open.mockResolvedValueOnce(null);

    await expect(sut.pay(1, 10, { method: 'PIX' })).rejects.toThrow(
      NotFoundError,
    );
    expect(gateway.charge).not.toHaveBeenCalled();
  });
});
