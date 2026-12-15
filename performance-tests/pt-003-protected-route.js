
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 0 },
  ],
};

const BASE_URL = 'http://127.0.0.1:8000';
const DASHBOARD = `${BASE_URL}/portal/dashboard`;

export default function () {
  const response = http.get(DASHBOARD, {
    redirects: 0,
  });

  check(response, {
    'Dashboard merespons HTTP 200': (r) => r.status === 200,
    'Tidak dialihkan ke halaman login': (r) =>
      !r.url.includes('/login'),
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'performance-tests/pt-003-result.json':
      JSON.stringify(data, null, 2),
  };
}
