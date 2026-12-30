import { STATUS_CODES } from 'node:http';
import type { FastifyError, FastifyInstance } from 'fastify';
import { ScoringWindowNotCovered, UserNotSynchronized } from '../../app/GetReliability.js';
import { BankingApiUnavailable, UserNotFound } from '../../domain/BankingApi.js';
import { InvalidAsOfDate } from '../../domain/ScoringWindow.js';
import { InvalidUserId } from '../../domain/UserId.js';

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof InvalidUserId || error instanceof InvalidAsOfDate) {
      return reply.code(400).send({ error: error.name, message: error.message });
    }

    if (error instanceof UserNotFound || error instanceof UserNotSynchronized) {
      return reply.code(404).send({ error: error.name, message: error.message });
    }
    if (error instanceof ScoringWindowNotCovered) {
      return reply.code(409).send({ error: error.name, message: error.message });
    }
    if (error instanceof BankingApiUnavailable) {
      request.log.error(error);
      return reply.code(502).send({ error: error.name, message: 'The Banking API is unavailable' });
    }

    const status = error.statusCode ?? 500;
    if (status < 500) {
      return reply.code(status).send({ error: STATUS_CODES[status], message: error.message });
    }

    request.log.error(error);
    return reply.code(500).send({ error: STATUS_CODES[500], message: 'Something went wrong' });
  });

  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send({
      error: STATUS_CODES[404],
      message: `Route ${request.method}:${request.url} not found`,
    }),
  );
}
