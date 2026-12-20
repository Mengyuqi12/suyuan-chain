<template>
  <div>
    <el-row :gutter="16">
      <el-col :xs="24" :md="10">
        <el-card class="panel" shadow="never">
          <template #header>
            <span class="card-title">电子单证存证</span>
          </template>
          <el-upload
            drag
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
          >
            <div class="upload-tip">
              <div class="upload-icon">📄</div>
              <div>拖拽文件到此处，或点击选择</div>
              <div class="upload-sub">上传后自动计算 SHA-256 存证指纹</div>
            </div>
          </el-upload>
          <el-button
            type="primary"
            class="gap-top"
            style="width: 100%"
            :disabled="!selectedFile"
            :loading="uploading"
            @click="submit"
          >
            存证上传
          </el-button>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="14">
        <el-card class="panel" shadow="never">
          <template #header>
            <div class="card-head">
              <span class="card-title">已存证单证列表</span>
              <el-button size="small" @click="loadDocuments">刷新</el-button>
            </div>
          </template>
          <el-table :data="documents" class="table-fill" height="360">
            <el-table-column prop="fileName" label="单证名称" min-width="160" />
            <el-table-column label="SHA-256 指纹" min-width="180">
              <template #default="{ row }">
                <span class="mono" :title="row.fileHash">{{ shortHash(row.fileHash, 12, 8) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="大小" width="90">
              <template #default="{ row }">{{ formatSize(row.size) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="center">
              <template #default="{ row }">
                <el-link type="primary" :href="downloadUrl(row.documentId)" target="_blank">下载</el-link>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { downloadUrl, fetchDocuments, uploadDocument } from '../services/documents.js';
import { formatSize, shortHash } from '../utils/format.js';

const uploading = ref(false);
const selectedFile = ref(null);
const documents = ref([]);

function handleFileChange(file) {
  selectedFile.value = file.raw || null;
}

function handleFileRemove() {
  selectedFile.value = null;
}

async function loadDocuments() {
  try {
    const result = await fetchDocuments();
    documents.value = result.data || [];
  } catch (err) {
    documents.value = [];
  }
}

async function submit() {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择要存证的单证文件');
    return;
  }

  uploading.value = true;
  try {
    const result = await uploadDocument(selectedFile.value);
    ElMessage.success(`存证成功，SHA-256：${shortHash(result.data?.fileHash, 12, 8)}`);
    selectedFile.value = null;
    await loadDocuments();
  } catch (err) {
    ElMessage.error(err.message || '存证失败');
  } finally {
    uploading.value = false;
  }
}

onMounted(loadDocuments);
</script>

<style scoped>
.upload-tip {
  padding: 12px 0;
}

.upload-icon {
  font-size: 32px;
  margin-bottom: 6px;
}

.upload-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
