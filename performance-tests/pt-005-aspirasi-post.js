
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,
  iterations: 1,
};

const BASE_URL = 'http://127.0.0.1:8000';

export default function () {
  const jar = http.cookieJar();

  // 1. Buka halaman login
  const loginPage = http.get(`${BASE_URL}/login`);

  if (!check(loginPage, {
    'halaman login terbuka': (r) => r.status === 200,
  })) return;

  // 2. Ambil cookie CSRF
  let cookies = jar.cookiesForURL(BASE_URL);
  let xsrf = cookies['XSRF-TOKEN']?.[0];

  if (!xsrf) {
    console.error('Cookie XSRF-TOKEN tidak ditemukan.');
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

  console.log(`Login status: ${login.status}`);

  if (![302, 303].includes(login.status)) {
    console.error('Login gagal. Aspirasi tidak dikirim.');
    return;
  }

  // 4. Buka portal aspirasi
  const portal = http.get(`${BASE_URL}/portal/aspirasi`);

  if (!check(portal, {
    'portal aspirasi berhasil dibuka': (r) => r.status === 200,
  })) return;

  sleep(1);

  // 5. Ambil token CSRF terbaru
  cookies = jar.cookiesForURL(BASE_URL);
  xsrf = cookies['XSRF-TOKEN']?.[0];

  if (!xsrf) {
    console.error('Cookie CSRF setelah membuka portal tidak ditemukan.');
    return;
  }

  // 6. Kirim aspirasi
  const response = http.post(
    `${BASE_URL}/portal/aspirasi`,
    {
      kategori: 'Akademik',
      judul: 'Uji Performa PT-005',
      isi: 'Aspirasi dummy untuk pengujian performa.',
      anonim: '0',
    },
    {
      redirects: 0,
      headers: {
        'X-XSRF-TOKEN': decodeURIComponent(xsrf),
        'Accept': 'text/html,application/xhtml+xml',
      },
    }
  );

  console.log(`Kirim aspirasi status: ${response.status}`);

  check(response, {
    'aspirasi berhasil diproses': (r) =>
      [302, 303].includes(r.status),
  });
}
