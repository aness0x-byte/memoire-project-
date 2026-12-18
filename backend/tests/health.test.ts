import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';

describe('Health & Fallback Routes', () => {
  it('GET /api/health returns unified 200 response with diagnostics and helmet headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body).toMatchObject({
      success: true,
      message: 'Server is healthy',
      data: {
        status: 'ok',
        environment: 'test',
        version: '1.0.0',
      },
    });
    expect(typeof res.body.data.uptime).toBe('number');
    expect(typeof res.body.data.timestamp).toBe('string');
  });

  it('returns unified 404 response for unknown routes', async () => {
    const res = await request(app).get('/api/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      data: null,
      message: 'Route GET /api/non-existent-route not found',
    });
  });
});
