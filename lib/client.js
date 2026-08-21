/** dsh-search-submit settings client (plain controls) */
window.__ModuleLoader__.load({
  id: 'dsh-search-submit',
  factory: (require) => {
    const React = require('react')
    const { useEffect, useState, useSyncExternalStore, createElement: h, Fragment } = React
    const NS = 'search-submit'
    const ROUTE = '/_dsh/search-submit/settings'
    const en = {
      nav: 'Search Submit',
      title: 'Search engine URL submit',
      intro: 'Submit published URLs to IndexNow / Baidu / optional Google Indexing API. Crawl request only — not inclusion guarantee.',
      hosts: 'Allowed hosts',
      hostsHint: 'One hostname per line, e.g. www.example.com',
      maxUrls: 'Max URLs per call',
      timeout: 'HTTP timeout (ms)',
      indexNow: 'IndexNow',
      indexNowHint: 'Put key file on site; set keyLocation to its public URL.',
      enabled: 'Enabled',
      keyEnv: 'Key env var',
      key: 'Key (blank keeps saved/env)',
      keyLocation: 'Key file URL',
      endpoint: 'Endpoint',
      baidu: 'Baidu push',
      baiduHint: 'site + token from Baidu webmaster ordinary push.',
      site: 'Site URL',
      token: 'Token (blank keeps saved/env)',
      google: 'Google Indexing API',
      googleHint: 'Optional/limited. Prefer Search Console + sitemap.',
      credentialsEnv: 'Credentials env',
      credentialsPath: 'Service account JSON path',
      siteUrl: 'Site URL prefix',
      status: 'Status',
      ready: 'Ready engines',
      none: '(none)',
      reload: 'Reload',
      save: 'Save',
      saving: 'Saving…',
      check: 'Refresh status',
      saved: 'Saved. Tools pick up config immediately.',
      readOnly: 'Read-only.',
      loading: 'Loading…',
      hasSecret: 'saved',
      noSecret: 'not set',
      missing: 'Missing',
      nextSteps: 'Next steps',
      disclaimer: 'Note',
      loadError: 'Failed to load',
      missingInject: 'Missing inject (controller/t). Refresh page.',
    }
    const zh = {
      nav: '搜索提交',
      title: '搜索引擎 URL 提交',
      intro: '向 IndexNow / 百度普通推送 / 可选 Google Indexing API 提交已发布 URL。仅请求抓取，不保证收录。请先完成站长平台网站验证。',
      hosts: '允许的域名',
      hostsHint: '每行一个主机名，例如 www.example.com',
      maxUrls: '单次最多 URL 数',
      timeout: '请求超时（毫秒）',
      indexNow: 'IndexNow',
      indexNowHint: '站点放置密钥文件，keyLocation 填公网 URL。',
      enabled: '启用',
      keyEnv: '密钥环境变量',
      key: '密钥（留空保留已保存/环境变量）',
      keyLocation: '密钥文件 URL',
      endpoint: '接口地址',
      baidu: '百度推送',
      baiduHint: '百度搜索资源平台普通收录的 site 与 token。',
      site: '站点 URL',
      token: 'Token（留空保留已保存/环境变量）',
      google: 'Google Indexing API',
      googleHint: '可选；普通页有限。更建议 Search Console + sitemap。',
      credentialsEnv: '凭证环境变量',
      credentialsPath: '服务账号 JSON 路径',
      siteUrl: '站点 URL 前缀',
      status: '配置状态',
      ready: '已就绪引擎',
      none: '（无）',
      reload: '重新加载',
      save: '保存',
      saving: '保存中…',
      check: '刷新状态',
      saved: '已保存。工具立即生效。',
      readOnly: '只读',
      loading: '加载中…',
      hasSecret: '已保存',
      noSecret: '未设置',
      missing: '缺少',
      nextSteps: '下一步',
      disclaimer: '说明',
      loadError: '加载失败',
      missingInject: '设置页注入失败，请刷新页面。',
    }
    const CSS = '.ssub-section{max-width:760px;display:flex;flex-direction:column;gap:14px;padding:4px 0 24px;color:var(--dsw-alias-label-primary,#111)}.ssub-title{margin:0;font-size:16px;font-weight:500}.ssub-intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary,#666)}.ssub-card{border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.08));border-radius:12px;background:var(--dsw-alias-bg-layer-1,#fafafa);padding:12px 14px;display:grid;gap:10px}.ssub-card-title{font-size:14px;font-weight:500}.ssub-card-hint{margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary,#666)}.ssub-field{display:grid;gap:4px;flex:1 1 200px;min-width:0}.ssub-label{font-size:12px;color:var(--dsw-alias-label-secondary,#444)}.ssub-hint{font-size:11px;color:#888}.ssub-input,.ssub-textarea{width:100%;box-sizing:border-box;border-radius:8px;border:1px solid rgba(0,0,0,.12);background:#fff;padding:8px 10px;font:inherit;font-size:13px}.ssub-textarea{min-height:72px;resize:vertical}.ssub-row{display:flex;gap:12px;flex-wrap:wrap}.ssub-check{display:inline-flex;gap:8px;align-items:center;font-size:13px}.ssub-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ssub-btn{border-radius:8px;border:1px solid rgba(0,0,0,.12);background:#fff;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.ssub-btn:disabled{opacity:.5;cursor:not-allowed}.ssub-btn-primary{background:#111;color:#fff;border-color:transparent}.ssub-status-line{font-size:12px;line-height:18px}.ssub-ok{color:#0a7}.ssub-bad{color:#c33}.ssub-msg{margin:0;font-size:12px}.ssub-msg.ok{color:#0a7}.ssub-msg.err{color:#c33}.ssub-loading{padding:20px;border-radius:12px;background:#f3f3f3;font-size:13px}.ssub-list{margin:0;padding-left:18px;font-size:12px;color:#444}'
    function installStyles() {
      const id = 'dsh-search-submit/client'
      if (document.querySelector('style[data-plugin-css="' + id + '"]')) return function () {}
      const s = document.createElement('style')
      s.setAttribute('data-plugin-css', id)
      s.textContent = CSS
      document.head.appendChild(s)
      return function () { s.remove() }
    }
    function api(init) {
      return fetch(ROUTE, Object.assign({ credentials: 'same-origin' }, init || {})).then(function (r) {
        return r.json().then(function (b) {
          if (!r.ok || !b || !b.ok) throw new Error((b && b.error && b.error.message) || ('HTTP ' + r.status))
          return b.value
        })
      })
    }
    function Controller() {
      this.state = { status: 'idle' }
      this.listeners = new Set()
      this.generation = 0
      this.subscribe = (fn) => {
        this.listeners.add(fn)
        return () => this.listeners.delete(fn)
      }
      this.snapshot = () => this.state
    }
    Controller.prototype.set = function (n) {
      this.state = n
      this.listeners.forEach((fn) => { try { fn() } catch (e) {} })
    }
    Controller.prototype.load = function () {
      const g = ++this.generation
      this.set(Object.assign({}, this.state, { status: 'loading', error: undefined, message: undefined, action: undefined }))
      return api().then((s) => {
        if (g !== this.generation) return
        this.set({ status: 'ready', snapshot: s })
      }, (e) => {
        if (g !== this.generation) return
        this.set(Object.assign({}, this.state, { status: 'error', error: e.message || String(e) }))
      })
    }
    Controller.prototype.save = function (value, rev) {
      this.set(Object.assign({}, this.state, { action: 'save', error: undefined, message: undefined }))
      return api({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', expectedRevision: rev, value }),
      }).then((s) => {
        this.set({ status: 'ready', snapshot: s, message: 'saved', action: undefined })
        return true
      }, (e) => {
        this.set(Object.assign({}, this.state, { action: undefined, error: e.message || String(e) }))
        return false
      })
    }
    Controller.prototype.refresh = function () {
      this.set(Object.assign({}, this.state, { action: 'check', error: undefined, message: undefined }))
      return api({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'setup' }),
      }).then((s) => this.set({ status: 'ready', snapshot: s, action: undefined }), (e) => this.set(Object.assign({}, this.state, { action: undefined, error: e.message || String(e) })))
    }
    const hostsToText = (hs) => (hs || []).join('\n')
    const textToHosts = (t) => String(t || '').split(/[\n,;\s]+/).map((s) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean)
    function Field({ label, hint, control }) {
      return h('div', { className: 'ssub-field' }, h('div', { className: 'ssub-label' }, label), control || null, hint ? h('div', { className: 'ssub-hint' }, hint) : null)
    }
    function Btn({ primary, disabled, onClick, children }) {
      return h('button', { type: 'button', className: 'ssub-btn' + (primary ? ' ssub-btn-primary' : ''), disabled: !!disabled, onClick }, children)
    }
    function engineLine(t, name, info) {
      if (!info || info.disabled) return h('div', { className: 'ssub-status-line', key: name }, name + ': off')
      if (info.ready) return h('div', { className: 'ssub-status-line ssub-ok', key: name }, name + ': ready')
      const m = (info.missing || []).join('; ')
      return h('div', { className: 'ssub-status-line ssub-bad', key: name }, name + ': ' + t('missing') + (m ? ' — ' + m : ''))
    }
    function SettingsSection(props) {
      if (!props.controller || typeof props.t !== 'function') {
        return h('div', { className: 'ssub-section' }, h('p', { className: 'ssub-msg err' }, en.missingInject))
      }
      return h(Loaded, { controller: props.controller, t: props.t })
    }
    function Loaded({ controller, t }) {
      const state = useSyncExternalStore(controller.subscribe, controller.snapshot, controller.snapshot)
      const snap = state.snapshot
      const value = (snap && snap.settings && snap.settings.value) || {}
      const setup = (snap && snap.setup) || {}
      const [hostsText, setHostsText] = useState('')
      const [maxUrls, setMaxUrls] = useState('100')
      const [timeoutMs, setTimeoutMs] = useState('30000')
      const [inEnabled, setInEnabled] = useState(true)
      const [inKeyEnv, setInKeyEnv] = useState('INDEXNOW_KEY')
      const [inKey, setInKey] = useState('')
      const [inKeyLocation, setInKeyLocation] = useState('')
      const [inEndpoint, setInEndpoint] = useState('https://api.indexnow.org/indexnow')
      const [bdEnabled, setBdEnabled] = useState(true)
      const [bdSite, setBdSite] = useState('')
      const [bdToken, setBdToken] = useState('')
      const [bdSiteEnv, setBdSiteEnv] = useState('BAIDU_PUSH_SITE')
      const [bdTokenEnv, setBdTokenEnv] = useState('BAIDU_PUSH_TOKEN')
      const [gEnabled, setGEnabled] = useState(false)
      const [gCredEnv, setGCredEnv] = useState('GOOGLE_INDEXING_CREDENTIALS')
      const [gCredPath, setGCredPath] = useState('')
      const [gSiteUrl, setGSiteUrl] = useState('')
      useEffect(() => { if (state.status === 'idle') controller.load() }, [controller, state.status])
      const revision = snap && snap.settings ? snap.settings.revision : undefined
      useEffect(() => {
        if (!snap || !snap.settings || !snap.settings.value) return
        const v = snap.settings.value
        setHostsText(hostsToText(v.allowedHosts))
        setMaxUrls(String(v.maxUrlsPerCall ?? 100))
        setTimeoutMs(String(v.timeoutMs ?? 30000))
        const i = v.indexNow || {}
        setInEnabled(i.enabled !== false)
        setInKeyEnv(i.keyEnv || 'INDEXNOW_KEY')
        setInKey('')
        setInKeyLocation(i.keyLocation || '')
        setInEndpoint(i.endpoint || 'https://api.indexnow.org/indexnow')
        const b = v.baidu || {}
        setBdEnabled(b.enabled !== false)
        setBdSite(b.site || '')
        setBdToken('')
        setBdSiteEnv(b.siteEnv || 'BAIDU_PUSH_SITE')
        setBdTokenEnv(b.tokenEnv || 'BAIDU_PUSH_TOKEN')
        const g = v.google || {}
        setGEnabled(!!g.enabled)
        setGCredEnv(g.credentialsEnv || 'GOOGLE_INDEXING_CREDENTIALS')
        setGCredPath(g.credentialsPath || '')
        setGSiteUrl(g.siteUrl || '')
      }, [revision])
      if (state.status === 'idle' || (state.status === 'loading' && !snap)) {
        return h('div', { className: 'ssub-loading' }, t('loading'))
      }
      if (!snap) {
        return h('div', { className: 'ssub-section' },
          h('p', { className: 'ssub-msg err' }, state.error || t('loadError')),
          h(Btn, { onClick: () => controller.load() }, t('reload')),
        )
      }
      const writable = snap.writable !== false
      const busy = state.action === 'save' || state.action === 'check'
      const engines = setup.engines || {}
      const onSave = () => controller.save({
        allowedHosts: textToHosts(hostsText),
        maxUrlsPerCall: Number(maxUrls) || 100,
        timeoutMs: Number(timeoutMs) || 30000,
        indexNow: { enabled: inEnabled, keyEnv: inKeyEnv, key: inKey, keyLocation: inKeyLocation, endpoint: inEndpoint },
        baidu: { enabled: bdEnabled, siteEnv: bdSiteEnv, tokenEnv: bdTokenEnv, site: bdSite, token: bdToken },
        google: { enabled: gEnabled, credentialsEnv: gCredEnv, credentialsPath: gCredPath, siteUrl: gSiteUrl },
      }, snap.settings.revision)
      const inp = (val, set, extra = {}) => h('input', Object.assign({
        className: 'ssub-input',
        value: val,
        disabled: !writable || busy,
        onChange: (e) => set(e.target.value),
      }, extra))
      return h('div', { className: 'ssub-section' },
        h('h2', { className: 'ssub-title' }, t('title')),
        h('p', { className: 'ssub-intro' }, t('intro')),
        h('div', { className: 'ssub-card' },
          h(Field, {
            label: t('hosts'),
            hint: t('hostsHint'),
            control: h('textarea', {
              className: 'ssub-textarea',
              value: hostsText,
              disabled: !writable || busy,
              onChange: (e) => setHostsText(e.target.value),
            }),
          }),
          h('div', { className: 'ssub-row' },
            h(Field, { label: t('maxUrls'), control: inp(maxUrls, setMaxUrls, { style: { maxWidth: 160 } }) }),
            h(Field, { label: t('timeout'), control: inp(timeoutMs, setTimeoutMs, { style: { maxWidth: 160 } }) }),
          ),
        ),
        h('div', { className: 'ssub-card' },
          h('div', { className: 'ssub-card-title' }, t('indexNow')),
          h('p', { className: 'ssub-card-hint' }, t('indexNowHint')),
          h('label', { className: 'ssub-check' },
            h('input', { type: 'checkbox', checked: inEnabled, disabled: !writable || busy, onChange: (e) => setInEnabled(e.target.checked) }),
            ' ' + t('enabled'),
          ),
          h(Field, { label: t('keyLocation'), control: inp(inKeyLocation, setInKeyLocation, { disabled: !writable || busy || !inEnabled, placeholder: 'https://www.example.com/<key>.txt' }) }),
          h(Field, { label: t('key'), hint: (value.indexNow && value.indexNow.hasSavedKey) ? t('hasSecret') : t('noSecret'), control: inp(inKey, setInKey, { type: 'password', disabled: !writable || busy || !inEnabled, autoComplete: 'off', placeholder: '••••••••' }) }),
          h(Field, { label: t('keyEnv'), control: inp(inKeyEnv, setInKeyEnv, { disabled: !writable || busy || !inEnabled }) }),
          h(Field, { label: t('endpoint'), control: inp(inEndpoint, setInEndpoint, { disabled: !writable || busy || !inEnabled }) }),
        ),
        h('div', { className: 'ssub-card' },
          h('div', { className: 'ssub-card-title' }, t('baidu')),
          h('p', { className: 'ssub-card-hint' }, t('baiduHint')),
          h('label', { className: 'ssub-check' },
            h('input', { type: 'checkbox', checked: bdEnabled, disabled: !writable || busy, onChange: (e) => setBdEnabled(e.target.checked) }),
            ' ' + t('enabled'),
          ),
          h(Field, { label: t('site'), control: inp(bdSite, setBdSite, { disabled: !writable || busy || !bdEnabled, placeholder: 'https://www.example.com' }) }),
          h(Field, { label: t('token'), hint: (value.baidu && value.baidu.hasSavedToken) ? t('hasSecret') : t('noSecret'), control: inp(bdToken, setBdToken, { type: 'password', disabled: !writable || busy || !bdEnabled, autoComplete: 'off', placeholder: '••••••••' }) }),
          h('div', { className: 'ssub-row' },
            h(Field, { label: 'site env', control: inp(bdSiteEnv, setBdSiteEnv, { disabled: !writable || busy || !bdEnabled }) }),
            h(Field, { label: 'token env', control: inp(bdTokenEnv, setBdTokenEnv, { disabled: !writable || busy || !bdEnabled }) }),
          ),
        ),
        h('div', { className: 'ssub-card' },
          h('div', { className: 'ssub-card-title' }, t('google')),
          h('p', { className: 'ssub-card-hint' }, t('googleHint')),
          h('label', { className: 'ssub-check' },
            h('input', { type: 'checkbox', checked: gEnabled, disabled: !writable || busy, onChange: (e) => setGEnabled(e.target.checked) }),
            ' ' + t('enabled'),
          ),
          h(Field, { label: t('credentialsPath'), control: inp(gCredPath, setGCredPath, { disabled: !writable || busy || !gEnabled, placeholder: 'C:\\secrets\\gcp-indexing.json' }) }),
          h(Field, { label: t('credentialsEnv'), control: inp(gCredEnv, setGCredEnv, { disabled: !writable || busy || !gEnabled }) }),
          h(Field, { label: t('siteUrl'), control: inp(gSiteUrl, setGSiteUrl, { disabled: !writable || busy || !gEnabled, placeholder: 'https://www.example.com/' }) }),
        ),
        h('div', { className: 'ssub-card' },
          h('div', { className: 'ssub-card-title' }, t('status')),
          h('div', { className: 'ssub-status-line' }, t('ready') + ': ' + ((setup.readyEngines && setup.readyEngines.length) ? setup.readyEngines.join(', ') : t('none'))),
          engineLine(t, 'IndexNow', engines.indexnow),
          engineLine(t, 'Baidu', engines.baidu),
          engineLine(t, 'Google', engines.google),
          (setup.nextSteps && setup.nextSteps.length) ? h(Fragment, null,
            h('div', { className: 'ssub-label' }, t('nextSteps')),
            h('ul', { className: 'ssub-list' }, setup.nextSteps.map((line, i) => h('li', { key: String(i) }, line))),
          ) : null,
          setup.disclaimer ? h('div', { className: 'ssub-hint' }, t('disclaimer') + ': ' + setup.disclaimer) : null,
        ),
        h('div', { className: 'ssub-actions' },
          h(Btn, { primary: true, disabled: !writable || busy, onClick: onSave }, state.action === 'save' ? t('saving') : t('save')),
          h(Btn, { disabled: busy, onClick: () => controller.refresh() }, t('check')),
          h(Btn, { disabled: busy, onClick: () => controller.load() }, t('reload')),
          !writable ? h('span', { className: 'ssub-hint' }, t('readOnly')) : null,
        ),
        state.message === 'saved' ? h('p', { className: 'ssub-msg ok' }, t('saved')) : null,
        state.error ? h('p', { className: 'ssub-msg err' }, state.error) : null,
      )
    }
    function apply(ctx) {
      ctx.effect(installStyles, 'dsh-search-submit: styles')
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'dsh-search-submit: locale')
      const t = ctx.locale.bind(NS)
      const controller = new Controller()
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'search-submit',
        order: 35,
        label: () => t('nav'),
        inject: () => ({ controller, t }),
      }, SettingsSection))
    }
    return { apply, inject: ['slots', 'locale'] }
  },
})
