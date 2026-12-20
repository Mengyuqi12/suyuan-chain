<template>
  <aside class="nav">
    <div class="brand">
      <img src="/logo.svg" alt="系统标识" class="brand-logo" />
      <div class="brand-text">
        <div class="brand-title">跨境溯源联盟链</div>
        <div class="brand-subtitle">多方存证与流转协同台</div>
      </div>
    </div>

    <el-menu :default-active="activePath" class="menu" router>
      <el-menu-item index="/monitor">
        <el-icon><Monitor /></el-icon>
        <span>联盟链节点监控</span>
      </el-menu-item>
      <el-menu-item index="/record">
        <el-icon><EditPen /></el-icon>
        <span>跨境流转与存证</span>
      </el-menu-item>
      <el-menu-item index="/trace">
        <el-icon><Search /></el-icon>
        <span>扫码溯源与验真</span>
      </el-menu-item>
    </el-menu>

    <div class="refresh-box">
      <el-button
        size="small"
        class="refresh-btn"
        :icon="Refresh"
        :loading="refreshLoading"
        @click="handleRefresh"
      >
        刷新全网状态
      </el-button>
    </div>

    <button
      type="button"
      class="backend-status clickable"
      title="点击重新检测业务后端"
      @click="detectBackend"
    >
      <span :class="['status-dot', backendOnline ? 'online pulse-green' : 'offline pulse-red']"></span>
      <span>业务后端 (4000)：{{ backendOnline ? '已连接' : '未连接' }}</span>
    </button>
  </aside>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import { checkHealth } from '../services/http.js';
import { fetchNodeStatus } from '../services/nodes.js';
import { refreshSignal, refreshing, triggerRefresh } from '../store/refresh.js';

const route = useRoute();
const backendOnline = ref(false);
const localRefreshing = ref(false);

const activePath = computed(() => route.path);
const refreshLoading = computed(() => refreshing.value || localRefreshing.value);

// 检测业务后端 4000 端口
async function detectBackend() {
  try {
    const result = await checkHealth();
    backendOnline.value = result?.status === 'ok';
  } catch (err) {
    backendOnline.value = false;
  }
}

// 监控页直接联动刷新，其他页面做一次节点巡检提示
async function handleRefresh() {
  localRefreshing.value = true;
  try {
    await detectBackend();

    if (route.path === '/monitor') {
      triggerRefresh();
      return;
    }

    const result = await fetchNodeStatus();
    const onlineCount = (result.nodes || []).filter((node) => node.online).length;
    if (result.allConsistent && onlineCount === 3) {
      ElMessage.success('全网 3/3 节点在线 · 账本一致');
    } else {
      ElMessage.warning(`当前 ${onlineCount}/3 节点在线，存在离线或账本异常`);
    }
  } catch (err) {
    ElMessage.error(err.message || '刷新失败，请确认业务后端已启动');
  } finally {
    localRefreshing.value = false;
  }
}

onMounted(detectBackend);
</script>

<style scoped>
.nav {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: transparent;
  color: #ffffff;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 16px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.brand-logo {
  width: 34px;
  height: 40px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-text {
  min-width: 0;
}

.brand-title {
  font-size: 15px;
  line-height: 1.3;
  font-weight: 600;
  white-space: nowrap;
}

.brand-subtitle {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.3;
  color: #9cb2c9;
  white-space: nowrap;
}

.menu {
  flex: 1;
  padding: 10px;
  border-right: none;
  background-color: transparent;
}

.menu :deep(.el-menu-item) {
  height: 40px;
  line-height: 40px;
  margin-bottom: 4px;
  padding: 0 12px !important;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 500;
  color: #bfcbd9;
  background-color: transparent;
  transition: background-color 0.18s ease, color 0.18s ease, transform 0.15s var(--spring);
}

.menu :deep(.el-menu-item:hover) {
  background-color: rgba(255, 255, 255, 0.07);
  color: #ffffff;
}

.menu :deep(.el-menu-item:active) {
  transform: scale(0.98);
}

.menu :deep(.el-menu-item.is-active) {
  background-color: rgba(0, 122, 255, 0.24);
  color: #7cc0ff;
  font-weight: 600;
}

.menu :deep(.el-menu-item .el-icon) {
  font-size: 16px;
}

.refresh-box {
  padding: 10px 14px 12px;
}

.refresh-btn.el-button {
  width: 100%;
  height: 34px;
  border-radius: 8px;
  background-color: rgba(0, 122, 255, 0.16);
  border: 1px solid rgba(64, 158, 255, 0.45);
  color: #d8ecff;
  font-weight: 500;
}

.refresh-btn.el-button:hover,
.refresh-btn.el-button:focus-visible,
.refresh-btn.el-button:active {
  background-color: rgba(0, 122, 255, 0.3);
  border-color: #409cff;
  color: #ffffff;
}

.backend-status {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 13px 16px;
  border: none;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  color: #cbd5e1;
  text-align: left;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.backend-status:hover,
.backend-status:focus-visible {
  background-color: rgba(255, 255, 255, 0.06);
  color: #ffffff;
  outline: none;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.status-dot.online {
  background-color: #28cd41;
}

.status-dot.offline {
  background-color: #ff3b30;
}
</style>
