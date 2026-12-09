<template>
  <div class="script-builder" :aria-busy="isGenerating">
    <h3>{{ t('deploy.rootScriptBuilder.heading') }}</h3>
    <p>{{ t('deploy.rootScriptBuilder.description') }}</p>

    <div class="panel-line">
      <span class="panel-label">{{ t('deploy.rootScriptBuilder.panelAddress') }}</span>
      <code class="panel-value">{{ panelAddress }}</code>
    </div>
    <p class="field-hint">{{ t('deploy.rootScriptBuilder.panelHint') }}</p>

    <div class="builder-fields">
      <label for="script-device-id">{{ t('deploy.form.deviceId') }}</label>
      <input id="script-device-id" v-model="deviceId" type="text" :disabled="isGenerating"
             :placeholder="t('deploy.rootScriptBuilder.deviceIdPlaceholder')" autocomplete="off" spellcheck="false">
      <p class="field-hint">{{ t('deploy.rootScriptBuilder.deviceIdHint') }}</p>

      <label for="script-ice">{{ t('deploy.form.iceServers') }}</label>
      <textarea id="script-ice" v-model="iceServers" rows="2" :disabled="isGenerating"
                :placeholder="t('deploy.form.iceServersPlaceholder')" autocomplete="off" spellcheck="false"></textarea>
      <p class="field-hint">{{ t('deploy.rootScriptBuilder.iceHint') }}</p>
    </div>

    <details class="advanced-settings">
      <summary>{{ t('deploy.rootScriptBuilder.advancedSettings') }}</summary>
      <div class="builder-fields">
        <label for="script-snapshot">{{ t('deploy.rootScriptBuilder.snapshot') }}</label>
        <input id="script-snapshot" v-model="snapshot" type="text" inputmode="numeric" :disabled="isGenerating"
               placeholder="5">
        <p class="field-hint">{{ t('deploy.rootScriptBuilder.snapshotHint') }}</p>

        <label for="script-dir">{{ t('deploy.rootScriptBuilder.installDir') }}</label>
        <input id="script-dir" v-model="installDir" type="text" :disabled="isGenerating"
               placeholder="/data/local/tmp" autocomplete="off" spellcheck="false">
        <p class="field-hint">{{ t('deploy.rootScriptBuilder.installDirHint') }}</p>

        <label for="script-hook">{{ t('deploy.rootScriptBuilder.hookName') }}</label>
        <input id="script-hook" v-model="hookName" type="text" :disabled="isGenerating"
               placeholder="01-cp.sh" autocomplete="off" spellcheck="false">
        <p class="field-hint">{{ t('deploy.rootScriptBuilder.hookNameHint') }}</p>

        <label class="inline-check-option">
          <input v-model="skipDownload" type="checkbox" :disabled="isGenerating">
          <span>{{ t('deploy.rootScriptBuilder.skipDownload') }}</span>
        </label>
        <label class="inline-check-option">
          <input v-model="rawDownload" type="checkbox" :disabled="isGenerating">
          <span>{{ t('deploy.rootScriptBuilder.rawDownload') }}</span>
        </label>
      </div>
    </details>

    <div class="action-row">
      <button type="button" class="generate-button" :disabled="isGenerating" @click="generate">
        {{ isGenerating ? t('deploy.rootScriptBuilder.generating') : t('deploy.rootScriptBuilder.generate') }}
      </button>
      <button type="button" class="copy-button" :disabled="isGenerating" @click="copyPull">
        {{ t('deploy.rootScriptBuilder.copyPull') }}
      </button>
    </div>

    <p v-if="errorCode" class="result error" role="alert">{{ t(`deploy.rootScriptBuilder.errors.${errorCode}`) }}</p>
    <p v-if="generatedFilename" class="result success" role="status">
      {{ t('deploy.rootScriptBuilder.success', { filename: generatedFilename }) }}
    </p>
    <p v-if="generatedSummary" class="result success">{{ generatedSummary }}</p>
    <p class="upgrade-hint">{{ t('deploy.rootScriptBuilder.runHint', { dir: installDir || '/data/local/tmp' }) }}</p>

    <details v-if="pullCommand" class="advanced-settings">
      <summary>{{ t('deploy.rootScriptBuilder.pullTitle') }}</summary>
      <div class="code-container">
        <pre class="code-block wrap">{{ pullCommand }}</pre>
        <button class="copy-code-btn" @click="copyText(pullCommand)">{{ t('deploy.manual.copyCmd') }}</button>
      </div>
      <p class="field-hint">{{ t('deploy.rootScriptBuilder.pullHint') }}</p>
    </details>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({ options: { type: Object, required: true } })
const emit = defineEmits(['update:options'])
const { t, te } = useI18n()

const field = key => computed({
  get: () => props.options[key],
  set: value => emit('update:options', { ...props.options, [key]: value }),
})

const deviceId = field('deviceId')
const iceServers = field('iceServers')
// 安装目录必须上抛给 DeployPage：第二步 adb push / 第三步验证命令都要跟着变
const installDir = field('installDir')
const snapshot = ref('5')
const hookName = ref('01-cp.sh')
const skipDownload = ref(false)
const rawDownload = ref(false)

const isGenerating = ref(false)
const errorCode = ref('')
const generatedFilename = ref('')
const generatedSummary = ref('')
const pullCommand = ref('')
let controller

onBeforeUnmount(() => controller?.abort())

