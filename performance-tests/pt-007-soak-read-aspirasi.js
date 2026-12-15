
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    soak_test: {
      executor: 'constant-vus',
      vus: 10,
      duration: '5m',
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
  const cookies = jar.cookiesForURL(BASE_URL);
  const xsrf = cookies['XSRF-TOKEN']?.[0];

  if (!xsrf) {
    console.error('Cookie CSRF tidak ditemukan.');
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

  if (!check(login, {
    'login anggota berhasil': (r) =>
      [302, 303].includes(r.status),
  })) return;

  // 4. Baca halaman aspirasi anggota
  const portal = http.get(`${BASE_URL}/portal/aspirasi`);

  check(portal, {
    'portal aspirasi berhasil dibuka': (r) => r.status === 200,
  });

  // 5. Baca halaman aspirasi publik
  const publicPage = http.get(`${BASE_URL}/aspirasi`);

  check(publicPage, {
    'halaman aspirasi publik berhasil dibuka': (r) =>
      r.status === 200,
  });

  sleep(2);
}
