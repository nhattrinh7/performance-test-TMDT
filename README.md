# Performance Test - TMDT

Bộ công cụ test hiệu năng Backend bằng K6 + Prometheus + Grafana.

## Cấu trúc thư mục

```
performance-test/
├── docker-compose.yml              # Prometheus + Grafana
├── grafana/
│   └── provisioning/
│       └── datasources/
│           └── datasource.yml      # Auto kết nối Grafana → Prometheus
├── scripts/
│   ├── smoke-test.js               # Test nhẹ (3 VUs, 30s) kiểm tra hệ thống sống
│   └── load-test.js                # Test tải (50→100 VUs, 9 phút)
└── README.md
```

## Cách chạy

### Bước 1: Bật Prometheus + Grafana
```bash
cd d:\tmdt\performance-test
docker compose up -d
```

### Bước 2: Import Dashboard K6 vào Grafana
1. Mở http://localhost:4000 (không cần đăng nhập)
2. Vào **Dashboards** → **New** → **Import**
3. Nhập ID: **20108** → **Load** → Chọn data source **Prometheus** → **Import**

### Bước 3: Chạy K6: Chạy lệnh trong CLI của Docker Desktop

**Smoke Test (nhẹ, kiểm tra hệ thống):**
```bash
docker run --rm -i --network performance-test_test -v "d:\tmdt\performance-test\scripts:/scripts" -e K6_PROMETHEUS_RW_SERVER_URL=http://k6-prometheus:9090/api/v1/write -e K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true grafana/k6 run -o experimental-prometheus-rw /scripts/smoke-test.js
```

**Load Test (nặng, đo sức chịu tải):**
```bash
docker run --rm -i --network performance-test_test -v "d:\tmdt\performance-test\scripts:/scripts" -e K6_PROMETHEUS_RW_SERVER_URL=http://k6-prometheus:9090/api/v1/write -e K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true grafana/k6 run -o experimental-prometheus-rw /scripts/load-test.js
```

### Bước 4: Xem kết quả
Mở http://localhost:4000 → chọn Dashboard K6 → xem biểu đồ realtime.

## Lưu ý
- **Sửa tài khoản test:** Mở file `scripts/smoke-test.js` hoặc `load-test.js`, thay `TEST_EMAIL`, `TEST_PASSWORD` và `SAMPLE_PRODUCT_ID` bằng dữ liệu thật trong DB.
- **Network:** Tên network mặc định là `performance-test_test` (Docker tự thêm prefix tên thư mục).
- **Dọn dẹp:** Chạy `docker compose down` để tắt Prometheus + Grafana.
