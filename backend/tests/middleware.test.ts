import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { env } from '../src/config';
import { authenticate, authorize, errorHandler, validate } from '../src/middleware';
import {
  AppError,
  comparePassword,
  hashPassword,
  sendSuccess,
  signAccessToken,
} from '../src/utils';

function buildTestApp() {
  const testApp = express();
  testApp.use(express.json());

  const createItemSchema = z.object({
    body: z.object({
      title: z.string().trim().min(3),
      budget: z.coerce.number().positive(),
    }),
    query: z
      .object({
        page: z.coerce.number().int().positive().default(1),
      })
      .optional(),
  });

  testApp.get('/protected', authenticate, (req, res) => {
    sendSuccess(res, { user: req.user }, 'Authenticated');
  });

  testApp.get('/admin-only', authenticate, authorize('SUPER_ADMIN'), (req, res) => {
    sendSuccess(res, { role: req.user?.role }, 'Admin access granted');
  });

  testApp.get(
    '/company-or-admin',
    authenticate,
    authorize('COMPANY', 'SUPER_ADMIN'),
    (req, res) => {
      sendSuccess(res, { role: req.user?.role }, 'Access granted');
    }
  );

  testApp.post('/validated', validate(createItemSchema), (req, res) => {
    sendSuccess(
      res,
      { body: req.body, validatedQuery: req.validated?.query },
      'Validated',
      201
    );
  });

  testApp.get('/app-error', () => {
    throw new AppError('Resource conflict', 409, { code: 'DUPLICATE' });
  });

  testApp.get('/unexpected-error', () => {
    throw new Error('Unexpected database failure');
  });

  testApp.use(errorHandler);
  return testApp;
}

describe('Middlewares, Auth, Validation, and Error Handler', () => {
  const testApp = buildTestApp();

  it('rejects requests without Bearer token with 401', async () => {
    const res = await request(testApp).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      success: false,
      data: null,
      message: 'Authentication token is missing or malformed',
    });
  });

  it('rejects invalid and expired JWT tokens with 401', async () => {
    const invalidRes = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer not-a-valid-jwt');

    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.success).toBe(false);
    expect(invalidRes.body.message).toBe('Invalid authentication token');

    const expiredToken = jwt.sign(
      { id: 'u1', email: 'a@b.com', role: 'STUDENT' },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toBe('Authentication token has expired');
  });

  it('attaches req.user on valid token and enforces authorize(role)', async () => {
    const studentToken = signAccessToken({
      id: 'stu_1',
      email: 'student@memoire.dz',
      role: 'STUDENT',
    });
    const adminToken = signAccessToken({
      id: 'adm_1',
      email: 'admin@memoire.dz',
      role: 'SUPER_ADMIN',
    });

    const meRes = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body).toEqual({
      success: true,
      data: {
        user: {
          id: 'stu_1',
          email: 'student@memoire.dz',
          role: 'STUDENT',
        },
      },
      message: 'Authenticated',
    });

    const forbiddenRes = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({
      success: false,
      data: null,
      message: 'You do not have permission to access this resource',
    });

    const adminRes = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data).toEqual({ role: 'SUPER_ADMIN' });

    const multiRoleRes = await request(testApp)
      .get('/company-or-admin')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(multiRoleRes.status).toBe(200);
  });

  it('validates payloads with Zod and returns unified 400 validation errors', async () => {
    const badRes = await request(testApp)
      .post('/validated')
      .send({ title: 'ab', budget: -5 });

    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.message).toBe('Validation failed');
    expect(Array.isArray(badRes.body.data.errors)).toBe(true);
    expect(badRes.body.data.errors.length).toBeGreaterThanOrEqual(2);

    const goodRes = await request(testApp)
      .post('/validated?page=2')
      .send({ title: '  Build API  ', budget: '750' });

    expect(goodRes.status).toBe(201);
    expect(goodRes.body).toEqual({
      success: true,
      data: {
        body: { title: 'Build API', budget: 750 },
        validatedQuery: { page: 2 },
      },
      message: 'Validated',
    });
  });

  it('formats AppError, malformed JSON, and unexpected errors consistently', async () => {
    const appErrRes = await request(testApp).get('/app-error');
    expect(appErrRes.status).toBe(409);
    expect(appErrRes.body).toEqual({
      success: false,
      data: { code: 'DUPLICATE' },
      message: 'Resource conflict',
    });

    const jsonErrRes = await request(testApp)
      .post('/validated')
      .set('Content-Type', 'application/json')
      .send('{ invalid json');
    expect(jsonErrRes.status).toBe(400);
    expect(jsonErrRes.body).toEqual({
      success: false,
      data: null,
      message: 'Malformed JSON request body',
    });

    const unexpectedRes = await request(testApp).get('/unexpected-error');
    expect(unexpectedRes.status).toBe(500);
    expect(unexpectedRes.body).toEqual({
      success: false,
      data: null,
      message: 'Unexpected database failure',
    });
  });

  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('SecretPass123!');
    expect(hash).not.toBe('SecretPass123!');
    expect(await comparePassword('SecretPass123!', hash)).toBe(true);
    expect(await comparePassword('WrongPass', hash)).toBe(false);
  });
});
