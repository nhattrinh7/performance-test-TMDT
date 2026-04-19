/**
 * Smoke Test - Kiểm tra cơ bản hệ thống TMDT
 *
 * Mục đích: Chạy nhanh với tải rất nhẹ để đảm bảo các API hoạt động bình thường
 * trước khi bắn tải nặng (load test / stress test).
 *
 * Kịch bản: User đăng nhập → Xem chi tiết 1 sản phẩm
 *
 * Chạy: docker run --rm -i --network performance-test_test -v "d:\tmdt\performance-test\scripts:/scripts" -e K6_PROMETHEUS_RW_SERVER_URL=http://k6-prometheus:9090/api/v1/write -e K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true grafana/k6 run -o experimental-prometheus-rw /scripts/smoke-test.js
 * grafana/k6: docker image của k6
 * 
 * run -o experimental-prometheus-rw: Lệnh chạy K6 với output mode Prometheus Remote Write 
 * (ko chỉ in kết quả chạy ra màn hình, còn mỗi 5 giây gom tất cả metric bắn sang Prometheus theo giao thức Remote Write)
 * 
 * /scripts/smoke-test.js: Đường dẫn đến file kịch bản
 */

import http from 'k6/http';
import { check, sleep } from 'k6';

// ============ CẤU HÌNH ============

// Kong API Gateway - gọi qua Host (vì K6 không cùng network với BE)
const BASE_URL = 'https://api.szone.top';

// Tài khoản test (đảm bảo tài khoản này đã tồn tại trong DB và đã verify email)
const TEST_EMAIL = 'trinhminhnhatym@gmail.com';
const TEST_PASSWORD = 'trinhminhnhat3107';

// Product ID có sẵn trong DB (thay bằng ID thật)
const SAMPLE_PRODUCT_ID = 'fb21a9b6-c775-4cc2-a1d0-88877f4da82f';

export const options = {
  // Smoke test: chỉ cần 1-5 user chạy rất nhẹ
  vus: 3,
  duration: '30s',

  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% request dưới 1 giây
    http_req_failed: ['rate<0.05'],    // Tỉ lệ lỗi dưới 5%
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
      'login: có accessToken': (r) => {
        try { return r.json('data.accessToken') !== undefined; }
        catch { return false; }
      },
    });

    if (!loginOk) {
      console.error(`Login failed: ${loginRes.status} - ${loginRes.body}`);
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

  sleep(1); // Giả lập user suy nghĩ, user cũng thao tác cũng mất thời gian mà, phải giả cho giống

  // --- Bước 2: Xem chi tiết 1 sản phẩm ---
  const detailRes = http.get(
    `${BASE_URL}/api/v1/products/${SAMPLE_PRODUCT_ID}`,
    authHeaders,
  );

  check(detailRes, {
    'product detail: status 200': (r) => r.status === 200,
  });

  sleep(1);
}
