
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    anggota: {
      executor: 'constant-vus',
      exec: 'testAnggota',
      vus: 3,
      duration: '1m',
    },
    pengurus: {
      executor: 'constant-vus',
      exec: 'testPengurus',
      vus: 3,
      duration: '1m',
    },
    admin: {
      executor: 'constant-vus',
      exec: 'testAdmin',
      vus: 4,
      duration: '1m',
    },
  },
};

const BASE_URL = 'http://127.0.0.1:8000';

function getCsrf(jar) {
  const cookies = jar.cookiesForURL(BASE_URL);
  const token = cookies['XSRF-TOKEN']?.[0];
  return token ? decodeURIComponent(token) : null;
}

function loginAnggota(jar) {
  const page = http.get(`${BASE_URL}/login`);
  if (page.status !== 200) return false;

  const token = getCsrf(jar);
  if (!token) return false;

  const login = http.post(
    `${BASE_URL}/login/anggota`,
    {
      sdi_identifier: __ENV.MEMBER_ID,
      password: __ENV.MEMBER_PASSWORD,
    },
    {
      redirects: 0,
      headers: {
        'X-XSRF-TOKEN': token,
        Accept: 'text/html',
      },
    }
  );

  return [302, 303].includes(login.status);
}

function loginPengurus(jar, username, password) {
  const page = http.get(`${BASE_URL}/login`);
  if (page.status !== 200) return false;

  const token = getCsrf(jar);
  if (!token) return false;

  const login = http.post(
    `${BASE_URL}/login/pengurus`,
    { username, password },
    {
      redirects: 0,
      headers: {
        'X-XSRF-TOKEN': token,
        Accept: 'text/html',
      },
    }
  );

  return [302, 303].includes(login.status);
}

export function testAnggota() {
  const jar = http.cookieJar();

  if (!check(loginAnggota(jar), {
    'anggota: login berhasil': v => v === true,
  })) return;

  const response = http.get(`${BASE_URL}/portal/aspirasi`);

  check(response, {
    'anggota: portal aspirasi terbuka': r => r.status === 200,
  });

  sleep(1);
}

export function testPengurus() {
  const jar = http.cookieJar();

  if (!check(loginPengurus(
    jar,
    __ENV.PENGURUS_USERNAME,
    __ENV.PENGURUS_PASSWORD
  ), {
    'pengurus: login berhasil': v => v === true,
  })) return;

  const response = http.get(`${BASE_URL}/admin/dashboard`);

  check(response, {
    'pengurus: dashboard terbuka': r => r.status === 200,
  });

  sleep(1);
}

export function testAdmin() {
  const jar = http.cookieJar();

  if (!check(loginPengurus(
    jar,
    __ENV.ADMIN_USERNAME,
    __ENV.ADMIN_PASSWORD
  ), {
    'admin: login berhasil': v => v === true,
  })) return;

  const response = http.get(`${BASE_URL}/admin/dashboard`);

  check(response, {
    'admin: dashboard terbuka': r => r.status === 200,
  });

  sleep(1);
}
