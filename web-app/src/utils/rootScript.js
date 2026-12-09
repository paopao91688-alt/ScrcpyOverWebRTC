/**
 * 生成「参数已内联」的 cp-daemon.sh。
 *
 * 模板始终取自面板自身托管的 /cp-daemon.sh（与手机上实际跑的是同一份），
 * 这里只做两件事：
 *   1. 在 shebang 之后插一段生成标记注释；
 *   2. 把模板里 `KEY="${KEY:-默认值}"` 的默认值替换成表单里的值。
 *
 * 之所以改写默认值而不是在文件末尾再赋一次值，是为了保住脚本原本
 * 「环境变量优先」的语义：手机上依然可以用 CP_ID=xxx sh cp-daemon.sh install 覆盖。
 */

export class RootScriptError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

const CONTROL_CHARS = /[\x00-\x1f\x7f]/
const SAFE_HOST = /^(?:[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?|\[[0-9A-Fa-f:.]+\])$/
const SAFE_ID = /^[A-Za-z0-9._-]*$/
const SAFE_DIR = /^\/[A-Za-z0-9._/-]*$/
const SAFE_HOOK = /^[A-Za-z0-9._-]+\.sh$/
const MARK_BEGIN = '# CLOUDPHONE_PANEL_GENERATED_BEGIN'
const MARK_END = '# CLOUDPHONE_PANEL_GENERATED_END'

function text(value) {
  const raw = String(value ?? '')
  if (CONTROL_CHARS.test(raw)) throw new RootScriptError('invalidChars')
  return raw.trim()
}

/** 双引号上下文转义：写进 "..." 时只需挡住 $ ` " \ 四个字符 */
function dquote(value) {
  return String(value).replace(/[\\"`$]/g, ch => `\\${ch}`)
}

/** POSIX 单引号转义，用于拼「复制即用」的命令 */
export function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

export function normalizePort(value) {
  const port = text(value)
  if (!/^\d+$/.test(port)) throw new RootScriptError('invalidPort')
  const number = Number(port)
  if (!Number.isSafeInteger(number) || number < 1 || number > 65535) {
    throw new RootScriptError('invalidPort')
  }
  return String(number)
}

/**
 * 面板地址：容忍用户粘成 https://host:8443/ 的形式，
 * 顺手把里面带的端口拆出来覆盖端口输入框。
 */
export function splitHostPort(value, fallbackPort = '8443') {
  let host = text(value)
  host = host.replace(/^[a-z][a-z\d+.-]*:\/\//i, '').replace(/\/+$/, '')
  let port = fallbackPort
  const bracket = host.match(/^(\[[0-9A-Fa-f:.]+\])(?::(\d+))?$/)
  if (bracket) {
    host = bracket[1]
    if (bracket[2]) port = bracket[2]
  } else {
    const plain = host.match(/^([^:/]+):(\d+)$/)
    if (plain) {
      host = plain[1]
      port = plain[2]
    }
  }
  if (!host || !SAFE_HOST.test(host)) throw new RootScriptError('invalidHost')
  return { host, port: normalizePort(port) }
}

function normalizeDeviceId(value) {
  const id = text(value)
  if (!SAFE_ID.test(id)) throw new RootScriptError('invalidDeviceId')
  return id
}

function normalizeSnapshot(value) {
  const snap = text(value)
  if (snap === '') return '5'
  if (!/^-?\d+$/.test(snap)) throw new RootScriptError('invalidSnapshot')
  const number = Number(snap)
  if (!Number.isSafeInteger(number) || number < -1 || number > 3600) {
    throw new RootScriptError('invalidSnapshot')
  }
  return String(number)
}

function normalizeDir(value) {
  const dir = text(value)
  if (dir === '') return '/data/local/tmp'
  if (!SAFE_DIR.test(dir) || dir.includes('..') || dir.endsWith('/') || dir.length > 200) {
    throw new RootScriptError('invalidDir')
  }
  return dir
}

function normalizeHook(value) {
  const hook = text(value)
  if (hook === '') return '01-cp.sh'
  if (!SAFE_HOOK.test(hook) || hook.length > 64) throw new RootScriptError('invalidHook')
  return hook
}

function normalizeIce(value) {
  const ice = text(value)
  if (/[\r\n]/.test(ice)) throw new RootScriptError('invalidIce')
  return ice
}

/** 表单值 → 脚本里要写入的 CP_* 字面量 */
export function createRootScriptConfig(options = {}) {
  const { host, port } = splitHostPort(options.host, options.port ?? '8443')
  return {
    CP_HOST: host,
    CP_PORT: port,
    CP_DIR: normalizeDir(options.installDir),
    CP_ID: normalizeDeviceId(options.deviceId),
    CP_SNAP: normalizeSnapshot(options.snapshot),
    CP_ICE: normalizeIce(options.iceServers),
    CP_HOOK: normalizeHook(options.hookName),
    CP_SKIP: options.skipDownload === true ? '1' : '0',
    CP_RAW: options.rawDownload === true ? '1' : '0',
  }
}

function applyDefault(source, key, value) {
  const pattern = new RegExp(`^${key}="\\$\\{${key}:-[^"}]*\\}"$`, 'm')
  if (!pattern.test(source)) throw new RootScriptError('invalidTemplate')
  return source.replace(pattern, () => `${key}="\${${key}:-${dquote(value)}}"`)
}

function stripGeneratedMark(source) {
  // 允许对「已生成过一遍」的脚本再生成（改参数后重复下载同一份模板不会叠加注释）
  const pattern = new RegExp(`${MARK_BEGIN}[\\s\\S]*?${MARK_END}\\n?`, 'g')
  return source.replace(pattern, '')
}

function stamp(date) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + ` ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function safePart(value, fallback) {
  const part = String(value || '').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 48)
  return part || fallback
}

/**
 * @param {string} template 面板上的 cp-daemon.sh 原文
 * @param {object} options  表单值
 * @param {{generatedAt?: Date, origin?: string}} meta
 * @returns {{text: string, filename: string, config: object, pushCommand: string, statusCommand: string}}
 */
export function createRootScript(template, options, meta = {}) {
  if (typeof template !== 'string' || !template.includes('#!/system/bin/sh')) {
    throw new RootScriptError('invalidTemplate')
  }
  const config = createRootScriptConfig(options)
  let source = stripGeneratedMark(template)
  for (const [key, value] of Object.entries(config)) {
    source = applyDefault(source, key, value)
  }

  const when = stamp(meta.generatedAt instanceof Date ? meta.generatedAt : new Date())
  const origin = typeof meta.origin === 'string' && meta.origin ? meta.origin : ''
  const banner = [
    MARK_BEGIN,
    `# 由 CloudPhone 面板生成于 ${when}${origin ? `（${origin}）` : ''}`,
    '# 面板参数已写入下面的默认值；手机上仍可用 CP_ID=... 等环境变量临时覆盖。',
    '# 脚本权限 644 即可，用 sh 执行不需要可执行位。',
    MARK_END,
  ].join('\n')

  const firstBreak = source.indexOf('\n')
  source = `${source.slice(0, firstBreak + 1)}${banner}\n${source.slice(firstBreak + 1)}`

  const hostPart = safePart(config.CP_HOST, 'panel')
  const idPart = safePart(config.CP_ID, 'auto')
  const filename = `cp-daemon-${hostPart}-${idPart}.sh`
  const remote = `${config.CP_DIR}/${filename}`

  return {
    text: source,
    filename,
    config,
    pushCommand: `adb push ${filename} /data/local/tmp/`,
    statusCommand: `su -c 'sh ${remote} status'`,
  }
}

/** 「不下载文件，直接在手机上拉模板再跑」的三行命令 */
export function createPullCommand(options) {
  const config = createRootScriptConfig(options)
  const remote = `${config.CP_DIR}/cp-daemon.sh`
  const env = []
  if (config.CP_ID) env.push(`CP_ID=${shellQuote(config.CP_ID)}`)
  if (config.CP_SNAP !== '5') env.push(`CP_SNAP=${shellQuote(config.CP_SNAP)}`)
  if (config.CP_ICE) env.push(`CP_ICE=${shellQuote(config.CP_ICE)}`)
  if (config.CP_DIR !== '/data/local/tmp') env.push(`CP_DIR=${shellQuote(config.CP_DIR)}`)
  if (config.CP_HOOK !== '01-cp.sh') env.push(`CP_HOOK=${shellQuote(config.CP_HOOK)}`)
  if (config.CP_SKIP !== '0') env.push(`CP_SKIP=${shellQuote(config.CP_SKIP)}`)
  if (config.CP_RAW !== '0') env.push(`CP_RAW=${shellQuote(config.CP_RAW)}`)
  const prefix = env.length ? `${env.join(' ')} ` : ''
  // 不拼 su -c "..."：单双引号互相嵌套会互相吃掉转义，
  // 单独一行 su 进 root shell 再执行，是脚本自己文档里的写法，也彻底避开引号问题。
  return {
    fetch: `curl -kfsSL https://${config.CP_HOST}:${config.CP_PORT}/cp-daemon.sh -o ${remote}`,
    elevate: 'su',
    run: `${prefix}sh ${remote} install`,
  }
}
