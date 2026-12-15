
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    spike_test: {
      executor: 'ramping-vus',
      startVUs: 1,
        stages: [
          { duration: '5s', target: 50 },
          { duration: '30s', target: 50 },
          { duration: '5s', target: 1 },
          { duration: '10s', target: 1 },
        ],
      gracefulRampDown: '5s',
    },
  },
};

const BASE_URL = 'http://127.0.0.1:8000';

export default function () {
  const jar = http.cookieJar();

  // 1. Buka halaman login
  const loginPage = http.get(`${BASE_URL}/login`);

  if (!check(loginPage, {
    'halaman login terbuka': (r) => r.status === 200,
  })) return;

  // 2. Ambil CSRF
  let cookies = jar.cookiesForURL(BASE_URL);
  let xsrf = cookies['XSRF-TOKEN']?.[0];

  if (!xsrf) {
    console.error('CSRF login tidak ditemukan');
    return;
  }

  // 3. Login anggota
  const login = http.post(
    `${BASE_URL}/login/anggota`,
    {
      sdi_identifier: __ENV.MEMBER_ID,
      password: __ENV.MEMBER_PASSWORD,
    },
    {
      redirects: 0,
      headers: {
        'X-XSRF-TOKEN': decodeURIComponent(xsrf),
        'Accept': 'text/html,application/xhtml+xml',
      },
    }
  );

  const loginOK = check(login, {
    'login anggota berhasil': (r) =>
      [302, 303].includes(r.status),
  });

  if (!loginOK) return;

  // 4. Akses portal anggota
  const portal = http.get(`${BASE_URL}/portal/aspirasi`);

  check(portal, {
    'portal aspirasi berhasil dibuka': (r) => r.status === 200,
  });

  sleep(1);
}
