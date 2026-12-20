<template>
  <el-card class="panel panel-fill gap-top" shadow="never">
    <template #header>
      <div class="card-head">
        <span class="card-title">区块链账本浏览器</span>
        <el-tag v-if="sourceName" size="small" effect="plain" type="info">
          数据来源：{{ sourceName }}
        </el-tag>
      </div>
    </template>

    <div v-if="loading" class="empty-tip">正在加载区块链账本…</div>

    <el-table v-else-if="blocks.length" :data="blocks" class="table-fill" row-key="index">
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="detail">
            <pre class="mono">{{ JSON.stringify(row, null, 2) }}</pre>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="index" label="高度" width="72" align="center" />
      <el-table-column label="区块哈希" min-width="200">
        <template #default="{ row }">
          <span class="mono" :title="row.hash">{{ shortHash(row.hash, 14, 8) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="上链时间" width="180">
        <template #default="{ row }">{{ formatTime(row.timestamp) }}</template>
      </el-table-column>
      <el-table-column label="数据摘要" min-width="220">
        <template #default="{ row }">{{ blockSummary(row.data) }}</template>
      </el-table-column>
      <el-table-column prop="nonce" label="Nonce" width="90" align="right" />
    </el-table>

    <div v-else class="empty-tip">暂无区块数据，请确认三个链节点已启动</div>
  </el-card>
</template>

<script setup>
import { formatTime, shortHash } from '../utils/format.js';

defineProps({
  blocks: { type: Array, default: () => [] },
  sourceName: { type: String, default: '' },
  chainValid: { type: Boolean, default: true },
  loading: { type: Boolean, default: false },
});

// 区块数据可能是字符串，也可能是结构化流转事件
function blockSummary(data) {
  if (!data) {
    return '-';
  }
  if (typeof data === 'string') {
    return data;
  }
  if (typeof data === 'object') {
    const parts = [];
    if (data.traceCode) parts.push(data.traceCode);
    if (data.stageName) parts.push(data.stageName);
    if (data.role) parts.push(data.role);
    return parts.length ? parts.join(' · ') : JSON.stringify(data);
  }
  return String(data);
}
</script>

<style scoped>
.empty-tip {
  padding: 40px 0;
  text-align: center;
  color: var(--text-secondary);
  font-size: 13px;
}

.detail {
  padding: 12px 16px;
  background: rgba(242, 244, 248, 0.7);
  border-radius: 10px;
}

.detail pre {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: #1d1d1f;
  white-space: pre-wrap;
}
</style>
