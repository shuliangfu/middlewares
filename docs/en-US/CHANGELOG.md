# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

---

## [1.1.4] - 2027-01-01

### Fixed

- **`bodyParser`**: chunked bodies honor the size limit. Reading stops once the
  configured byte limit for that type is exceeded, including requests that omit
  `Content-Length`.
- **`bodyParser`**: form field `__proto__` is ignored for URL-encoded and
  multipart bodies.
- **`csrf`**: tokens are compared in constant time. A matching token still
  passes. A mismatch still returns 403.
- **`responseCache`**: `getResponseCacheStats` and `clearResponseCache` use the
  same key as `responseCache`, matching `maxSize`, `ttl`, `cacheControl`, and
  `maxAge`, with the same defaults.
- **`metrics`**: Prometheus text writes each HELP and TYPE line once.
- **`timeout`**: a timed-out request no longer leaves a later downstream
  rejection unhandled.

### Changed

- **`rateLimit`**: the in-memory store is capped. `maxKeys` defaults to 10000.
  When a new client would grow the map past that, expired keys are dropped
  first, then the oldest key. A dropped key starts a new window. Set `maxKeys`
  to raise the cap. Values below 1 use the default.
- **`metrics`**: per-path stats are capped. `maxPaths` defaults to 1000. Values
  below 1 use the default. Past the cap, the oldest path is dropped.
  Response-time samples use a ring buffer.
- **`compression`**: when `Content-Length` is already under the threshold, the
  body is not read and the response is not cloned. `Content-Type` matching
  ignores case.
- **`securityHeaders`**: when every header it would set is already present with
  the same value, the original `Response` is returned.
- **`cors`**: when every header it would set is already present with the same
  value, the original `Response` is returned. Reflecting a specific origin also
  sets `Vary: Origin`.
- **`requestId`**: when the response already has that header equal to this
  request's id, the original `Response` is returned.
- **`staticFiles`**: the root real path is resolved once when the middleware is
  created. Each requested file is still realpath-checked inside that root. The
  MIME map is shared. Its file cache evicts the least recently used entry from
  the front of the map.
- **`responseCache`**: evicts the least recently used entry from the front of
  the map.
- **`requestSignature`**: an HMAC key is imported once per secret and algorithm.
  The string-secret cache holds at most 32 keys.
- **Dependency ranges** (package dependencies, not one middleware):
  `@dreamer/server` `^1.4.0`, `@dreamer/runtime-adapter` `^1.2.5`,
  `@dreamer/test` `^1.2.6`. The `tsx` dev dependency is `^4.23.18`.

## [1.1.3] - 2026-12-15

### Changed

- **Default CSRF token is a UUID**: the CSRF middleware now generates the
  default token with `crypto.randomUUID()` instead of a 32-character random
  string. A custom `tokenGenerator` is unchanged.

## [1.1.2] - 2026-12-14

### Added

- **Default locale follows the request locale**: middleware messages resolve the
  locale for each request from `ctx.locale`, then `ctx.req.locale`, then
  `ctx.request.locale` (for example `ctx.locale` set by the plugins i18n
  middleware). When the request carries a locale it wins, and a value that is
  not zh-CN / en-US falls back to `en-US`. When the request has no locale, the
  package locale is used (`setMiddlewaresLocale`, otherwise the system language
  from `LANGUAGE`, `LC_ALL`, and `LANG`), with `en-US` as the last fallback.
  Each request is resolved on its own and does not change the global locale.

### Changed

- **Completed zh-CN / en-US messages**: body-parser 413 / 400,
  reject-brotli-request 415, the default timeout and rate-limit messages,
  error-handler logs and fix suggestions, and the performance report page that
  previously had hardcoded Chinese now have zh-CN / en-US text, and the two
  locale files match.
- **console replaced with logger**: runtime logs in security-headers,
  performance-analyzer, and compression now go through `@dreamer/logger`
  (`ctx.logger`, or the logger in the context container, otherwise the default
  logger) instead of calling `console` directly. Added the internal
  `locale-logger` module.
- **CI tests run in Chinese**: `LANGUAGE`, `LC_ALL`, and `LANG` are set to
  `zh_CN.UTF-8`.

## [1.1.1] - 2026-11-23