// 面板地址直接取信令地址（同一台机器同一端口），避免用户再填一次还填错
const panelAddress = computed(() => {
  const raw = String(props.options.signalingUrl || '').trim()
  if (!raw) return window.location.host
  return raw.replace(/^[a-z][a-z\d+.-]*:\/\//i, '').replace(/\/+$/, '')
})

function currentOptions() {
  return {
    ...props.options,
    host: panelAddress.value,
    snapshot: snapshot.value,
    installDir: installDir.value,
    hookName: hookName.value,
    skipDownload: skipDownload.value,
    rawDownload: rawDownload.value,
  }
}

function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/x-shellscript;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

async function generate() {
  if (isGenerating.value) return
  const abort = new AbortController()
  controller = abort
  isGenerating.value = true
  errorCode.value = ''
  generatedFilename.value = ''
  generatedSummary.value = ''
  try {
    const { createRootScript, createRootScriptConfig, createPullCommand, RootScriptError } =
      await import('@/utils/rootScript')
    const options = currentOptions()
    createRootScriptConfig(options) // 先做一次纯参数校验，坏输入不必等模板下载
    let response
    try {
      response = await fetch('/cp-daemon.sh', { cache: 'no-store', signal: abort.signal })
    } catch {
      throw new RootScriptError('templateUnavailable')
    }
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      throw new RootScriptError('templateUnavailable')
    }
    const template = await response.text()
    if (abort.signal.aborted) return
    const result = createRootScript(template, options, { origin: window.location.host })
    download(result.text, result.filename)
    generatedFilename.value = result.filename
    const cfg = result.config
    const parts = [`${cfg.CP_HOST}:${cfg.CP_PORT}`]
    if (cfg.CP_ID) parts.push(`ID ${cfg.CP_ID}`)
    parts.push(cfg.CP_SKIP === '1' ? 'CP_SKIP=1' : '每次重新下载')
    generatedSummary.value = t('deploy.rootScriptBuilder.summary', { detail: parts.join(' · ') })
    const pull = createPullCommand(options)
    pullCommand.value = [pull.fetch, pull.elevate, pull.run].join('\n')
  } catch (error) {
    if (!abort.signal.aborted) {
      errorCode.value = typeof error.code === 'string' && te(`deploy.rootScriptBuilder.errors.${error.code}`)
        ? error.code : 'generationFailed'
    }
  } finally {
    isGenerating.value = false
  }
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    window.alert(t('deploy.manual.cmdCopied'))
  }).catch(() => {})
}

async function copyPull() {
  try {
    const { createPullCommand } = await import('@/utils/rootScript')
    const pull = createPullCommand(currentOptions())
    pullCommand.value = [pull.fetch, pull.elevate, pull.run].join('\n')
    copyText(pullCommand.value)
  } catch (error) {
    errorCode.value = typeof error.code === 'string' && te(`deploy.rootScriptBuilder.errors.${error.code}`)
      ? error.code : 'generationFailed'
  }
}
</script>

<style scoped>
.script-builder {
  padding: 20px;
  border: 1px solid rgba(34, 197, 94, .35);
  border-radius: 12px;
  background: rgba(34, 197, 94, .06);
  min-width: 0;
}
h3 { margin: 0 0 10px; font-size: 15px; color: var(--text-primary); }
p { margin: 8px 0; font-size: 13px; line-height: 1.65; color: var(--text-secondary); overflow-wrap: anywhere; }
.panel-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.panel-label { font-size: 13px; color: var(--text-secondary); }
.panel-value {
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-primary);
  color: #4ade80;
  font-family: 'SF Mono', 'Fira Code', 'Menlo', monospace;
  font-size: 12px;
}
.builder-fields { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
.builder-fields label { margin-top: 4px; font-size: 13px; color: var(--text-primary); }
.builder-fields input,
.builder-fields textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 10px 12px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  min-width: 0;
}
.builder-fields input:focus,
.builder-fields textarea:focus { outline: 2px solid rgba(34, 197, 94, .45); outline-offset: 1px; }
.builder-fields textarea { resize: vertical; }
.field-hint { margin: 0 0 4px; font-size: 12px; }
.inline-check-option { display: flex; gap: 8px; align-items: center; margin: 8px 0 4px; font-size: 13px; color: var(--text-primary); }
.inline-check-option input { accent-color: #22c55e; width: auto; }
.action-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
.generate-button {
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  background: #16a34a;
  color: white;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  max-width: 100%;
  white-space: normal;
}
.generate-button:hover:not(:disabled) { background: #22c55e; }
.copy-button {
  padding: 12px 20px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
}
.copy-button:hover:not(:disabled) { border-color: #22c55e; color: #4ade80; }
button:disabled { cursor: not-allowed; opacity: .6; }
.result { margin-top: 12px; }
.error { color: #f87171; }
.success { color: #4ade80; }
.advanced-settings { margin-top: 14px; border-top: 1px solid var(--border); padding-top: 12px; }
summary { cursor: pointer; color: var(--text-secondary); font-size: 12px; line-height: 1.6; }
.upgrade-hint { margin-top: 14px; font-size: 12px; }
.code-container { position: relative; margin-top: 10px; }
.code-block {
  margin: 0;
  padding: 10px 72px 10px 12px;
  background: rgba(0, 0, 0, .3);
  border: 1px solid var(--border);
  border-radius: 6px;
  font-family: 'SF Mono', 'Fira Code', 'Menlo', monospace;
  font-size: 12px;
  color: var(--text-primary);
  line-height: 1.5;
  box-sizing: border-box;
  width: 100%;
  overflow-x: auto;
}
.code-block.wrap { white-space: pre-wrap; word-break: break-all; }
.copy-code-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 10px;
  background: var(--bg-surface, var(--bg-secondary));
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
  z-index: 2;
}
.copy-code-btn:hover { background: var(--accent); color: white; border-color: var(--accent); }
@media (max-width: 600px) {
  .script-builder { padding: 14px; }
  .generate-button, .copy-button { width: 100%; }
}
</style>
