<template>
  <div>
    <el-row :gutter="16">
      <el-col :xs="24" :md="10">
        <el-card class="panel" shadow="never">
          <template #header>
            <span class="card-title">商品批次建档</span>
          </template>
          <el-form label-width="92px" @submit.prevent>
            <el-form-item label="商品编码">
              <el-input v-model="form.productCode" placeholder="如 SP20260001" />
            </el-form-item>
            <el-form-item label="商品名称">
              <el-input v-model="form.productName" placeholder="如 澳洲进口成人奶粉" />
            </el-form-item>
            <el-form-item label="原产地">
              <el-input v-model="form.origin" placeholder="如 澳大利亚" />
            </el-form-item>
            <el-form-item label="规格">
              <el-input v-model="form.spec" placeholder="如 900g/罐" />
            </el-form-item>
            <el-form-item label="批次号">
              <el-input v-model="form.batchNo" placeholder="留空自动生成" />
            </el-form-item>
            <el-form-item label="溯源码">
              <el-input v-model="form.traceCode" placeholder="留空自动生成 FTP-年份-序号" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="submitting" @click="submit">提交建档</el-button>
              <el-button @click="resetForm">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="14">
        <el-card class="panel" shadow="never">
          <template #header>
            <div class="card-head">
              <span class="card-title">已建档商品档案</span>
              <el-button size="small" @click="loadProducts">刷新</el-button>
            </div>
          </template>
          <el-table :data="products" class="table-fill" height="360">
            <el-table-column prop="traceCode" label="溯源码" min-width="140">
              <template #default="{ row }">
                <span class="mono">{{ row.traceCode }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="productName" label="商品名称" min-width="150" />
            <el-table-column prop="origin" label="原产地" width="110" />
            <el-table-column label="建档时间" width="170">
              <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { createProduct, fetchProducts } from '../services/products.js';
import { formatTime } from '../utils/format.js';

const submitting = ref(false);
const products = ref([]);

const form = reactive({
  productCode: '',
  productName: '',
  origin: '',
  spec: '',
  batchNo: '',
  traceCode: '',
});

async function loadProducts() {
  try {
    const result = await fetchProducts();
    products.value = result.data || [];
  } catch (err) {
    products.value = [];
  }
}

async function submit() {
  if (!form.productCode.trim() || !form.productName.trim()) {
    ElMessage.warning('商品编码与商品名称为必填项');
    return;
  }

  submitting.value = true;
  try {
    const result = await createProduct({ ...form });
    ElMessage.success(`建档成功，溯源码：${result.data?.traceCode}`);
    resetForm();
    await loadProducts();
  } catch (err) {
    ElMessage.error(err.message || '建档失败');
  } finally {
    submitting.value = false;
  }
}

function resetForm() {
  Object.assign(form, {
    productCode: '',
    productName: '',
    origin: '',
    spec: '',
    batchNo: '',
    traceCode: '',
  });
}

onMounted(loadProducts);
</script>
