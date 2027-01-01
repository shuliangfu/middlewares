# @dreamer/middlewares Test Report

## 📊 Test Overview

- **Package**: `@dreamer/middlewares`
- **Version**: **1.1.4** (aligned with `deno.json`/`package.json`)
- **Test framework**: @dreamer/test@^1.2.6
- **Report date**: **2027-01-01**
- **Test environment**: Deno 2.9+ locally. Bun and Node.js were not re-run for
  this report; CI on `dev` runs them.

---

## How to Run

From the **middlewares package root**:

```bash
# Deno
deno task test

# Bun
bun test tests/

# Node.js 22+
npm install
npm run test:node
# equivalent: node --import tsx --test-force-exit test-node.mjs
```

---

## 📈 Test Results

### Runtime Compatibility

| Runtime | Version | Passed     | Failed | Files | Duration |
| ------- | ------- | ---------- | ------ | ----- | -------- |
| Deno    | 2.9+    | **218**    | **0**  | 19    | ~2s      |
| Bun     | —       | not re-run | —      | 19    | —        |
| Node.js | —       | not re-run | —      | 19    | —        |

> Counts are `it()` cases. The Deno runner also printed 238 passed, which
> includes 19 per-file cleanup steps and one `afterAll`. Bun and Node.js were
> not re-run locally on 2027-01-01.

### Test File Statistics

| #  | Test File                       | Tests | Status        |
| -- | ------------------------------- | ----- | ------------- |
| 1  | `body-parser.test.ts`           | 9     | ✅ All passed |
| 2  | `compression.test.ts`           | 9     | ✅ All passed |
| 3  | `cors.test.ts`                  | 11    | ✅ All passed |
| 4  | `csrf.test.ts`                  | 15    | ✅ All passed |
| 5  | `error-handler.test.ts`         | 9     | ✅ All passed |
| 6  | `health-check.test.ts`          | 7     | ✅ All passed |
| 7  | `i18n-locale.test.ts`           | 5     | ✅ All passed |
| 8  | `metrics.test.ts`               | 19    | ✅ All passed |
| 9  | `performance-analyzer.test.ts`  | 13    | ✅ All passed |
| 10 | `rate-limit.test.ts`            | 10    | ✅ All passed |
| 11 | `reject-brotli-request.test.ts` | 4     | ✅ All passed |
| 12 | `request-id.test.ts`            | 12    | ✅ All passed |
| 13 | `request-logger.test.ts`        | 5     | ✅ All passed |
| 14 | `request-signature.test.ts`     | 17    | ✅ All passed |
| 15 | `request-validator.test.ts`     | 15    | ✅ All passed |
| 16 | `response-cache.test.ts`        | 21    | ✅ All passed |
| 17 | `security-headers.test.ts`      | 15    | ✅ All passed |
| 18 | `static-files.test.ts`          | 17    | ✅ All passed |
| 19 | `timeout.test.ts`               | 5     | ✅ All passed |

---

## 🔍 Functional Test Details

### 1. Body Parser Middleware (body-parser.test.ts) - 9 tests

- ✅ JSON parsing, invalid JSON handling
- ✅ URL-encoded form parsing, text request body parsing
- ✅ Custom JSON/form/text size limits
- ✅ Chunked body over the limit returns 413
- ✅ A form field named `__proto__` is not copied onto the object

### 2. Compression Middleware (compression.test.ts) - 9 tests

- ✅ Create compression middleware, gzip/brotli compression
- ✅ Skip compression for non-compressible responses
- ✅ Custom compression level, file type filter, size threshold

### 3. CORS Middleware (cors.test.ts) - 11 tests

- ✅ Create CORS middleware, OPTIONS preflight, add CORS headers
- ✅ Custom origin, methods, allowed headers, credentials, maxAge

### 4. CSRF Protection Middleware (csrf.test.ts) - 15 tests

- ✅ Create middleware, GET token generation, skip safe methods
- ✅ Verify POST token, header/form field token, reject invalid token
- ✅ Custom cookie/header/form field names, token generation,
  shouldSkip/shouldVerify, error messages, cookie options

### 5. Error Handler Middleware (error-handler.test.ts) - 9 tests

- ✅ Create error handler middleware, sync/async error handling
- ✅ Custom formatError, includeDetails, dev mode, error fix suggestions
- ✅ JSON response formatting in dev/production mode

### 6. Health Check Middleware (health-check.test.ts) - 7 tests

- ✅ Create health check middleware, respond to health check, ignore
  non-health-check paths
- ✅ Custom path, response body, status code, check function

### 7. Metrics Middleware (metrics.test.ts) - 19 tests

