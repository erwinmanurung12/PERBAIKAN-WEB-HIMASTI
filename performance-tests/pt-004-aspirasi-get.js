
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 0 },
  ],
};

const URL = 'http://127.0.0.1:8000/aspirasi';

export default function () {
  const response = http.get(URL);

  check(response, {
    'Aspirasi merespons HTTP 200': (r) => r.status === 200,
    'Respons tidak kosong': (r) => r.body.length > 0,
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'performance-tests/pt-004-result.json':
      JSON.stringify(data, null, 2),
  };
}

