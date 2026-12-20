<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">扫码溯源与验真</h2>
        <p class="page-subtitle">输入溯源码查看完整跨境流转时间轴，上传单证核验真伪</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="gap-top">
      <el-tab-pane label="溯源查询" name="query">
        <TraceSearch />
      </el-tab-pane>
      <el-tab-pane label="单证验真" name="verify">
        <DocumentVerify />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import TraceSearch from '../components/TraceSearch.vue';
import DocumentVerify from '../components/DocumentVerify.vue';

const activeTab = ref('query');
</script>