### Added

- **Reject inbound Brotli requests**: new `rejectBrotliRequest` (and
  `contentEncodingIncludesBr`). Requests whose `Content-Encoding` includes `br`
  now receive 415 by default, with an opt-in to allow them. This is a
  request-side guard (HTTP2Shell / CVE-2026-111497); it does not decompress.
  Response compression remains separate.

### Security

- **Static file path boundary**: reject `..` traversal and NUL in the URL;
  resolve paths with a `realpath` cage so a symlink that points outside the root
  returns 403.
- **Rate limit does not trust forwarded headers by default**: `rateLimit`
  ignores `X-Forwarded-For` / `X-Real-IP` / `cf-connecting-ip` unless
  `trustProxy: true`, in which case the first hop is used as the bucket key.

### Performance

- CORS origin allowlists use a startup `Set` for O(1) lookups, and precompute
  Allow-Methods / Headers strings. Safe CSRF methods use a `Set`. Security
  header lists are precomputed when no dynamic policy is set.

### Changed

- Dependencies: `@dreamer/server` `^1.3.4` → `^1.3.5`,
  `@dreamer/runtime-adapter` `^1.2.2` → `^1.2.3`.

## [1.1.0] - 2026-07-23

### Added

- **Node.js 22+ compatibility**: Full support for Node.js 22+ alongside Deno and
  Bun. All `@dreamer/*` dependencies upgraded to Node-compatible versions
  (runtime-adapter ^1.2.2, server ^1.2.1, i18n ^1.1.2, middleware ^1.1.0, logger
  ^1.1.0, test ^1.2.3).
- **Node.js test infrastructure**: `test-node.mjs` runner (main-process
  execution, no fork/IPC), `tsconfig.json` (Bundler module resolution),
  `test:node` script in deno.json and package.json.
- **9-job CI matrix**: 3 Deno v2.9 + 3 Bun + 3 Node 22 (Linux/macOS/Windows).
  Upgraded from 6-job (Deno v2.5 + Bun only). No Chromium, no external services.
- `engines.node: ">=22"` in package.json.
- `minimumDependencyAge: "0"` in deno.json for global JSR dependency resolution.
- `.gitignore` ignores `package-lock.json`.

### Changed

- `deno.json` and `package.json` dependency versions synchronized (both use `^`
  ranges for `@dreamer/*` packages).
- Deno version in CI upgraded from v2.5 to v2.9.
- CI Deno test command includes `--minimum-dependency-age=0`.

### Notes

- **src is runtime-agnostic**: zero `Deno.*` API calls, zero `IS_NODE` checks —
  pure logic + cross-runtime Web API. No source code changes needed for Node.js
  support; all runtime differences are abstracted through
  `@dreamer/runtime-adapter`.
- Test assertions are locale-safe: `csrf.test.ts` and
  `request-validator.test.ts` use `setMiddlewaresLocale("en-US")` to lock
  English assertions (CI-safe).
- `performance-analyzer.ts` `location.reload()` is client-side `<script>` HTML
  output, not server-side code — no Node.js guard needed.
- `rate-limit.ts` `setInterval` type is implicitly inferred; `clearInterval`
  works across all runtimes.

---

## [1.0.4] - 2026-02-25

### Removed

- **i18n exports**: `detectLocale`, `setMiddlewaresLocale`, and `Locale` are no
  longer exported from the main entry. i18n remains used internally for
  middleware messages; use `@dreamer/i18n` directly if you need locale
  utilities.

---

## [1.0.3] - 2026-02-23

### Added

- **CI**: Bun test jobs (`test-linux-bun`, `test-macos-bun`, `test-windows-bun`)
  for Linux, macOS, and Windows; run `bun install` and `bun test tests/` to
  verify compatibility with Bun.

### Changed

- **Compression**: Brotli is now loaded via dynamic `import("brotli")` only when
  `compressBrotli()` is called (e.g. when compression middleware is used with
  `enableBrotli` and a request needs Brotli). This avoids loading the Brotli
  Emscripten bundle at module load time, fixing CI failures on Bun
  (Linux/macOS/Windows) with "(void 0) is not a function" when any code imports
  from `@dreamer/middlewares`.
