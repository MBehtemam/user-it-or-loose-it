// Mobile English Learning App API
// Built with Hono + OpenAPI + Supabase + Drizzle ORM
// Deployed on Vercel serverless functions

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { swaggerUI } from '@hono/swagger-ui';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { testConnection } from './db/index.js';
import { wordsRoutes } from './routes/words.js';
import { conversationsRoutes } from './routes/conversations.js';
import { profileRoutes } from './routes/profiles.js';

// Initialize Hono app
const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://localhost:8081', 'http://192.168.1.193:3000', 'http://192.168.1.193:8081', 'exp://192.168.1.*'],
  credentials: true,
}));

// Health check endpoint
const healthSchema = z.object({
  status: z.string(),
  timestamp: z.string(),
  database: z.boolean(),
});

app.get('/health', async (c) => {
    const dbConnected = await testConnection();
    
    return c.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: dbConnected,
    });
  }
);

// API Routes
app.route('/api/words', wordsRoutes);
app.route('/api/conversations', conversationsRoutes);
app.route('/api/profiles', profileRoutes);

// Simple OpenAPI specification
const openAPISpec = {
  openapi: '3.1.0',
  info: {
    title: 'Mobile English Learning API',
    description: 'API for mobile English learning app with AI conversation generation',
    version: '1.0.0',
    contact: {
      name: 'API Support',
      email: 'support@example.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000',
      description: process.env.VERCEL_ENV === 'production' ? 'Production server' : 'Development server',
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        description: 'Check API and database status',
        responses: {
          '200': {
            description: 'API is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    timestamp: { type: 'string' },
                    database: { type: 'boolean' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/words/search': {
      get: {
        tags: ['Words'],
        summary: 'Search words',
        description: 'Search for words with pagination and difficulty filtering',
        parameters: [
          {
            name: 'q',
            in: 'query',
            required: true,
            description: 'Search query',
            schema: { type: 'string' },
          },
          {
            name: 'difficulty',
            in: 'query',
            description: 'Difficulty level (1-3)',
            schema: { type: 'integer', minimum: 1, maximum: 3 },
          },
          {
            name: 'limit',
            in: 'query',
            description: 'Number of results',
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
          },
        ],
        responses: {
          '200': {
            description: 'Search results',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    words: { type: 'array', items: { type: 'object' } },
                    total: { type: 'number' },
                    hasMore: { type: 'boolean' },
                    query: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
};

// Serve OpenAPI documentation
app.get('/openapi.json', (c) => c.json(openAPISpec));

// Swagger UI
app.get('/docs', swaggerUI({ url: '/openapi.json' }));

// Root endpoint
app.get('/', (c) => {
  return c.json({
    message: '🚀 Mobile English Learning API',
    version: '1.0.0',
    docs: '/docs',
    health: '/health',
  });
});

// Error handler
app.onError((err, c) => {
  console.error('API Error:', err);
  return c.json({
    error: 'Internal Server Error',
    message: err.message || 'Something went wrong',
  }, 500);
});

// 404 handler
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist',
  }, 404);
});

// Export for Vercel serverless deployment
export default app;
export type ApiType = typeof app;