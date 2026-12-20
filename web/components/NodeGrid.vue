<template>
  <el-row :gutter="16">
    <el-col v-for="node in nodes" :key="node.id" :xs="24" :md="8" class="card-col">
      <el-card
        shadow="hover"
        :class="[
          'panel',
          'node-card',
          { 'card-invalid': node.online && !node.valid, 'card-offline': !node.online },
        ]"
      >
        <template #header>
          <div class="card-head-top">
            <div>
              <div class="node-name">{{ node.name }}</div>
              <div class="node-port tnum">
                API {{ node.apiPort || '-' }} · P2P {{ node.p2pPort || '-' }}
              </div>
            </div>
            <span :class="['badge', badgeClass(node)]">
              <span :class="['badge-dot', dotClass(node)]"></span>
              <span>{{ badgeText(node) }}</span>
            </span>
          </div>
        </template>

        <div class="metric-grid">
          <div class="metric">
            <span class="metric-label">当前块高</span>
            <span class="metric-value highlight tnum">{{ node.online ? node.blockCount : '-' }}</span>
          </div>
          <div class="metric">
            <span class="metric-label">P2P 邻居</span>
            <span class="metric-value tnum">{{ node.online ? node.peerCount : '-' }}</span>
          </div>
        </div>

        <div class="hash-row">
          <span class="label">最新哈希</span>
          <span class="value mono" :title="node.latestHash || ''">
            {{ node.online ? shortHash(node.latestHash, 10, 8) : '-' }}
          </span>
        </div>

        <div v-if="!node.online || !node.valid" class="warning-box" role="alert">
          {{ node.reason || node.error || '节点状态异常' }}
        </div>

        <div class="card-foot">
          <span :class="['check-text', { ok: node.online && node.valid, bad: node.online && !node.valid }]">
            {{
              node.online
                ? node.valid
                  ? '账本完整性已校验'
                  : `区块 #${node.invalidIndex} 校验异常`
                : '无法校验'
            }}
          </span>
          <el-button
            :type="node.online && !node.valid ? 'warning' : 'primary'"
            :plain="node.valid"
            size="small"
            :disabled="!node.online"
            :loading="syncingRole === node.id"
            @click="$emit('sync', node.id)"
          >
            {{ node.online && !node.valid ? '一键同步恢复' : '手动同步' }}
          </el-button>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
import { shortHash } from '../utils/format.js';

defineProps({
  nodes: { type: Array, default: () => [] },
  syncingRole: { type: String, default: '' },
});

defineEmits(['sync']);

function badgeText(node) {
  if (!node.online) {
    return '离线';
  }
  return node.valid ? '在线' : `区块 #${node.invalidIndex} 异常`;
}

function badgeClass(node) {
  if (!node.online) {
    return 'badge-offline';
  }
  return node.valid ? 'badge-online' : 'badge-invalid';
}

function dotClass(node) {
  if (!node.online) {
    return '';
  }
  return node.valid ? 'pulse-green dot-online' : 'pulse-red dot-invalid';
}
</script>

<style scoped>
.card-col {
  margin-bottom: 16px;
}

.node-card {
  height: 100%;
}

.card-invalid {
  border-color: rgba(255, 59, 48, 0.45);
  background-color: rgba(255, 245, 245, 0.92);
}

.card-offline {
  opacity: 0.78;
}

.card-head-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.node-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.node-port {
  margin-top: 3px;
  font-size: 12px;
  color: var(--text-secondary);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
}

.badge-online {
  background-color: rgba(40, 205, 65, 0.14);
  color: #1f8f34;
}

.dot-online {
  background-color: #28cd41;
}

.badge-invalid {
  background-color: rgba(255, 59, 48, 0.14);
  color: #d92d20;
}

.dot-invalid {
  background-color: #ff3b30;
}

.badge-offline {
  background-color: rgba(142, 142, 147, 0.16);
  color: #636366;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 12px;
}

.metric {
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
  border-radius: 10px;
  background-color: rgba(242, 244, 248, 0.78);
  border: 1px solid rgba(60, 60, 67, 0.05);
}

.metric-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.metric-value {
  margin-top: 3px;
  font-size: 21px;
  font-weight: 700;
}

.metric-value.highlight {
  color: #007aff;
}

.hash-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.label {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.value {
  text-align: right;
  font-size: 12px;
}

.warning-box {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background-color: rgba(255, 59, 48, 0.08);
  color: #d92d20;
  font-size: 12px;
  line-height: 1.5;
}

.card-foot {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(60, 60, 67, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.check-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.check-text.ok {
  color: #1f8f34;
}

.check-text.bad {
  color: #d92d20;
  font-weight: 600;
}
</style>
