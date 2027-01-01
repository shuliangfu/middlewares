# 变更日志

本项目的重要变更将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## [1.1.4] - 2027-01-01

### 修复

- **`bodyParser`**：分块正文也受大小限制。读正文时累计字节，超过该类型配置的上限就
  停止。没有 `Content-Length` 的请求不能再绕过限制。
- **`bodyParser`**：表单字段 `__proto__` 被忽略，包括 URL 编码和 multipart。
- **`csrf`**：令牌按常数时间比较。相同的令牌仍然通过，不匹配仍然返回 403。
- **`responseCache`**：`getResponseCacheStats` 与 `clearResponseCache` 跟
  `responseCache` 用同一把键，按 `maxSize`、`ttl`、`cacheControl`、`maxAge`
  匹配实例，默认值也相同。
- **`metrics`**：Prometheus 文本里每种 HELP 和 TYPE 只写一次。
- **`timeout`**：请求超时之后，下游晚到的拒绝不再变成未处理的 rejection。

### 变更

- **`rateLimit`**：内存表有上限。`maxKeys` 默认
  10000。新的客户端会让表超过这个数时，先
  删过期键，再删最早写入的键。被删掉的键重新开始计数。需要更大的表时设置
  `maxKeys`。小于 1 的值使用默认值。
- **`metrics`**：按路径统计有上限。`maxPaths` 默认 1000。小于 1 的值使用默认值。
  超出上限后丢掉最早出现的路径。响应时间样本改为环形缓冲。
- **`compression`**：`Content-Length`
  已经小于阈值时不读正文、不克隆响应，并且忽略 `Content-Type` 的大小写。
- **`securityHeaders`**：要写的头都已经存在且值相同的时候，返回原来的
  `Response`。
- **`cors`**：要写的头都已经存在且值相同的时候，返回原来的
  `Response`。反射具体源时同时写 `Vary: Origin`。
- **`requestId`**：响应里该头已经等于本次请求 ID 时，返回原来的 `Response`。
- **`staticFiles`**：创建时解析一次根目录真实路径。每个请求的文件仍然做
  realpath，并限制在这个根里面。MIME 表改为共用。内部文件缓存从 Map
  头部淘汰最久未使用的项。
- **`responseCache`**：从 Map 头部淘汰最久未使用的项。
- **`requestSignature`**：同一密钥和算法的 HMAC 只导入一次。字符串密钥最多保留
  32 个。
- **依赖范围**（包依赖，不是某一个中间件）：`@dreamer/server` `^1.4.0`，
  `@dreamer/runtime-adapter` `^1.2.5`，`@dreamer/test` `^1.2.6`。开发依赖 `tsx`
  为 `^4.23.18`。

## [1.1.3] - 2026-12-15

### 变更

- **默认 CSRF 令牌改为 UUID**：CSRF 中间件的默认令牌改为 `crypto.randomUUID()`
  生成，不再使用 32 位随机字符串。自定义 `tokenGenerator` 不受影响。

## [1.1.2] - 2026-12-14

### 新增

- **默认语言支持请求 locale**：中间件文案按单个请求解析语言，依次读取
  `ctx.locale`、`ctx.req.locale`、`ctx.request.locale`（例如 plugins 的 i18n
  中间件写入的 `ctx.locale`）。请求带有 locale 时优先使用，该值不是 zh-CN /
  en-US 时回退 `en-US`；请求没有 locale
  时使用包当前语言（`setMiddlewaresLocale`，否则按系统语言
  `LANGUAGE`、`LC_ALL`、`LANG` 判断），最后回退 `en-US`。每个请求单独计算，
  不改全局语言。

### 变更

- **补全中英文案**：body-parser 的 413 / 400、reject-brotli-request 的
  415、timeout 和 rate-limit 的默认提示、error-handler 的日志与修复建议，以及
  性能分析报告页原来写死的中文，均补齐 zh-CN / en-US 文案，中英语言包对齐。
- **console 改为 logger**：security-headers、performance-analyzer 和 compression
  的运行时日志改为通过 `@dreamer/logger` 输出（优先 `ctx.logger`
  或上下文容器中的 logger，否则使用默认 logger），不再直接调用
  `console`。新增内部 `locale-logger` 模块。
- **CI 测试环境设为中文**：`LANGUAGE`、`LC_ALL`、`LANG` 设为
  `zh_CN.UTF-8`，测试按中文运行。

## [1.1.1] - 2026-11-23

