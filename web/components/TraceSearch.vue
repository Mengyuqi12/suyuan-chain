<template>
  <div>
    <el-card class="panel" shadow="never">
      <template #header>
        <span class="card-title">跨境流转溯源查询</span>
      </template>
      <div class="search-row">
        <el-input
          v-model="traceCode"
          placeholder="输入溯源码，如 FTP-2026-0001"
          clearable
          @keyup.enter="search"
        >
          <template #prepend>溯源码</template>
        </el-input>
        <el-button type="primary" :loading="loading" @click="search">查询溯源</el-button>
      </div>
    </el-card>

    <template v-if="result">
      <el-card class="panel gap-top" shadow="never">
        <template #header>
          <div class="card-head">
            <span class="card-title">商品档案</span>
            <el-tag :type="result.chainStatus?.chainValid ? 'success' : 'danger'" size="small">
              链状态：{{ result.chainStatus?.chainValid ? '校验通过' : '异常' }}
            </el-tag>
          </div>
        </template>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="溯源码">
            <span class="mono">{{ result.product?.traceCode }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="商品名称">{{ result.product?.productName }}</el-descriptions-item>
          <el-descriptions-item label="原产地">{{ result.product?.origin }}</el-descriptions-item>
          <el-descriptions-item label="规格">{{ result.product?.spec }}</el-descriptions-item>
          <el-descriptions-item label="批次号">{{ result.product?.batchNo }}</el-descriptions-item>
          <el-descriptions-item label="上链记录数">{{ result.stats?.eventCount ?? 0 }} 条</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <el-card class="panel gap-top" shadow="never">
        <template #header>
          <div class="card-head">
            <span class="card-title">跨境流转时间轴（{{ result.timeline?.length || 0 }} 条上链记录）</span>
            <span class="stat-text">
              单证 {{ result.stats?.documentCount ?? 0 }} 条 · 验签通过 {{ result.stats?.signedCount ?? 0 }} 条
            </span>
          </div>
        </template>

        <el-timeline v-if="result.timeline?.length">
          <el-timeline-item
            v-for="(event, index) in result.timeline"
            :key="`${event.blockIndex}-${index}`"
            :timestamp="formatTime(event.timestamp)"
            placement="top"
            :type="event.signatureValid === true ? 'primary' : 'danger'"
          >
            <div class="event-card">
              <div class="event-head">
                <span class="stage">{{ event.stageName || event.stage }}</span>
                <el-tag size="small" effect="plain">{{ event.roleName || event.role }}</el-tag>
                <el-tag v-if="event.documentHash" size="small" type="info" effect="plain">含单证存证</el-tag>
              </div>
              <div class="event-body">
                <div>📍 {{ event.location }}</div>
                <div v-if="event.documentName" class="mono">
                  📎 {{ event.documentName }} · {{ shortHash(event.documentHash, 10, 8) }}
                </div>
                <div v-if="event.remark" class="remark">备注：{{ event.remark }}</div>
              </div>
              <div class="event-foot mono">
                区块 #{{ event.blockIndex }} · {{ shortHash(event.blockHash, 12, 8) }}
                · 签名：{{ event.signatureMessage || '-' }}
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="该溯源码暂无链上流转记录" />
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { fetchTraceTimeline } from '../services/traces.js';
import { formatTime, shortHash } from '../utils/format.js';

const traceCode = ref('');
const loading = ref(false);
const result = ref(null);

async function search() {
  if (!traceCode.value.trim()) {
    ElMessage.warning('请输入溯源码');
    return;
  }

  loading.value = true;
  try {
    result.value = await fetchTraceTimeline(traceCode.value);
    if (!result.value.timeline?.length) {
      ElMessage.info('该溯源码暂无链上流转记录');
    }
  } catch (err) {
    result.value = null;
    ElMessage.error(err.message || '溯源查询失败');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.search-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-row .el-input {
  max-width: 460px;
}

.event-card {
  padding: 6px 0;
}

.event-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.stage {
  font-size: 15px;
  font-weight: 600;
}

.event-body {
  margin: 6px 0;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.7;
}

.remark {
  font-size: 12px;
}

.event-foot {
  font-size: 12px;
  color: var(--text-secondary);
}

.stat-text {
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
