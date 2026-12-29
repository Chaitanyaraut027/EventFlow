import { env } from '../config/env.js';

export function createServiceProxy(baseUrl) {
  return async (req, res, next) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.UPSTREAM_TIMEOUT_MS);

    try {
      const targetUrl = `${baseUrl}${req.originalUrl}`;
      const headers = {
        'x-request-id': req.requestId,
      };

      if (req.headers['content-type']) {
        headers['content-type'] = req.headers['content-type'];
      }
      if (req.headers['idempotency-key']) {
        headers['idempotency-key'] = req.headers['idempotency-key'];
      }
      if (req.user) {
        headers['x-user-id'] = req.user.id;
        headers['x-user-role'] = req.user.role;
      }

      const hasBody = !['GET', 'HEAD'].includes(req.method);
      const upstreamRes = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: hasBody && req.body !== undefined ? JSON.stringify(req.body) : undefined,
        signal: controller.signal,
      });

      const contentType = upstreamRes.headers.get('content-type') || 'application/json';
      res.status(upstreamRes.status).setHeader('content-type', contentType);

      const text = await upstreamRes.text();
      return res.send(text);
    } catch (err) {
      if (err.name === 'AbortError') {
        return res.status(504).json({
          success: false,
          message: 'Upstream service timed out',
          error: { code: 'GATEWAY_TIMEOUT' },
        });
      }
      return res.status(503).json({
        success: false,
        message: 'Upstream service unavailable',
        error: { code: 'SERVICE_UNAVAILABLE' },
      });
    } finally {
      clearTimeout(timeout);
    }
  };
}
