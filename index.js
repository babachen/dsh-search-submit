/**
 * dsh-search-submit — URL submission + Web Settings page.
 * @module dsh-search-submit
 */
import { createSign, createPrivateKey, randomUUID } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { defineTool } from '@deepseek-ai/dsh-tools'
import Schema from '@deepseek-ai/schemastery'

export const name = 'dsh-search-submit'
export const inject = ['tools', 'settings']

const SETTINGS_NS = 'search-submit'
const SETTINGS_ROUTE = '/_dsh/search-submit/settings'
const MAX_URLS_HARD = 200
const DEFAULT_MAX_URLS = 100
const DEFAULT_TIMEOUT_MS = 30_000
const PLUGIN_VERSION = '0.1.3'

export const Config = Schema.object({
  allowedHosts: Schema.array(Schema.string()).default([]),
  maxUrlsPerCall: Schema.number().default(DEFAULT_MAX_URLS),
  timeoutMs: Schema.number().default(DEFAULT_TIMEOUT_MS),
  indexNow: Schema.object({
    enabled: Schema.boolean().default(true),
    keyEnv: Schema.string().default('INDEXNOW_KEY'),
    key: Schema.string().default(''),
    keyLocation: Schema.string().default(''),
    endpoint: Schema.string().default('https://api.indexnow.org/indexnow'),
  }).default({
    enabled: true,
    keyEnv: 'INDEXNOW_KEY',
    key: '',
    keyLocation: '',
    endpoint: 'https://api.indexnow.org/indexnow',
  }),
  baidu: Schema.object({
    enabled: Schema.boolean().default(true),
    siteEnv: Schema.string().default('BAIDU_PUSH_SITE'),
    tokenEnv: Schema.string().default('BAIDU_PUSH_TOKEN'),
    site: Schema.string().default(''),
    token: Schema.string().default(''),
  }).default({
    enabled: true,
    siteEnv: 'BAIDU_PUSH_SITE',
    tokenEnv: 'BAIDU_PUSH_TOKEN',
    site: '',
    token: '',
  }),
  google: Schema.object({
    enabled: Schema.boolean().default(false),
    credentialsEnv: Schema.string().default('GOOGLE_INDEXING_CREDENTIALS'),
    credentialsPath: Schema.string().default(''),
    siteUrl: Schema.string().default(''),
  }).default({
    enabled: false,
    credentialsEnv: 'GOOGLE_INDEXING_CREDENTIALS',
    credentialsPath: '',
    siteUrl: '',
  }),
})

function toStr(value, fallback = '') {
  return typeof value === 'string' ? value : String(value ?? fallback)
}

function toStrArray(value) {
  if (Array.isArray(value)) return value.map((item) => toStr(item).trim()).filter(Boolean)
  if (typeof value === 'string') {
    return value.split(/[\s,;\n\r]+/u).map((item) => item.trim()).filter(Boolean)
  }
  return []
}

