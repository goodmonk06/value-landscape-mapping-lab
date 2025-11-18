import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { logger } from './logger';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    super(404, message, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(409, message, 'CONFLICT', details);
    this.name = 'ConflictError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, message, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(403, message, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  };
}

export function errorHandler(
  error: Error | FastifyError | AppError,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  const isDevelopment = process.env.NODE_ENV !== 'production';

  // Zod validation errors
  if (error instanceof ZodError) {
    const response: ErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: error.errors,
      },
    };
    reply.status(400).send(response);
    return;
  }

  // Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const response: ErrorResponse = {
        error: {
          code: 'CONFLICT',
          message: 'A record with this unique field already exists',
          details: error.meta,
        },
      };
      reply.status(409).send(response);
      return;
    }

    if (error.code === 'P2025') {
      const response: ErrorResponse = {
        error: {
          code: 'NOT_FOUND',
          message: 'Record not found',
        },
      };
      reply.status(404).send(response);
      return;
    }

    logger.error({ err: error, prismaCode: error.code }, 'Prisma error');
    const response: ErrorResponse = {
      error: {
        code: 'DATABASE_ERROR',
        message: 'Database operation failed',
        ...(isDevelopment && { details: error.message }),
      },
    };
    reply.status(500).send(response);
    return;
  }

  // App errors
  if (error instanceof AppError) {
    const response: ErrorResponse = {
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.message,
        ...(error.details && { details: error.details }),
        ...(isDevelopment && error.stack && { stack: error.stack }),
      },
    };
    reply.status(error.statusCode).send(response);
    return;
  }

  // Fastify errors
  if ('statusCode' in error && typeof error.statusCode === 'number') {
    const response: ErrorResponse = {
      error: {
        code: 'code' in error && typeof error.code === 'string' ? error.code : 'ERROR',
        message: error.message,
        ...(isDevelopment && error.stack && { stack: error.stack }),
      },
    };
    reply.status(error.statusCode).send(response);
    return;
  }

  // Generic errors
  logger.error({ err: error }, 'Unhandled error');
  const response: ErrorResponse = {
    error: {
      code: 'INTERNAL_ERROR',
      message: isDevelopment ? error.message : 'An internal error occurred',
      ...(isDevelopment && error.stack && { stack: error.stack }),
    },
  };
  reply.status(500).send(response);
}
