import type { FastifyInstance } from 'fastify';
import type { GetReliabilityHandler } from '../../app/GetReliability.js';

export function registerReliabilityRoute(
  app: FastifyInstance,
  handler: GetReliabilityHandler,
): void {
  app.get<{ Params: { userId: string }; Querystring: { as_of?: string } }>(
    '/api/users/:userId/reliability',
    async (request) => {
      const result = await handler.handle({
        userId: request.params.userId,
        asOf: request.query.as_of ?? '',
      });

      return {
        user_id: result.userId,
        from: result.from.toISOString().slice(0, 10),
        currency: result.currency,
        reliability_index: result.reliabilityIndex,
        score_band: result.scoreBand,
        metrics: {
          income_regularity: round2(result.metrics.incomeRegularity),
          income_coverage_ratio:
            result.metrics.incomeCoverageRatio === null
              ? null
              : round2(result.metrics.incomeCoverageRatio),
          essential_payments_consistency: result.metrics.essentialPaymentsConsistency,
          good_months: result.metrics.goodMonths,
          negative_balance_days: result.metrics.negativeBalanceDays,
          late_fee_events: result.metrics.lateFeeEvents,
        },
        drivers: result.drivers,
      };
    },
  );
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
