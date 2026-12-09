<template>
  <div class="studio-page">
    <header class="studio-header">
      <button class="sh-back" @click="goBack" :title="$t('deviceStudio.backToList')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        <span>{{ $t('deviceStudio.backToList') }}</span>
      </button>

      <div class="sh-device">
        <span class="sh-status-dot" :class="{ online: isOnline }"></span>
        <span class="sh-name">{{ deviceTitle }}</span>
        <span class="sh-id">{{ deviceId }}</span>
      </div>

      <div class="sh-meta" v-if="resolutionText">{{ resolutionText }}</div>

      <div class="sh-spacer"></div>

      <div class="sh-tools">
        <button class="sh-btn" @click="clientRef?.toggleWebFullscreen()" :class="{ active: clientRef?.isWebFullscreen }" :title="$t('deviceClient.enterWebFullscreen')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 3 21 3 21 9"></polyline>
            <polyline points="9 21 3 21 3 15"></polyline>
            <line x1="21" y1="3" x2="14" y2="10"></line>
            <line x1="3" y1="21" x2="10" y2="14"></line>
          </svg>
        </button>
        <button class="sh-btn" @click="clientRef?.togglePictureInPicture()" v-if="clientRef?.pictureInPictureSupported && !clientRef?.isCanvasRendering" :class="{ active: clientRef?.isPiP }" :title="$t('deviceClient.enterPip')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
            <rect x="11" y="9" width="9" height="7" rx="1" ry="1" fill="currentColor" stroke="none"></rect>
          </svg>
        </button>
        <div class="sh-more" @click.stop>
          <button class="sh-btn" :class="{ active: showMore }" @click="showMore = !showMore" :title="$t('deviceCard.moreActions')">
            <svg viewBox="0 0 16 16" fill="currentColor">
              <circle cx="8" cy="3" r="1.5"></circle>
              <circle cx="8" cy="8" r="1.5"></circle>
              <circle cx="8" cy="13" r="1.5"></circle>
            </svg>
          </button>
          <div v-if="showMore" class="sh-more-menu">
            <button v-if="isOnline" class="sh-more-item" @click="joinMulti">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="3" width="8" height="18" rx="2"></rect><rect x="14" y="3" width="8" height="18" rx="2"></rect></svg>
              <span>{{ $t('deviceCard.joinMulti') }}</span>
            </button>
            <button v-if="isOnline && isAdmin" class="sh-more-item" @click="run('websocket')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
              <span>{{ isWebSocketMode ? $t('deviceClient.switchToWebRTC') : $t('deviceCard.wsMode') }}</span>
            </button>
            <button v-if="isOnline && isAdmin && !isWebSocketMode" class="sh-more-item" @click="run('camera')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
              <span>{{ modeKey === 'camera' ? $t('deviceClient.switchToDisplay') : $t('deviceCard.cameraMode') }}</span>
            </button>
            <button v-if="isOnline && device?.info?.secondary_display" class="sh-more-item" @click="run('secondary-display')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="3" width="20" height="14" rx="2"></rect><rect x="12" y="9" width="8" height="6" rx="1"></rect><line x1="8" y1="21" x2="16" y2="21"></line></svg>
              <span>{{ modeKey === 'secondary-display' ? $t('deviceClient.switchToDisplay') : $t('deviceCard.secondaryDisplay') }}</span>
            </button>
            <button v-if="isAdmin" class="sh-more-item" @click="openShare">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
              <span>{{ $t('deviceCard.shareDevice') }}</span>
            </button>
            <button class="sh-more-item" @click="renameAlias">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              <span>{{ $t('deviceCard.setAlias') }}</span>
            </button>
            <button v-if="isAdmin" class="sh-more-item" @click="openTags">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 12v7a1 1 0 0 1-1 1h-7L4 12V5a1 1 0 0 1 1-1h7l8 8z"></path><circle cx="8.5" cy="8.5" r="1.5"></circle></svg>
              <span>{{ $t('deviceCard.editTags') }}</span>
            </button>
            <button v-if="isAdmin" class="sh-more-item danger" :disabled="!isOnline" @click="quitAgent">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v9"></path><path d="M18.4 6.6a9 9 0 1 1-12.8 0"></path></svg>
              <span>{{ $t('deviceCard.restartAgent') }}</span>
            </button>
            <button v-if="isAdmin && !isOnline" class="sh-more-item danger" @click="removeRecord">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              <span>{{ $t('deviceCard.remove') }}</span>
            </button>
          </div>
        </div>
        <button class="sh-btn" @click="clientRef?.openSettings()" :title="$t('deviceClient.settings')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6 1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.6.68 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </button>
        <button class="sh-btn danger" @click="disconnect" :title="$t('deviceClient.disconnect')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </header>

    <main class="studio-body">
      <div v-if="ready" class="studio-slot">
        <DeviceClient
          ref="clientRef"
          :key="`studio_${deviceId}_${modeKey}`"
          :device-id="deviceId"
          layout="studio"
          :is-focused="true"
          :input-enabled="true"
          :audio-muted="false"
        />
      </div>
      <div v-else class="studio-loading">
        <span class="sl-spinner"></span>
        <p>{{ $t('deviceStudio.preparing') }}</p>
      </div>
    </main>

    <ShareModal :visible="showShare" :deviceId="deviceId" @close="showShare = false" />

    <TagManagerModal
      v-if="showTags"
      :devices="[device].filter(Boolean)"
      :initial-device-id="deviceId"
      mode="assign"
      @close="showTags = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import DeviceClient from '@/views/DeviceClient.vue'