- **JSDoc**: Expanded documentation for options and factory functions
  (compression, body-parser, cors, error-handler, request-id, request-logger,
  health-check, static-files, timeout, csrf, response-cache); added class and
  method JSDoc for `FileCache` and `ResponseCache` (and internal `CacheItem`);
  improved module doc in main entry with `@see` links.

---

## [1.0.2] - 2026-02-19

### Added

- **Internationalization (i18n)**:
  - `src/i18n.ts`: `detectLocale()`, `setMiddlewaresLocale()`, `$tr()`; locale
    from `LANGUAGE` / `LC_ALL` / `LANG`.
  - `src/locales/en-US.json` and `src/locales/zh-CN.json` for all user-facing
    messages.
  - Request signature, compression, security-headers, request-validator, csrf,
    error-handler, performance-analyzer, and static-files middleware now use
    `$tr()` for error and log messages.
  - Exported `detectLocale`, `setMiddlewaresLocale`, and `Locale` from the main
    entry.

---

## [1.0.1] - 2026-02-11

### Added

- CI workflow (`.github/workflows/ci.yml`) for test/check/lint on Linux, macOS,
  and Windows (push/PR to `dev`).
- Documentation structure: `docs/en-US/` and `docs/zh-CN/` with CHANGELOG,
  TEST_REPORT, and zh-CN README.

### Changed

- JSR documentation: added `@module` JSDoc to all 19 entrypoints; added or
  completed symbol JSDoc for exports to improve JSR doc score.
- Test report updated: 209 tests (was 192), execution ~12s; test date
  2026-02-11.

---

## [1.0.0] - 2026-02-06

### Added

First stable release. HTTP middleware library compatible with Deno and Bun,
providing 17 ready-to-use middlewares that integrate with @dreamer/server or any
HttpContext-compatible framework.

#### Request Handling

- **Body Parser** (`bodyParser`): JSON, URL-encoded form, text, and raw body
  parsing with configurable size limits
- **Request Validator** (`requestValidator`): Request body, query, and header
  validation with size limits
- **Request Signature** (`requestSignature`, `generateRequestSignature`): HMAC
  request signature verification and client-side signature generation

#### CORS & Security

- **CORS** (`cors`): Cross-origin configuration (origin, methods, credentials,
  preflight)
- **CSRF** (`csrf`): CSRF protection with dual cookie/header verification
- **Security Headers** (`securityHeaders`): CSP, HSTS, X-Frame-Options, COEP,
  COOP, CORP, and other security headers

#### Observability & Rate Limiting

- **Request ID** (`requestId`): Request ID generation and storage in `ctx.state`
- **Request Logger** (`requestLogger`): Request and response logging with
  customizable format
- **Metrics** (`metrics`): Request count, latency, status code distribution with
  `getMetricsStats` and `resetMetrics`
- **Performance Analyzer** (`performanceAnalyzer`): Middleware duration analysis
  with `clearPerformanceData` and `getPerformanceStats`
- **Rate Limit** (`rateLimit`): In-memory rate limiting with configurable window
  and key

#### Response & Resources

- **Compression** (`compression`): gzip and brotli response compression with
  configurable level and thresholds
- **Response Cache** (`responseCache`): Response caching with ETag,
  Last-Modified, and configurable TTL
- **Static Files** (`staticFiles`): Static file serving with LRU file cache
- **Timeout** (`timeout`): Request timeout handling

#### Error & Health

- **Error Handler** (`errorHandler`): Unified error handling and JSON formatting
  for dev and production
- **Health Check** (`healthCheck`): Health check endpoint with configurable path
  and response

#### Type Exports

- `BodyParserOptions`, `CompressionOptions`, `CorsOptions`, `CsrfOptions`,
  `CsrfTokenGenerator`
- `ErrorHandlerOptions`, `HealthCheckOptions`, `MetricsOptions`,
  `PerformanceAnalyzerOptions`
- `RateLimitOptions`, `RequestIdOptions`, `RequestLoggerOptions`,
  `RequestSignatureOptions`, `HmacAlgorithm`
- `RequestValidatorOptions`, `ValidationRule`, `ResponseCacheOptions`
- `SecurityHeadersOptions`, `DynamicSecurityPolicy`, `StaticFilesOptions`,
  `TimeoutOptions`
