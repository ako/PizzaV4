const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-112 Random payment failure rate', () => {
  test('is zero: approving methods never fail, failing cards always do', async () => {
    const failed = query("SELECT a.TestCard AS card, a.Method AS method, a.FailureCode AS code FROM Orders.PaymentAttempt AS a WHERE a.Status = 'FAILED'");
    const codes = { VISA_0002: 'DECLINED', VISA_9995: 'INSUFFICIENT_FUNDS', AMEX_0005: 'GATEWAY_TIMEOUT' };
    for (const { card, method, code } of failed) {
      expect(method).toBe('CARD');
      expect(code).toBe(codes[card]);
    }
    const paid = query("SELECT a.TestCard AS card FROM Orders.PaymentAttempt AS a WHERE a.Status IN ('SUCCEEDED', 'REFUNDED') AND a.TestCard IN ('VISA_0002', 'VISA_9995', 'AMEX_0005')");
    expect(paid).toHaveLength(0);
  });
});