import ShareModal from '@/components/ShareModal.vue'
import TagManagerModal from '@/components/TagManagerModal.vue'
import { useDeviceStore } from '@/stores/devices'
import { useAuthStore } from '@/stores/auth'
import { formatLeaseRemaining } from '@/utils/format'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const deviceStore = useDeviceStore()
const authStore = useAuthStore()

const clientRef = ref(null)
const ready = ref(false)
const showMore = ref(false)
const showShare = ref(false)
const showTags = ref(false)

const isAdmin = computed(() => Boolean(authStore.isAdmin))

const deviceId = computed(() => String(route.params.id || ''))

const device = computed(() =>
  deviceStore.devices.find(d => d.id === deviceId.value) ||
  deviceStore.offlineDevices.find(d => d.id === deviceId.value) ||
  null
)

const isOnline = computed(() => device.value?.status === 'online')
const deviceTitle = computed(() =>
  device.value?.displayName || device.value?.info?.model || deviceId.value
)

// 连接模式（display / websocket / camera…）变化时通过 key 重挂载，与多机模式同一套机制
const modeKey = computed(() => deviceStore.getDeviceMode(deviceId.value))
const isWebSocketMode = computed(() => modeKey.value === 'websocket')

const resolutionText = computed(() => {
  const info = device.value?.info
  if (!info) return ''
  const w = info.width || info.displays?.[0]?.x_res
  const h = info.height || info.displays?.[0]?.y_res
  if (w && h) return `${w} × ${h}`
  return ''
})

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

async function disconnect() {
  await deviceStore.requestCloseDevice(deviceId.value)
  router.push('/')
}

// 顶栏三点菜单：把卡片上原来的功能菜单搬进来，切换连接模式走 modeKey 重挂载
function run(mode) {
  showMore.value = false
  if (!isOnline.value || !mode) return
  const next = modeKey.value === mode ? 'display' : mode
  deviceStore.setDeviceMode(deviceId.value, next)
}

function openShare() {
  showMore.value = false
  showShare.value = true
}

function openTags() {
  showMore.value = false
  showTags.value = true
}

// 加入多机直连：卡片上是 setDeviceMode('display') + openDevice；独立页还要切到多机视图回到列表
function joinMulti() {
  showMore.value = false
  if (!isOnline.value) return
  deviceStore.setDeviceMode(deviceId.value, 'display')
  deviceStore.setDirectControlMode('multi')
  deviceStore.openDevice(deviceId.value)
  router.push('/')
}

function quitAgent() {
  showMore.value = false
  if (!isOnline.value) return
  if (!confirm(t('deviceCard.confirmQuitAgent', { id: deviceId.value }))) return
  deviceStore.quitAgent(deviceId.value)
}

// 离线设备档案移除，与卡片菜单同逻辑：409 带活跃租约时二次确认后 force
async function removeRecord() {
  showMore.value = false
  const label = device.value?.displayName
    ? `${device.value.displayName} (${deviceId.value})`
    : deviceId.value
  if (!confirm(t('deviceCard.confirmDeleteRecord', { id: label }))) return
  try {
    await deviceStore.deleteOfflineDevice(deviceId.value)
    router.push('/')
  } catch (err) {
    if (err.status === 409 && err.existingLease) {
      const lease = err.existingLease
      const forceOk = confirm(t('deviceCard.confirmForceDeleteWithLease', {
        id: label,
        user: lease.username,
        remain: formatLeaseRemaining(lease.remaining_seconds)
      }))
      if (!forceOk) return
      try {
        await deviceStore.deleteOfflineDevice(deviceId.value, { force: true })
        router.push('/')
      } catch (forceErr) {
        alert(t('deviceCard.deleteRecordFailed') + (forceErr.message || forceErr))
      }
      return
    }
    alert(t('deviceCard.deleteRecordFailed') + (err.message || err))
  }
}

