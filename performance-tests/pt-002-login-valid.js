
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const loginDuration = new Trend('login_duration');

export const options = {
  scenarios: {
    login_test: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 1,
      maxDuration: '60s',
    },
  },
};

const BASE_URL = 'http://127.0.0.1:8000';

export default function () {
  // Ambil halaman login dan session cookie
  const page = http.get(`${BASE_URL}/login`);

  check(page, {
    'Halaman login berhasil dibuka': (r) => r.status === 200,
  });

  if (page.status !== 200) {
    return;
  }

  // Ambil CSRF token dari cookie Laravel
  const xsrf = page.cookies['XSRF-TOKEN']?.[0]?.value;

  if (!xsrf) {
    console.error('XSRF-TOKEN tidak ditemukan');
    return;
  }

  const payload = JSON.stringify({
    username: __ENV.K6_USERNAME,
    password: __ENV.K6_PASSWORD,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-XSRF-TOKEN': decodeURIComponent(xsrf),
    },
    redirects: 0,
  };

  // Jalankan proses login
  const response = http.post(
    `${BASE_URL}/login/pengurus`,
    payload,
    params
  );

  loginDuration.add(response.timings.duration);

  check(response, {
    'Login mendapat respons HTTP': (r) =>
      r.status >= 200 && r.status < 400,
    'Tidak ada pesan login gagal': (r) =>
      !r.body.includes('Username atau kata sandi salah'),
  });

  console.log(`Login status: ${response.status}`);
  console.log(`Login response time: ${response.timings.duration} ms`);

  sleep(1);
}

export function handleSummary(data) {
  return {
    'performance-tests/pt-002-result.json':
      JSON.stringify(data, null, 2),
  };
}
