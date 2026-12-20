<template>
  <div class="page">
    <div class="page-header">
      <h2 class="page-title">联盟链与港口节点监控</h2>
    </div>

    <el-alert
      v-if="errorText"
      :title="errorText"
      type="error"
      show-icon
      :closable="false"
      class="gap-top gap-bottom"
    />
    <el-alert
      v-else
      :title="bannerText"
      :type="allConsistent ? 'success' : 'warning'"
      show-icon
      :closable="false"
      class="gap-top gap-bottom"
    />

    <NodeGrid :nodes="nodes" :syncing-role="syncingRole" @sync="handleSync" />

    <BlockExplorer
      :blocks="blocks"
      :source-name="sourceName"
      :chain-valid="chainValid"
      :loading="loading"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import NodeGrid from '../components/NodeGrid.vue';
import BlockExplorer from '../components/BlockExplorer.vue';
import { fetchChainBlocks, fetchNodeStatus, syncNode } from '../services/nodes.js';
import { refreshSignal, refreshing } from '../store/refresh.js';

const loading = ref(false);
const syncingRole = ref('');
const errorText = ref('');

const allConsistent = ref(false);
const nodes = ref([]);
const blocks = ref([]);
const sourceName = ref('');
const chainValid = ref(true);

const bannerText = computed(() => {
  if (nodes.value.length === 0) {
    return '正在巡检节点状态…';
  }
  const onlineCount = nodes.value.filter((node) => node.online).length;
  if (allConsistent.value && onlineCount === 3) {
    return '全网 3 个节点在线 · 最新区块哈希一致 · 整链校验通过';
  }
  if (allConsistent.value) {
    return `${onlineCount}/3 节点在线 · 在线节点账本一致（存在离线节点）`;
  }
  return '检测到节点离线或账本异常，请查看异常卡片并触发同步恢复';
});

// 并发拉取节点巡检结果与账本数据，任一失败不影响另一部分
async function loadAll() {
  loading.value = true;
  refreshing.value = true;
  errorText.value = '';

  try {
    const [statusResult, blocksResult] = await Promise.allSettled([
      fetchNodeStatus(),
      fetchChainBlocks(),
    ]);

    if (statusResult.status === 'fulfilled') {
      allConsistent.value = Boolean(statusResult.value.allConsistent);
      nodes.value = statusResult.value.nodes || [];
    } else {
      errorText.value = `巡检节点失败：${statusResult.reason?.message || '请确认业务后端 4000 端口已启动'}`;
    }

    if (blocksResult.status === 'fulfilled') {
      blocks.value = blocksResult.value.blocks || [];
      sourceName.value = blocksResult.value.sourceName || blocksResult.value.source || '';
      chainValid.value = Boolean(blocksResult.value.chainValid);
    } else if (!errorText.value) {
      errorText.value = `读取账本失败：${blocksResult.reason?.message || '所有节点均离线'}`;
    }
  } finally {
    loading.value = false;
    refreshing.value = false;
  }
}

// 触发指定节点同步，等待 P2P 完成后刷新
async function handleSync(roleId) {
  syncingRole.value = roleId;
  try {
    const result = await syncNode(roleId);
    ElMessage.success(result.message || '已触发同步请求');
    await new Promise((resolve) => setTimeout(resolve, 450));
    await loadAll();
  } catch (err) {
    ElMessage.error(err.message || '触发同步失败');
  } finally {
    syncingRole.value = '';
  }
}

watch(refreshSignal, loadAll);

onMounted(loadAll);
</script>