### 新增

- **拒绝入站 Brotli 请求**：新增 `rejectBrotliRequest`（及
  `contentEncodingIncludesBr`）。请求 `Content-Encoding` 含 `br` 时默认返回
  415，可按选项放行。这是请求侧防护（HTTP2Shell /
  CVE-2026-111497），不负责解压；响应压缩仍独立。

### 安全

- **静态文件路径边界**：拒绝 URL 中的 `..` 穿越与 NUL；用 `realpath`
  笼子把解析后的路径限制在根目录内，符号链接指向根外时返回 403。
- **限流默认不信转发头**：`rateLimit` 默认忽略 `X-Forwarded-For` / `X-Real-IP` /
  `cf-connecting-ip`，仅在 `trustProxy: true` 时按第一跳转发头分桶。

### 性能

- CORS 白名单改为启动时预建 `Set`（O(1) 查找），并预计算 Allow-Methods / Headers
  等响应头字符串。安全方法判断改用 `Set`。无动态策略时预计算安全头列表。

### 变更

- 依赖升级：`@dreamer/server` `^1.3.4` → `^1.3.5`，`@dreamer/runtime-adapter`
  `^1.2.2` → `^1.2.3`。

## [1.1.0] - 2026-07-23

### 新增

- **Node.js 22+ 兼容性**：全面支持 Node.js 22+，与 Deno、Bun 三端并行。全部
  `@dreamer/*` 依赖升级至 Node 兼容版本（runtime-adapter ^1.2.2、server ^1.2.1、
  i18n ^1.1.2、middleware ^1.1.0、logger ^1.1.0、test ^1.2.3）。
- **Node.js 测试基础设施**：`test-node.mjs` 测试运行器（主进程内执行，无
  fork/IPC）、`tsconfig.json`（Bundler 模块解析）、deno.json 与 package.json 的
  `test:node` 脚本。
- **9-job CI 矩阵**：3 Deno v2.9 + 3 Bun + 3 Node 22（Linux/macOS/Windows）。 从
  6-job（Deno v2.5 + Bun）升级。无 Chromium、无外部服务。
- package.json 新增 `engines.node: ">=22"`。
- deno.json 新增 `minimumDependencyAge: "0"`（全局 JSR 依赖解析）。
- `.gitignore` 忽略 `package-lock.json`。

### 变更

- `deno.json` 与 `package.json` 依赖版本同步（均使用 `^` 范围）。
- CI Deno 版本从 v2.5 升级至 v2.9。
- CI Deno 测试命令加入 `--minimum-dependency-age=0`。

### 说明

- **src 运行时无关**：零 `Deno.*` API 调用、零 `IS_NODE` 检查——纯逻辑 + 跨运行时
  Web API。Node.js 支持无需任何源码改动，运行时差异全部经
  `@dreamer/runtime-adapter` 抽象。
- 测试断言 locale 安全：`csrf.test.ts` 与 `request-validator.test.ts` 使用
  `setMiddlewaresLocale("en-US")` 锁定英文断言（CI 安全）。
- `performance-analyzer.ts` 的 `location.reload()` 是客户端 `<script>` HTML
  输出， 非服务端代码——无需 Node.js 守卫。
- `rate-limit.ts` 的 `setInterval` 类型为隐式推断；`clearInterval` 三端通用。

---

## [1.0.4] - 2026-02-25

### 移除

- **i18n 导出**：主入口不再导出 `detectLocale`、`setMiddlewaresLocale` 与
  `Locale`。包内中间件文案仍使用 i18n；若需语言/地区工具请直接使用
  `@dreamer/i18n`。

---

## [1.0.3] - 2026-02-23

### 新增

- **CI**：增加 Bun 测试
  job（`test-linux-bun`、`test-macos-bun`、`test-windows-bun`）， 在
  Linux、macOS、Windows 上执行 `bun install` 与 `bun test tests/`，验证与 Bun
  的兼容性。

### 变更

- **压缩中间件**：Brotli 改为仅在调用 `compressBrotli()` 时通过动态
  `import("brotli")` 加载 （即使用压缩中间件且开启 `enableBrotli` 且请求需要 br
  时）。避免在模块加载时执行 Brotli 的 Emscripten 代码，修复 CI 在
  Bun（Linux/macOS/Windows）上因导入 `@dreamer/middlewares` 而触发的 "(void 0)
  is not a function" 报错。
