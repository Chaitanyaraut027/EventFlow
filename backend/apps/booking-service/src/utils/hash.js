import crypto from 'node:crypto';

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        if (value[key] !== undefined) {
          acc[key] = canonicalize(value[key]);
        }
        return acc;
      }, {});
  }
  return value;
}

export function hashRequest(payload) {
  const normalized = JSON.stringify(canonicalize(payload ?? {}));
  return crypto.createHash('sha256').update(normalized).digest('hex');
}
