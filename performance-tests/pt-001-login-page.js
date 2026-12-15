
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '30s', target: 50 },
    { duration: '30s', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 100 },
    { duration: '10s', target: 0 },
  ],
};

export default function () {
  http.get('http://127.0.0.1:8000/login');
  sleep(1);
}

export function handleSummary(data) {
  return {
    'performance-tests/pt-001-result.json':
      JSON.stringify(data, null, 2),
  };
}
