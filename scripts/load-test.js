/**
 * Load Test - Test tải cho hệ thống TMDT
 *
 * Mục đích: Đo lường năng lực xử lý của hệ thống dưới tải bình thường đến cao.
 * Tăng dần số user từ 0 → 45 → 90, giữ ổn định, rồi hạ dần về 0.
 *
 * Kịch bản: User đăng nhập → Xem sản phẩm → Xem chi tiết
 *
 * Chạy: docker run --rm -i --network performance-test_test -v "d:\tmdt\performance-test\scripts:/scripts" -e K6_PROMETHEUS_RW_SERVER_URL=http://k6-prometheus:9090/api/v1/write -e K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true grafana/k6 run -o experimental-prometheus-rw /scripts/load-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';

// ============ CẤU HÌNH ============

const BASE_URL = 'https://api.szone.top';

const TEST_EMAIL = 'trinhminhnhatym@gmail.com';
const TEST_PASSWORD = 'trinhminhnhat3107';
const SAMPLE_PRODUCT_ID = 'fb21a9b6-c775-4cc2-a1d0-88877f4da82f';

export const options = {
  stages: [
    { duration: '10s', target: 45 },  // Ramp-up: 0 → 45 users trong 10s
    { duration: '30s', target: 45 },  // Giữ ổn định 45 users trong 30s
    { duration: '10s', target: 90 },  // Tăng tiếp lên 90 users trong 10s
    { duration: '30s', target: 90 },  // Giữ ổn định 90 users trong 30s
    { duration: '10s', target: 0 },   // Ramp-down: hạ dần về 0 trong 10s
  ],

  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% request phải dưới 500ms
    http_req_failed: ['rate<0.01'],    // Tỉ lệ lỗi dưới 1%
  },
};

// ============ KỊCH BẢN ============
// K6 cô lập bộ nhớ của từng VU. Biến vuToken ở đây sẽ được tạo lại mới cho mỗi VU.
let vuToken = null;

export default function () {
  // Nếu VU này chưa có token thì bắt nó đăng nhập 1 lần
  if (!vuToken) {
    const loginRes = http.post(
      `${BASE_URL}/api/v1/auth/login`,
      JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
      { headers: { 'Content-Type': 'application/json' } },
    );

    const loginOk = check(loginRes, {
      'login: status 200': (r) => r.status === 200,
    });

    if (!loginOk) {
      sleep(1);
      return;
    }

    vuToken = loginRes.json('data.accessToken');
  }

  const authHeaders = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${vuToken}`,
    },
  };

  sleep(5);

  // --- Bước 2: Xem chi tiết sản phẩm ---
  const detailRes = http.get(
    `${BASE_URL}/api/v1/products/${SAMPLE_PRODUCT_ID}`,
    authHeaders,
  );

  check(detailRes, {
    'product detail: status 200': (r) => r.status === 200,
  });

  sleep(7);

  // --- Bước 3: Xem số dư ví ---
  const walletRes = http.get(
    `${BASE_URL}/api/v1/users/wallet`,
    authHeaders,
  );

  check(walletRes, {
    'wallet balance: status 200': (r) => r.status === 200,
  });

  sleep(7);
}