- **JSDoc**：为各中间件选项与工厂函数补充说明（compression、body-parser、cors、
  error-handler、request-id、request-logger、health-check、static-files、timeout、
  csrf、response-cache）；为 `FileCache`、`ResponseCache` 及内部 `CacheItem`
  增加类与 方法级 JSDoc；主入口模块文档增加 `@see` 链接。

---

## [1.0.2] - 2026-02-19

### 新增

- **国际化（i18n）**：
  - `src/i18n.ts`：`detectLocale()`、`setMiddlewaresLocale()`、`$tr()`；语言由
    `LANGUAGE` / `LC_ALL` / `LANG` 检测。
  - `src/locales/en-US.json` 与 `src/locales/zh-CN.json`
    提供全部面向用户的文案。
  - 请求签名、压缩、安全头、请求校验、CSRF、错误处理、性能分析、静态文件等中间件的错误与日志文案均改为使用
    `$tr()`。
  - 主入口导出 `detectLocale`、`setMiddlewaresLocale`、`Locale`。

---

## [1.0.1] - 2026-02-11

### 新增

- CI 工作流（`.github/workflows/ci.yml`）：在 Linux、macOS、Windows
  上运行测试/check/lint（推送到 `dev` 或 PR 时触发）。
- 文档结构：`docs/en-US/` 与 `docs/zh-CN/`，内含 CHANGELOG、TEST_REPORT 及中文
  README。

### 变更

- JSR 文档：为 19 个入口补充 `@module` JSDoc；为导出符号补充或完善 JSDoc，提升
  JSR 文档分数。
- 测试报告更新：209 个测试（原 192），执行约 12 秒；测试日期 2026-02-11。

---

## [1.0.0] - 2026-02-06

### 新增

首个稳定版本。兼容 Deno 与 Bun 的 HTTP 中间件库，提供 17 个开箱即用中间件，可与
@dreamer/server 或任意 HttpContext 兼容框架集成。

#### 请求处理

- **Body Parser**（`bodyParser`）：JSON、URL 编码表单、文本与 raw
  请求体解析，支持可配置大小限制
- **Request
  Validator**（`requestValidator`）：请求体、查询参数与请求头校验及大小限制
- **Request Signature**（`requestSignature`、`generateRequestSignature`）：HMAC
  请求签名校验与客户端签名生成

#### 跨域与安全

- **CORS**（`cors`）：跨域配置（origin、methods、credentials、预检）
- **CSRF**（`csrf`）：CSRF 防护，双 cookie/header 校验
- **Security
  Headers**（`securityHeaders`）：CSP、HSTS、X-Frame-Options、COEP、COOP、CORP
  等安全头

#### 可观测与限流

- **Request ID**（`requestId`）：请求 ID 生成并写入 `ctx.state`
- **Request Logger**（`requestLogger`）：请求与响应日志，可配置格式
- **Metrics**（`metrics`）：请求数、延迟、状态码分布，提供
  `getMetricsStats`、`resetMetrics`
- **Performance Analyzer**（`performanceAnalyzer`）：中间件耗时分析，提供
  `clearPerformanceData`、`getPerformanceStats`
- **Rate Limit**（`rateLimit`）：内存限流，可配置时间窗与 key

#### 响应与资源

- **Compression**（`compression`）：gzip 与 brotli 响应压缩，可配置级别与阈值
- **Response Cache**（`responseCache`）：响应缓存，支持 ETag、Last-Modified
  与可配置 TTL
- **Static Files**（`staticFiles`）：静态文件服务，带 LRU 文件缓存
- **Timeout**（`timeout`）：请求超时处理

#### 错误与健康

- **Error Handler**（`errorHandler`）：统一错误处理与 JSON
  格式化，支持开发/生产模式
- **Health Check**（`healthCheck`）：健康检查端点，可配置路径与响应

#### 类型导出

- `BodyParserOptions`、`CompressionOptions`、`CorsOptions`、`CsrfOptions`、`CsrfTokenGenerator`
- `ErrorHandlerOptions`、`HealthCheckOptions`、`MetricsOptions`、`PerformanceAnalyzerOptions`
- `RateLimitOptions`、`RequestIdOptions`、`RequestLoggerOptions`、`RequestSignatureOptions`、`HmacAlgorithm`
- `RequestValidatorOptions`、`ValidationRule`、`ResponseCacheOptions`
- `SecurityHeadersOptions`、`DynamicSecurityPolicy`、`StaticFilesOptions`、`TimeoutOptions`
