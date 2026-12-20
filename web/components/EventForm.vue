<template>
  <el-card class="panel" shadow="never">
    <template #header>
      <span class="card-title">流转事件上链（Ed25519 角色签名）</span>
    </template>

    <el-form label-width="96px" @submit.prevent>
      <el-form-item label="溯源码">
        <el-input v-model="form.traceCode" placeholder="已建档商品的溯源码，如 FTP-2026-0001" />
      </el-form-item>
      <el-form-item label="操作角色">
        <el-select v-model="form.role" placeholder="选择业务方" style="width: 100%" @change="handleRoleChange">
          <el-option
            v-for="role in roleOptions"
            :key="role.id"
            :label="`${role.name}（${role.nodeHint}）`"
            :value="role.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="流转环节">
        <el-select v-model="form.stage" placeholder="先选角色，再选该角色可提交的环节" style="width: 100%">
          <el-option
            v-for="stage in availableStages"
            :key="stage"
            :label="stageLabels[stage] || stage"
            :value="stage"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="操作地点">
        <el-input v-model="form.location" placeholder="如 海口综合保税区查验场" />
      </el-form-item>
      <el-form-item label="单证名称">
        <el-input v-model="form.documentName" placeholder="可选，如 报关单.pdf" />
      </el-form-item>
      <el-form-item label="单证指纹">
        <el-input v-model="form.documentHash" placeholder="可选，单证的 SHA-256 指纹" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="可选" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="submitting" @click="submit">签名并上链</el-button>
      </el-form-item>
    </el-form>

    <el-alert
      v-if="latestBlock"
      :title="`上链成功：区块 #${latestBlock.index}，哈希 ${shortHash(latestBlock.hash, 12, 8)}`"
      type="success"
      show-icon
      :closable="false"
      class="gap-top"
    />
  </el-card>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { submitTraceEvent } from '../services/traces.js';
import { findRole, roleOptions, stageLabels } from '../config/roles.js';
import { shortHash } from '../utils/format.js';

const submitting = ref(false);
const latestBlock = ref(null);

const form = reactive({
  traceCode: '',
  role: '',
  stage: '',
  location: '',
  documentName: '',
  documentHash: '',
  remark: '',
});

// 只展示当前角色有权提交的环节
const availableStages = computed(() => {
  const role = findRole(form.role);
  return role ? role.stages : [];
});

// 切换角色时清空越权环节，并给出默认地点
function handleRoleChange(roleId) {
  const role = findRole(roleId);
  form.stage = '';
  form.location = role?.defaultLocation || '';
}

async function submit() {
  if (!form.traceCode.trim() || !form.role || !form.stage || !form.location.trim()) {
    ElMessage.warning('溯源码、操作角色、流转环节、操作地点均为必填项');
    return;
  }

  submitting.value = true;
  try {
    const result = await submitTraceEvent({ ...form });
    latestBlock.value = result.block || null;
    ElMessage.success(`流转事件已通过 [${form.role}] 节点上链`);
  } catch (err) {
    ElMessage.error(err.message || '上链失败');
  } finally {
    submitting.value = false;
  }
}
</script>
