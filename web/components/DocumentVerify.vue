<template>
  <el-card class="panel" shadow="never">
    <template #header>
      <span class="card-title">电子单证防伪验真</span>
    </template>

    <el-form label-width="92px" @submit.prevent>
      <el-form-item label="溯源码">
        <el-input v-model="traceCode" placeholder="可选，限定在某个溯源码范围内比对" />
      </el-form-item>
      <el-form-item label="待验文件">
        <el-upload
          :auto-upload="false"
          :limit="1"
          :on-change="handleFileChange"
          :on-remove="handleFileRemove"
          style="width: 100%"
        >
          <el-button :icon="Upload">选择待验真文件</el-button>
          <span v-if="selectedFile" class="file-name">{{ selectedFile.name }}</span>
        </el-upload>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :disabled="!selectedFile" :loading="verifying" @click="verify">
          验真比对
        </el-button>
      </el-form-item>
    </el-form>

    <el-alert
      v-if="result"
      :type="result.verified ? 'success' : 'error'"
      :title="result.message"
      show-icon
      :closable="false"
    />

    <el-descriptions v-if="result" class="gap-top" :column="1" border>
      <el-descriptions-item label="文件名称">{{ result.fileName }}</el-descriptions-item>
      <el-descriptions-item label="文件 SHA-256">
        <span class="mono">{{ result.fileHash }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="链上命中记录">{{ result.matches?.length ?? 0 }} 条</el-descriptions-item>
      <el-descriptions-item v-if="result.matches?.length" label="命中区块">
        <div v-for="(item, index) in result.matches" :key="index" class="mono">
          区块 #{{ item.blockIndex }} · {{ shortHash(item.blockHash, 12, 8) }} ·
          {{ item.stageName || item.stage }}
        </div>
      </el-descriptions-item>
    </el-descriptions>
  </el-card>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Upload } from '@element-plus/icons-vue';
import { verifyDocument } from '../services/documents.js';
import { shortHash } from '../utils/format.js';

const traceCode = ref('');
const selectedFile = ref(null);
const verifying = ref(false);
const result = ref(null);

function handleFileChange(file) {
  selectedFile.value = file.raw || null;
}

function handleFileRemove() {
  selectedFile.value = null;
}

async function verify() {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择待验真的文件');
    return;
  }

  verifying.value = true;
  try {
    result.value = await verifyDocument(selectedFile.value, traceCode.value);
    if (result.value.verified) {
      ElMessage.success('验真通过：文件指纹与链上存证一致');
    } else {
      ElMessage.error(result.value.message || '验真未通过');
    }
  } catch (err) {
    ElMessage.error(err.message || '验真请求失败');
  } finally {
    verifying.value = false;
  }
}
</script>

<style scoped>
.file-name {
  margin-left: 10px;
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
