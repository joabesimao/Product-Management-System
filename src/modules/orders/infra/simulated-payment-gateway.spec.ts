import { SimulatedPaymentGateway } from './simulated-payment-gateway';

describe('SimulatedPaymentGateway', () => {
  const sut = new SimulatedPaymentGateway();
  const charge = { paymentId: 123456, amount: 59.7 };

  it.each([
    ['test_card_approved', 'APPROVED'],
    ['test_card_declined', 'DECLINED'],
    ['unknown', 'DECLINED'],
    [undefined, 'DECLINED'],
  ])('answers the card %s with %s', async (cardToken, status) => {
    await expect(
      sut.charge({ ...charge, method: 'CARD', cardToken }),
    ).resolves.toEqual({ status });
  });

  it('creates a different Pix code each time, marked as simulated', async () => {
    const first = await sut.charge({ ...charge, method: 'PIX' });
    const second = await sut.charge({ ...charge, method: 'PIX' });

    expect(first).toEqual({
      status: 'PENDING',
      code: expect.stringMatching(/^PIX-SIMULADO-[0-9a-f-]{36}$/) as string,
    });
    expect(second).not.toEqual(first);
  });

  it('creates a boleto line with the payment and the amount', async () => {
    await expect(sut.charge({ ...charge, method: 'BOLETO' })).resolves.toEqual({
      status: 'PENDING',
      code: '00090.00009 00001.234560 00000.000000 0 00000000005970',
    });
  });
});