- ✅ Create Metrics middleware, request statistics, status code distribution
- ✅ Custom path, shouldSkip, getMetricsStats, resetMetrics
- ✅ Multi-request accumulation, latency statistics

### 8. Performance Analyzer Middleware (performance-analyzer.test.ts) - 13 tests

- ✅ Create performance analyzer middleware, record duration,
  clearPerformanceData, getPerformanceStats
- ✅ Custom shouldSkip, multi-middleware chain duration

### 9. Rate Limit Middleware (rate-limit.test.ts) - 10 tests

- ✅ Create rate limit middleware, limit request count, window reset, custom
  key, skip

### 10. Request ID Middleware (request-id.test.ts) - 12 tests

- ✅ Create middleware, generate Request ID, write to response header, store in
  ctx.state
- ✅ Read existing ID from request header, custom header name, disable response
  header, custom generator, disable reading from request header
- ✅ Different IDs for multiple requests

### 11. Request Logger Middleware (request-logger.test.ts) - 5 tests

- ✅ Create request logger middleware, log request and response status code
- ✅ Custom log format, skip logging

### 12. Request Signature Middleware (request-signature.test.ts) - 17 tests

- ✅ Create signature verification middleware, reject missing
  signature/timestamp/invalid signature/expired/future timestamp
- ✅ Accept valid signature, custom algorithm/header names/expiry/timestamp
  tolerance/shouldSkip/error messages
- ✅ Signature generation, different signatures for different requests, query
  params and body in signature

### 13. Request Validator Middleware (request-validator.test.ts) - 15 tests

- ✅ Create validator middleware, unconfigured requests pass
- ✅ Request body size and URL length, query param count limits
- ✅ Required fields, field format, valid values, custom error messages,
  validator function returns error
- ✅ Custom/async custom validator functions, shouldSkip, custom error
  formatting

### 14. Response Cache Middleware (response-cache.test.ts) - 21 tests

- ✅ Create response cache middleware, cache GET, skip non-GET/HEAD, cache only
  2xx
- ✅ ETag generation, If-None-Match, disable ETag
- ✅ Last-Modified, If-Modified-Since, disable Last-Modified
- ✅ public/private/no-cache policies, URL/query params/custom key based,
  shouldCache/shouldSkip
- ✅ Cache statistics, clear cache

### 15. Security Headers Middleware (security-headers.test.ts) - 15 tests

- ✅ Create security headers middleware, default security headers
- ✅ COEP, COOP, CORP, X-DNS-Prefetch-Control, X-Download-Options,
  X-Permitted-Cross-Domain-Policies
- ✅ Dynamic/async dynamic security policies, config validation, COEP and COOP
  combination warning
- ✅ Disable default security headers, custom security header values

### 16. Static Files Middleware (static-files.test.ts) - 17 tests

- ✅ Create static files middleware, custom root directory and path prefix,
  serve static files
- ✅ Custom index file, cache control, ETag, Last-Modified
- ✅ Enable/disable memory cache, cache max size and TTL, fetch from cache,
  cache update on file change

### 17. Timeout Middleware (timeout.test.ts) - 5 tests

- ✅ Create timeout middleware, pass within timeout, return on timeout
- ✅ Custom error message, skip function

---

## 📊 Coverage Analysis

| Coverage Item               | Description                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **API Method Coverage**     | ✅ All exported middleware factory functions (e.g. requestId, cors, bodyParser) have corresponding test files           |
| **Config Options Coverage** | ✅ Main config options for each middleware (e.g. headerName, skip, limit, shouldCache) have test cases                  |
| **Edge Case Coverage**      | ✅ Invalid JSON, missing signature, expired timestamp, timeout, large request body, conditional requests are all tested |
| **Error Handling Coverage** | ✅ Error handler middleware, rate limit/signature/validation failure responses, timeout responses are covered           |
| **Runtime Compatibility**   | ✅ Uses @dreamer/server HttpContext and CookieManager, compatible with Deno/Bun                                         |

---

## ✅ Strengths

- Each built-in middleware has a dedicated test file, one-to-one with source
  code
- Tests cover creation, default behavior, config options, edge cases and error
  paths
- Uses unified createTestContext and @dreamer/server types for maintainability
- Request ID stored in ctx.state, consistent with error-handler and other
  middlewares
- Static files and response cache use @dreamer/runtime-adapter for cross-runtime
  support

---

## 📝 Conclusion

✅ **Deno: 218 passed, 0 failed (19 files, local, 2027-01-01).** Bun and Node.js
were not re-run for this report.

@dreamer/middlewares can be used with @dreamer/server or any framework
compatible with HttpContext. This local run used Deno. CI on `dev` also runs Bun
and Node.js.

---

_Last updated: 2027-01-01_