function normalizeHost(host) {
  return host.trim().toLowerCase().replace(/\.$/u, '')
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeConfig(input = {}) {
  const indexNowIn = isRecord(input.indexNow) ? input.indexNow : {}
  const baiduIn = isRecord(input.baidu) ? input.baidu : {}
  const googleIn = isRecord(input.google) ? input.google : {}
  const allowedHosts = toStrArray(input.allowedHosts).map(normalizeHost)
  const uniq = []
  const seen = new Set()
  for (const host of allowedHosts) {
    if (!host || seen.has(host)) continue
    seen.add(host)
    uniq.push(host)
  }
  let maxUrlsPerCall = Number(input.maxUrlsPerCall)
  if (!Number.isFinite(maxUrlsPerCall)) maxUrlsPerCall = DEFAULT_MAX_URLS
  maxUrlsPerCall = Math.min(MAX_URLS_HARD, Math.max(1, Math.round(maxUrlsPerCall)))
  let timeoutMs = Number(input.timeoutMs)
  if (!Number.isFinite(timeoutMs)) timeoutMs = DEFAULT_TIMEOUT_MS
  timeoutMs = Math.min(300_000, Math.max(1000, Math.round(timeoutMs)))
  return {
    allowedHosts: uniq,
    maxUrlsPerCall,
    timeoutMs,
    indexNow: {
      enabled: indexNowIn.enabled !== false,
      keyEnv: toStr(indexNowIn.keyEnv, 'INDEXNOW_KEY').trim() || 'INDEXNOW_KEY',
      key: toStr(indexNowIn.key).trim(),
      keyLocation: toStr(indexNowIn.keyLocation).trim(),
      endpoint: toStr(indexNowIn.endpoint, 'https://api.indexnow.org/indexnow').trim()
        || 'https://api.indexnow.org/indexnow',
    },
    baidu: {
      enabled: baiduIn.enabled !== false,
      siteEnv: toStr(baiduIn.siteEnv, 'BAIDU_PUSH_SITE').trim() || 'BAIDU_PUSH_SITE',
      tokenEnv: toStr(baiduIn.tokenEnv, 'BAIDU_PUSH_TOKEN').trim() || 'BAIDU_PUSH_TOKEN',
      site: toStr(baiduIn.site).trim().replace(/\/+$/u, ''),
      token: toStr(baiduIn.token).trim(),
    },
    google: {
      enabled: Boolean(googleIn.enabled),
      credentialsEnv: toStr(googleIn.credentialsEnv, 'GOOGLE_INDEXING_CREDENTIALS').trim()
        || 'GOOGLE_INDEXING_CREDENTIALS',
      credentialsPath: toStr(googleIn.credentialsPath).trim(),
      siteUrl: toStr(googleIn.siteUrl).trim(),
    },
  }
}

function envSet(name) {
  const value = process.env[name]
  return typeof value === 'string' && value.trim().length > 0
}

function resolveIndexNow(config) {
  const section = config.indexNow
  if (!section.enabled) return { enabled: false, reason: 'indexNow.enabled is false' }
  const key = (toStr(process.env[section.keyEnv]) || section.key).trim()
  const keyLocation = section.keyLocation
  const missing = []
  if (!key) missing.push(`key (env ${section.keyEnv} or saved key)`)
  if (!keyLocation) missing.push('keyLocation')
  if (missing.length) {
    return {
      enabled: true,
      ready: false,
      missing,
      keyEnv: section.keyEnv,
      endpoint: section.endpoint,
      keyFromEnv: envSet(section.keyEnv),
      keySaved: Boolean(section.key),
      keyLocation,
    }
  }
  return {
    enabled: true,
    ready: true,
    key,
    keyLocation,
    endpoint: section.endpoint,
    keyEnv: section.keyEnv,
    keyFromEnv: envSet(section.keyEnv),
    keySaved: Boolean(section.key),
  }
}

function resolveBaidu(config) {
  const section = config.baidu
  if (!section.enabled) return { enabled: false, reason: 'baidu.enabled is false' }
  const site = (toStr(process.env[section.siteEnv]) || section.site).trim().replace(/\/+$/u, '')
  const token = (toStr(process.env[section.tokenEnv]) || section.token).trim()
  const missing = []
  if (!site) missing.push(`site (env ${section.siteEnv} or saved site)`)
  if (!token) missing.push(`token (env ${section.tokenEnv} or saved token)`)
  if (missing.length) {
    return {
      enabled: true,
      ready: false,
      missing,
      siteEnv: section.siteEnv,
      tokenEnv: section.tokenEnv,
      siteFromEnv: envSet(section.siteEnv),
      tokenFromEnv: envSet(section.tokenEnv),
      siteSaved: Boolean(section.site),
      tokenSaved: Boolean(section.token),
      site,
    }
  }
  return {
    enabled: true,
    ready: true,
    site,
    token,
    siteEnv: section.siteEnv,
    tokenEnv: section.tokenEnv,
    siteFromEnv: envSet(section.siteEnv),
    tokenFromEnv: envSet(section.tokenEnv),
    siteSaved: Boolean(section.site),
    tokenSaved: Boolean(section.token),
  }
}

function loadGoogleCredentials(config) {
  const section = config.google
  const envName = section.credentialsEnv
  const fromEnv = toStr(process.env[envName]).trim()
  const pathHint = section.credentialsPath
  let raw
  let source
  if (fromEnv) {
    if (fromEnv.startsWith('{')) {
      raw = fromEnv
      source = `env:${envName} (inline JSON)`
    } else if (existsSync(fromEnv)) {
      raw = readFileSync(fromEnv, 'utf8')
      source = `env:${envName} (file path)`
    } else {
      return { error: `${envName} is set but is neither JSON nor an existing file path` }
    }
  } else if (pathHint) {
    if (!existsSync(pathHint)) return { error: `credentialsPath not found: ${pathHint}` }
    raw = readFileSync(pathHint, 'utf8')
    source = 'config.google.credentialsPath'
  } else {
    return { error: `missing credentials (env ${envName} or credentialsPath)` }
  }
  try {
    const json = JSON.parse(raw)
    if (!json.client_email || !json.private_key) {
      return { error: 'service account JSON must include client_email and private_key' }
    }
    return { json, source, clientEmail: json.client_email }
  } catch (error) {
    return { error: `invalid service account JSON: ${error instanceof Error ? error.message : String(error)}` }
  }
}

function resolveGoogle(config) {
  const section = config.google
  if (!section.enabled) return { enabled: false, reason: 'google.enabled is false' }
  const loaded = loadGoogleCredentials(config)
  if (loaded.error) {
    return {
      enabled: true,
      ready: false,
      missing: [loaded.error],
      siteUrl: section.siteUrl,
      credentialsEnv: section.credentialsEnv,
      credentialsPath: section.credentialsPath,
      credentialsFromEnv: envSet(section.credentialsEnv),
    }
  }
  return {
    enabled: true,
    ready: true,
    credentials: loaded.json,
    credentialsSource: loaded.source,
    clientEmail: loaded.clientEmail,
    siteUrl: section.siteUrl,
    credentialsEnv: section.credentialsEnv,
    credentialsPath: section.credentialsPath,
    credentialsFromEnv: envSet(section.credentialsEnv),
  }
}

function publicSettingsValue(config) {
  return {
    allowedHosts: config.allowedHosts,
    maxUrlsPerCall: config.maxUrlsPerCall,
    timeoutMs: config.timeoutMs,
    indexNow: {
      enabled: config.indexNow.enabled,
      keyEnv: config.indexNow.keyEnv,
      keyLocation: config.indexNow.keyLocation,
      endpoint: config.indexNow.endpoint,
      // never echo full secrets; only whether a non-env saved value exists
      hasSavedKey: Boolean(config.indexNow.key),
    },
    baidu: {
      enabled: config.baidu.enabled,
      siteEnv: config.baidu.siteEnv,
      tokenEnv: config.baidu.tokenEnv,
      site: config.baidu.site,
      hasSavedToken: Boolean(config.baidu.token),
    },
    google: {
      enabled: config.google.enabled,
      credentialsEnv: config.google.credentialsEnv,
      credentialsPath: config.google.credentialsPath,
      siteUrl: config.google.siteUrl,
    },
  }
}

function setupReport(config) {
  const indexNow = resolveIndexNow(config)
  const baidu = resolveBaidu(config)
  const google = resolveGoogle(config)
  const engines = {
    indexnow: indexNow.enabled
      ? {
          ready: Boolean(indexNow.ready),
          missing: indexNow.missing,
          endpoint: indexNow.endpoint,
          keyEnv: indexNow.keyEnv,
          keyFromEnv: indexNow.keyFromEnv,
          keySaved: indexNow.keySaved,
          keyLocation: indexNow.keyLocation || '',
        }
      : { ready: false, disabled: true, reason: indexNow.reason },
    baidu: baidu.enabled
      ? {
          ready: Boolean(baidu.ready),
          missing: baidu.missing,
          siteEnv: baidu.siteEnv,
          tokenEnv: baidu.tokenEnv,
          siteFromEnv: baidu.siteFromEnv,
          tokenFromEnv: baidu.tokenFromEnv,
          site: baidu.site || config.baidu.site || '',
          siteSaved: baidu.siteSaved,
          tokenSaved: baidu.tokenSaved,
        }
      : { ready: false, disabled: true, reason: baidu.reason },
    google: google.enabled
      ? {
          ready: Boolean(google.ready),
          missing: google.missing,
          siteUrl: google.siteUrl || '',
          credentialsEnv: google.credentialsEnv,
          credentialsPath: google.credentialsPath || '',
          credentialsFromEnv: google.credentialsFromEnv,
          credentialsSource: google.credentialsSource,
          clientEmail: google.clientEmail,
        }
      : { ready: false, disabled: true, reason: google.reason },
  }
  const readyEngines = Object.entries(engines).filter(([, v]) => v.ready).map(([k]) => k)
  return {
    plugin: 'dsh-search-submit',
    version: PLUGIN_VERSION,
    disclaimer: 'Submission requests a crawl/update only. It does not guarantee indexing, ranking, or timing.',
    allowedHosts: config.allowedHosts,
    allowedHostsConfigured: config.allowedHosts.length > 0,
    maxUrlsPerCall: config.maxUrlsPerCall,
    timeoutMs: config.timeoutMs,
    engines,
    readyEngines,
    nextSteps: [
      config.allowedHosts.length === 0
        ? '在设置中填写 allowedHosts（例如 www.example.com）。'
        : null,
      engines.indexnow && !engines.indexnow.disabled && !engines.indexnow.ready
        ? 'IndexNow：配置密钥（环境变量或设置页）与 keyLocation（站点上的 key.txt URL）。'
        : null,
      engines.baidu && !engines.baidu.disabled && !engines.baidu.ready
        ? '百度：在搜索资源平台验证站点后填写 site 与 token。'
        : null,
      engines.google?.disabled
        ? 'Google Indexing API 默认关闭；普通网页更建议 Search Console + sitemap。'
        : engines.google && !engines.google.ready
          ? 'Google：启用后配置服务账号 JSON 路径或环境变量。'
          : null,
      '站长平台的所有权验证必须在 Google / 百度后台完成，插件无法代替。',
    ].filter(Boolean),
  }
}

function parseHttpUrl(raw, allowedHosts) {
  let url
  try {
    url = new URL(raw.trim())
  } catch {
    throw new Error(`Invalid URL: ${raw}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Only http(s) URLs are allowed: ${raw}`)
  }
  if (url.username || url.password) {
    throw new Error(`URLs with embedded credentials are not allowed: ${raw}`)
  }
  const host = normalizeHost(url.hostname)
  const allowed = allowedHosts.map(normalizeHost).filter(Boolean)
  if (allowed.length === 0) {
    throw new Error('allowedHosts is empty — configure hosts in Settings before submitting')
  }
  const ok = allowed.some((entry) => host === entry || host.endsWith(`.${entry}`))
  if (!ok) throw new Error(`Host "${host}" is not in allowedHosts: ${allowed.join(', ')}`)
  return url
}

function mergeTimeoutSignal(timeoutMs, outer) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`request timed out after ${timeoutMs}ms`)), timeoutMs)
  const onOuter = () => controller.abort(outer?.reason ?? new Error('aborted'))
  if (outer) {
    if (outer.aborted) onOuter()
    else outer.addEventListener('abort', onOuter, { once: true })
  }
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer)
      if (outer) outer.removeEventListener('abort', onOuter)
    },
  }
}

