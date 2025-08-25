// Development server for local testing
// Simple HTTP server using Node.js built-ins

import { createServer } from 'node:http';
import app from './index.js';

const port = Number(process.env.PORT) || 3000;

console.log(`🚀 Development server starting on port ${port}`);
console.log(`📖 API Documentation: http://localhost:${port}/docs`);
console.log(`🏥 Health Check: http://localhost:${port}/health`);

const server = createServer(async (req, res) => {
  let body: ArrayBuffer | undefined;
  
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks: Uint8Array[] = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).buffer;
  }

  const response = await app.fetch(new Request(`http://localhost:${port}${req.url}`, {
    method: req.method,
    headers: req.headers as any,
    body,
  }));

  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    res.setHeader(name, value);
  });

  const responseBody = await response.arrayBuffer();
  res.end(Buffer.from(responseBody));
});

server.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});