async function renameAlias() {
  showMore.value = false
  const current = device.value?.displayName || ''
  const next = prompt(t('deviceCard.promptAlias'), current)
  if (next === null) return
  try {
    await deviceStore.updateDeviceAlias(deviceId.value, next)
  } catch (err) {
    alert(err.message || t('deviceCard.aliasUpdateFailed'))
  }
}

function onDocClick(event) {
  const el = event.target
  if (el && el.closest && el.closest('.sh-more')) return
  if (showMore.value) showMore.value = false
}

async function bootstrap() {
  if (!deviceStore.devices.length && !deviceStore.offlineDevices.length) {
    try {
      await deviceStore.fetchDevices()
    } catch (e) {
      // 拉取失败时下面按「设备不存在」处理
    }
  }
  const target = device.value
  if (!target) {
    router.replace('/')
    return
  }
  if (target.status !== 'online') {
    router.replace('/')
    return
  }
  deviceStore.setDeviceMode(deviceId.value, 'display')
  deviceStore.openDevice(deviceId.value)
  ready.value = true
}

onMounted(() => {
  bootstrap()
  document.addEventListener('click', onDocClick)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
})

// 同页面内直接切到另一台设备（顶栏下拉/前进后退），不需要重进列表
watch(deviceId, (id) => {
  if (!id) return
  ready.value = false
  showMore.value = false
  bootstrap()
})
</script>

<style scoped>
.studio-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #000;
  overflow: hidden;
}

.studio-header {
  height: 52px;
  flex: 0 0 52px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 14px;
  background: var(--bg-secondary, #161b22);
  border-bottom: 1px solid var(--border, #30363d);
  z-index: 20;
}

.sh-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px 0 8px;
  border-radius: 7px;
  border: 1px solid var(--border, #30363d);
  background: transparent;
  color: #c9d1d9;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.15s;
}
.sh-back:hover { background: #21262d; border-color: #58a6ff; color: #fff; }
.sh-back svg { width: 16px; height: 16px; }

.sh-device { display: flex; align-items: center; gap: 8px; min-width: 0; }
.sh-status-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #8b949e; flex: 0 0 auto;
}
.sh-status-dot.online { background: #2ea44f; box-shadow: 0 0 7px rgba(46, 164, 79, 0.7); }
.sh-name {
  font-size: 14px;
  font-weight: 600;
  color: #f0f6fc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 320px;
}
.sh-id { font-size: 11.5px; color: #6e7681; font-family: ui-monospace, monospace; }
.sh-meta { font-size: 11.5px; color: #8b949e; }
.sh-spacer { flex: 1; }

.sh-tools { display: flex; align-items: center; gap: 6px; }
.sh-btn {
  width: 32px; height: 32px;
  display: grid; place-items: center;
  border-radius: 7px;
  border: 1px solid var(--border, #30363d);
  background: transparent;
  color: #8b949e;
  cursor: pointer;
  transition: all 0.15s;
}
.sh-btn svg { width: 16px; height: 16px; }
.sh-btn:hover { background: #21262d; color: #fff; border-color: #58a6ff; }
.sh-btn.active { background: rgba(88, 166, 255, 0.18); border-color: #58a6ff; color: #fff; }
.sh-btn.danger:hover { background: rgba(248, 81, 73, 0.2); border-color: #f85149; color: #f85149; }

.sh-more { position: relative; }
.sh-more-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 168px;
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border-radius: 9px;
  border: 1px solid var(--border, #30363d);
  background: #161b22;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
  z-index: 60;
}
.sh-more-item {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 32px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #c9d1d9;
  font-size: 12.5px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.sh-more-item svg { width: 15px; height: 15px; flex: 0 0 auto; }
.sh-more-item:hover { background: #21262d; color: #fff; }
.sh-more-item.danger { color: #f85149; }
.sh-more-item.danger:hover { background: rgba(248, 81, 73, 0.16); }
.sh-more-item:disabled { opacity: 0.45; cursor: not-allowed; }

.studio-body { flex: 1; min-height: 0; position: relative; background: #000; }
.studio-slot { height: 100%; }

.studio-loading {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: #8b949e;
  font-size: 13px;
}
.sl-spinner {
  width: 26px; height: 26px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-top-color: #58a6ff;
  border-radius: 50%;
  animation: sspin 0.8s linear infinite;
}
@keyframes sspin { to { transform: rotate(360deg); } }

@media (max-width: 1024px) {
  .studio-header { height: 48px; flex: 0 0 48px; gap: 8px; padding: 0 10px; }
  .sh-back span { display: none; }
  .sh-back { padding: 0 8px; }
  .sh-id, .sh-meta { display: none; }
  .sh-name { font-size: 13px; max-width: 45vw; }
}
</style>