async function fetchText(url, init, timeoutMs, outer) {
  const { signal, cleanup } = mergeTimeoutSignal(timeoutMs, outer)
  try {
    const response = await fetch(url, { ...init, signal })
    const text = await response.text()
    return { ok: response.ok, status: response.status, headers: response.headers, text }
  } finally {
    cleanup()
  }
}

async function submitIndexNow(urls, indexNow, timeoutMs, signal) {
  if (!indexNow.ready) {
    return { engine: 'indexnow', ok: false, error: `not configured: ${(indexNow.missing ?? []).join('; ')}` }
  }
  const host = new URL(urls[0]).host
  const body = {
    host,
    key: indexNow.key,
    keyLocation: indexNow.keyLocation,
    urlList: urls,
  }
  const result = await fetchText(
    indexNow.endpoint,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    },
    timeoutMs,
    signal,
  )
  return {
    engine: 'indexnow',
    ok: result.status >= 200 && result.status < 300,
    status: result.status,
    endpoint: indexNow.endpoint,
    submitted: urls.length,
    body: result.text.slice(0, 2000),
  }
}

async function submitBaidu(urls, baidu, timeoutMs, signal) {
  if (!baidu.ready) {
    return { engine: 'baidu', ok: false, error: `not configured: ${(baidu.missing ?? []).join('; ')}` }
  }
  const endpoint = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(baidu.site)}&token=${encodeURIComponent(baidu.token)}`
  const result = await fetchText(
    endpoint,
    {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: urls.join('\n'),
    },
    timeoutMs,
    signal,
  )
  let parsed
  try { parsed = JSON.parse(result.text) } catch { parsed = undefined }
  const ok = result.status >= 200 && result.status < 300 && !parsed?.error
  return {
    engine: 'baidu',
    ok,
    status: result.status,
    endpoint: endpoint.replace(baidu.token, '***'),
    submitted: urls.length,
    body: result.text.slice(0, 2000),
    parsed,
  }
}

async function googleAccessToken(credentials, timeoutMs, signal) {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'RS256', typ: 'JWT' }
  const claim = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/indexing',
    aud: credentials.token_uri || 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }
  const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url')
  const unsigned = `${encode(header)}.${encode(claim)}`
  const key = createPrivateKey(credentials.private_key)
  const signature = createSign('RSA-SHA256').update(unsigned).end().sign(key, 'base64url')
  const assertion = `${unsigned}.${signature}`
  const tokenUri = credentials.token_uri || 'https://oauth2.googleapis.com/token'
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  })
  const result = await fetchText(
    tokenUri,
    {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
    timeoutMs,
    signal,
  )
  if (!result.ok) {
    throw new Error(`Google token exchange failed HTTP ${result.status}: ${result.text.slice(0, 500)}`)
  }
  const json = JSON.parse(result.text)
  if (!json.access_token) throw new Error('Google token response missing access_token')
  return json.access_token
}

async function submitGoogle(urls, google, timeoutMs, signal, type = 'URL_UPDATED') {
  if (!google.ready) {
    return { engine: 'google', ok: false, error: `not configured: ${(google.missing ?? []).join('; ')}` }
  }
  if (google.siteUrl) {
    const prefix = google.siteUrl.replace(/\/+$/u, '')
    for (const item of urls) {
      if (!item.startsWith(prefix) && !item.startsWith(`${prefix}/`)) {
        return { engine: 'google', ok: false, error: `URL not under google.siteUrl (${google.siteUrl}): ${item}` }
      }
    }
  }
  const accessToken = await googleAccessToken(google.credentials, timeoutMs, signal)
  const results = []
  let allOk = true
  for (const url of urls) {
    const result = await fetchText(
      'https://indexing.googleapis.com/v3/urlNotifications:publish',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json; charset=utf-8',
          authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ url, type }),
      },
      timeoutMs,
      signal,
    )
    const rowOk = result.status >= 200 && result.status < 300
    if (!rowOk) allOk = false
    results.push({ url, ok: rowOk, status: result.status, body: result.text.slice(0, 1000) })
  }
  return {
    engine: 'google',
    ok: allOk,
    type,
    submitted: urls.length,
    note: 'Google Indexing API is limited for many ordinary pages; prefer Search Console sitemaps.',
    results,
  }
}

async function inspectTarget(target, allowedHosts, timeoutMs, signal) {
  const kind = target.includes('robots.txt')
    ? 'robots'
    : target.includes('sitemap')
      ? 'sitemap'
      : 'url'
  const hostAllow = allowedHosts.length > 0
    ? allowedHosts
    : [normalizeHost(new URL(target).hostname)]
  const url = parseHttpUrl(target, hostAllow)
  const result = await fetchText(String(url), { method: 'GET', redirect: 'follow' }, timeoutMs, signal)
  return {
    kind,
    requested: target,
    resolved: String(url),
    ok: result.status >= 200 && result.status < 400,
    status: result.status,
    contentType: result.headers.get('content-type') ?? undefined,
    bytes: Buffer.byteLength(result.text, 'utf8'),
    preview: result.text.slice(0, 1500),
    hints: [
      result.status === 404 && kind === 'sitemap' ? 'sitemap.xml not found' : null,
      /noindex/i.test(result.text) && kind === 'url' ? 'response may contain noindex' : null,
    ].filter(Boolean),
  }
}

function responseJson(res, status, body) {
  const bytes = Buffer.from(JSON.stringify(body))
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Content-Length', String(bytes.length))
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  res.writeHead(status)
  res.end(bytes)
}

function requestError(res, status, code, message) {
  responseJson(res, status, { ok: false, error: { code, message } })
}

function sameOriginPost(req) {
  const origin = req.headers.origin
  if (!origin) return true
  try {
    const host = req.headers.host
    if (!host) return false
    const o = new URL(origin)
    return o.host === host
  } catch {
    return false
  }
}

async function readJson(req, maxBytes = 256 * 1024) {
  const contentType = req.headers['content-type']?.split(';', 1)[0]?.trim().toLowerCase()
  if (contentType !== 'application/json') throw new TypeError('Content-Type must be application/json')
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    bytes += part.length
    if (bytes > maxBytes) throw new RangeError(`request body exceeds ${maxBytes} bytes`)
    chunks.push(part)
  }
  if (chunks.length === 0) throw new TypeError('request body is empty')
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/**
 * Merge UI save payload into existing config without wiping secrets the UI omitted.
 * @param {object} current
 * @param {object} incoming
 */
function mergeSavedConfig(current, incoming) {
  const base = normalizeConfig({
    ...current,
    ...incoming,
    indexNow: { ...current.indexNow, ...(isRecord(incoming.indexNow) ? incoming.indexNow : {}) },
    baidu: { ...current.baidu, ...(isRecord(incoming.baidu) ? incoming.baidu : {}) },
    google: { ...current.google, ...(isRecord(incoming.google) ? incoming.google : {}) },
  })
  // Secret fields: empty string from UI means "keep previous" unless clearSecret flags set.
  const indexNowIn = isRecord(incoming.indexNow) ? incoming.indexNow : {}
  const baiduIn = isRecord(incoming.baidu) ? incoming.baidu : {}
  if (indexNowIn.clearKey === true) base.indexNow.key = ''
  else if (!toStr(indexNowIn.key).trim()) base.indexNow.key = current.indexNow.key
  else base.indexNow.key = toStr(indexNowIn.key).trim()

  if (baiduIn.clearToken === true) base.baidu.token = ''
  else if (!toStr(baiduIn.token).trim()) base.baidu.token = current.baidu.token
  else base.baidu.token = toStr(baiduIn.token).trim()

  return base
}

function settingsRevision(ctx) {
  try {
    const rows = ctx.settings.describe?.() ?? []
    const row = rows.find((item) => item.ns === SETTINGS_NS)
    return row?.revision ?? 0
  } catch {
    return 0
  }
}

function settingsWritable(ctx) {
  try {
    return ctx.settings.writable !== false
  } catch {
    return true
  }
}

function buildSnapshot(ctx, settingsScope) {
  const config = normalizeConfig(settingsScope.get())
  return {
    schemaVersion: 1,
    pluginVersion: PLUGIN_VERSION,
    writable: settingsWritable(ctx),
    settings: {
      value: publicSettingsValue(config),
      revision: settingsRevision(ctx),
      applies: 'live',
    },
    setup: setupReport(config),
  }
}

function installWeb(ctx, settingsScope) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => {
      const dispose = webCtx.webServer.register({
        kind: 'exact',
        path: SETTINGS_ROUTE,
        handler: (req, res) => {
          void (async () => {
            try {
              if (req.method === 'GET' || req.method === 'HEAD') {
                responseJson(res, 200, { ok: true, value: buildSnapshot(ctx, settingsScope) })
                return
              }
              if (req.method !== 'POST') {
                res.setHeader('Allow', 'GET, POST')
                requestError(res, 405, 'method-not-allowed', 'Use GET or POST')
                return
              }
              if (!sameOriginPost(req)) {
                requestError(res, 403, 'origin-rejected', 'The request must originate from this DSH Web application')
                return
              }
              const payload = await readJson(req)
              if (!isRecord(payload) || typeof payload.action !== 'string') {
                requestError(res, 400, 'bad-request', 'payload must include action')
                return
              }
              const current = normalizeConfig(settingsScope.get())
              if (payload.action === 'setup') {
                responseJson(res, 200, { ok: true, value: buildSnapshot(ctx, settingsScope) })
                return
              }
              if (payload.action === 'save') {
                if (!settingsWritable(ctx)) {
                  requestError(res, 403, 'read-only', 'Settings provider is read-only')
                  return
                }
                const incoming = isRecord(payload.value) ? payload.value : {}
                const next = mergeSavedConfig(current, incoming)
                try {
                  Config(next)
                } catch (error) {
                  requestError(res, 400, 'invalid-config', error instanceof Error ? error.message : String(error))
                  return
                }
                const expectedRevision = typeof payload.expectedRevision === 'number'
                  ? payload.expectedRevision
                  : undefined
                // CAS lives on the provider surface (scope has no revision param).
                await ctx.settings.replace(SETTINGS_NS, next, expectedRevision)
                responseJson(res, 200, { ok: true, value: buildSnapshot(ctx, settingsScope) })
                return
              }
              requestError(res, 400, 'bad-request', `unknown action ${JSON.stringify(payload.action)}`)
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error)
              if (error instanceof Error && /conflict|revision/i.test(message)) {
                requestError(res, 409, 'settings-conflict', message)
                return
              }
              requestError(res, error instanceof RangeError ? 413 : 400, 'request-failed', message)
            }
          })()
        },
      })
      return dispose
    }, 'dsh-search-submit: web settings route')
  })
}

function getLiveConfig(settingsScope) {
  try {
    return normalizeConfig(settingsScope.get())
  } catch {
    return normalizeConfig({})
  }
}

export function apply(ctx, config = {}) {
  const base = normalizeConfig(config)
  const settingsScope = ctx.settings.register(SETTINGS_NS, Config, {
    base,
    applies: 'live',
    validate: (value) => {
      normalizeConfig(value)
    },
  })

  installWeb(ctx, settingsScope)

  const live = () => getLiveConfig(settingsScope)

  ctx.tools.register(defineTool({
    name: 'search_submit_setup',
    description:
      'Check whether dsh-search-submit is configured for IndexNow, Baidu URL push, and optional Google Indexing API. '
      + 'Does not submit anything. Prefer the Settings → 搜索提交 page for interactive configuration.',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_a, value) => [{
        type: 'text',
        text: [
          '# search-submit setup',
          '',
          `**allowedHosts:** ${(value.allowedHosts ?? []).join(', ') || '(empty)'}`,
          `**ready engines:** ${(value.readyEngines ?? []).join(', ') || '(none)'}`,
          '',
          '## Next steps',
          ...(value.nextSteps ?? []).map((line) => `- ${line}`),
          '',
          `_${value.disclaimer}_`,
        ].join('\n'),
      }],
    },
    async execute() {
      return setupReport(live())
    },
  }))

  ctx.tools.register(defineTool({
    name: 'search_submit_inspect',
    description: 'HTTP-check public URLs (page, robots.txt, sitemap.xml) before submission.',
    parameters: {
      urls: { type: 'array', items: { type: 'string' }, description: 'Absolute http(s) URLs' },
      url: { type: 'string', description: 'Single URL' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_a, value) => [{
        type: 'text',
        text: [
          '# inspect',
          '',
          ...(value.results ?? []).map((row) =>
            `- **${row.status ?? 'ERR'}** ${row.requested}${row.ok ? '' : ' (failed)'}`,
          ),
        ].join('\n'),
      }],
    },
    async execute(args, exec) {
      const list = toStrArray(args.urls)
      const single = toStr(args.url).trim()
      if (single) list.unshift(single)
      if (!list.length) throw new Error('Provide url or urls[]')
      const config = live()
      const results = []
      for (const item of list) {
        try {
          results.push(await inspectTarget(item, config.allowedHosts, config.timeoutMs, exec.signal))
        } catch (error) {
          results.push({
            requested: item,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          })
        }
      }
      return { results }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'search_submit_urls',
    description:
      'Submit published http(s) URLs to indexnow / baidu / google. '
      + 'Only allowedHosts from Settings are accepted. Not an inclusion guarantee.',
    parameters: {
      urls: { type: 'array', items: { type: 'string' } },
      url: { type: 'string' },
      engines: { type: 'array', items: { type: 'string' }, description: 'indexnow | baidu | google' },
      google_type: { type: 'string', description: 'URL_UPDATED | URL_DELETED' },
      dry_run: { type: 'boolean' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_a, value) => [{
        type: 'text',
        text: [
          `# search_submit_urls${value.dry_run ? ' (dry-run)' : ''}`,
          '',
          `**URLs:** ${value.urlCount ?? 0}`,
          `**Engines:** ${(value.engines ?? []).join(', ')}`,
          '',
          ...(value.results ?? []).map((row) => {
            if (row.error) return `- **${row.engine}**: FAIL — ${row.error}`
            if (row.skipReason) return `- **${row.engine}**: skip — ${row.skipReason}`
            return `- **${row.engine}**: ${row.ok ? 'OK' : 'FAIL'} HTTP ${row.status ?? '—'}`
          }),
          '',
          `_${value.disclaimer}_`,
        ].join('\n'),
      }],
    },
    async execute(args, exec) {
      const config = live()
      const list = toStrArray(args.urls)
      const single = toStr(args.url).trim()
      if (single) list.unshift(single)
      if (!list.length) throw new Error('Provide url or urls[]')
      if (list.length > config.maxUrlsPerCall) {
        throw new Error(`Too many URLs (${list.length}); max is ${config.maxUrlsPerCall}`)
      }
      const normalized = list.map((item) => String(parseHttpUrl(item, config.allowedHosts)))
      const seen = new Set()
      const urls = []
      for (const item of normalized) {
        if (seen.has(item)) continue
        seen.add(item)
        urls.push(item)
      }
      const indexNow = resolveIndexNow(config)
      const baidu = resolveBaidu(config)
      const google = resolveGoogle(config)
      const readyMap = {
        indexnow: Boolean(indexNow.ready),
        baidu: Boolean(baidu.ready),
        google: Boolean(google.ready),
      }
      let wanted = toStrArray(args.engines).map((item) => item.toLowerCase())
      if (!wanted.length) {
        wanted = Object.entries(readyMap).filter(([, ready]) => ready).map(([name]) => name)
      }
      for (const engine of wanted) {
        if (!['indexnow', 'baidu', 'google'].includes(engine)) {
          throw new Error(`Unknown engine "${engine}"`)
        }
      }
      if (!wanted.length) {
        throw new Error('No engines ready. Open Settings → 搜索提交 or run search_submit_setup.')
      }
      const disclaimer = 'Submission is a crawl/update request only — not a guarantee of indexing or ranking.'
      if (args.dry_run) {
        return {
          dry_run: true,
          urlCount: urls.length,
          urls,
          engines: wanted,
          results: wanted.map((engine) => ({
            engine,
            ok: readyMap[engine],
            skipReason: readyMap[engine] ? undefined : 'engine not configured/ready',
          })),
          disclaimer,
        }
      }
      const googleType = toStr(args.google_type, 'URL_UPDATED').trim() || 'URL_UPDATED'
      const results = []
      for (const engine of wanted) {
        try {
          if (engine === 'indexnow') results.push(await submitIndexNow(urls, indexNow, config.timeoutMs, exec.signal))
          else if (engine === 'baidu') results.push(await submitBaidu(urls, baidu, config.timeoutMs, exec.signal))
          else results.push(await submitGoogle(urls, google, config.timeoutMs, exec.signal, googleType))
        } catch (error) {
          results.push({
            engine,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          })
        }
      }
      return {
        dry_run: false,
        requestId: randomUUID(),
        urlCount: urls.length,
        urls,
        engines: wanted,
        results,
        disclaimer,
      }
    },
  }))

  ctx.logger?.info?.('dsh-search-submit %s: tools + settings page registered', PLUGIN_VERSION)
}
