import type { FastifyInstance } from 'fastify';
import type { GetReliabilityHandler } from '../../app/GetReliability.js';

export function registerReliabilityRoute(
  app: FastifyInstance,
  handler: GetReliabilityHandler,
): void {
  app.get<{ Params: { userId: string }; Querystring: { as_of?: string } }>(
    '/api/users/:userId/reliability',
    async (request) => {
      const { userId, from, currency, score } = await handler.handle({
        userId: request.params.userId,
        asOf: request.query.as_of ?? '',
      });

      return {
        user_id: userId,
        from: from.toISOString().slice(0, 10),
        currency,
        reliability_index: score.index,
        score_band: score.band,
        metrics: {
          income_regularity: round2(score.metrics.incomeRegularity),
          income_coverage_ratio: round2(score.metrics.incomeCoverageRatio),
          essential_payments_consistency: round2(score.metrics.essentialPaymentsConsistency),
          good_months: score.metrics.goodMonths,
          negative_balance_days: score.metrics.negativeBalanceDays,
          late_fee_events: score.metrics.lateFeeEvents,
        },
        drivers: score.drivers,
      };
    },
  );
}

function round2(value: number | null): number | null {
  return value === null ? null : Math.round(value * 100) / 100;
}
