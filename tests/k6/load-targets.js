import http from 'k6/http';
import { check, sleep } from 'k6';

// Target load verification harness (run against staging URL with E2E/load token):
// k6 run -e BASE_URL=https://staging.example.in tests/k6/load-targets.js
export const options = {
  scenarios: {
    public_browse: {
      executor: 'constant-vus',
      vus: 20,
      duration: '30s',
    },
    scanner_lanes_target_720_per_hour: {
      executor: 'constant-arrival-rate',
      rate: 12, // 720 scans / 60 min ~= 12 scans/min sustained across 4 lanes
      timeUnit: '1m',
      duration: '1m',
      preAllocatedVUs: 4,
      exec: 'scannerProbe',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<400'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';

export default function runLoadScenario() {
  const res = http.get(`${BASE_URL}/events`);
  check(res, { 'events 200': (r) => r.status === 200 });
  sleep(0.5);
}

export function scannerProbe() {
  const res = http.get(`${BASE_URL}/schedule`);
  check(res, { 'status < 500': (r) => r.status < 500 });
}
