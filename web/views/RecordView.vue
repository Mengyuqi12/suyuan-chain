<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">跨境流转与存证</h2>
        <p class="page-subtitle">供应商建档 → 物流流转 → 海关通关，全程签名上链存证</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="gap-top">
      <el-tab-pane label="商品建档" name="product">
        <ProductForm />
      </el-tab-pane>
      <el-tab-pane label="流转上链" name="event">
        <EventForm />
      </el-tab-pane>
      <el-tab-pane label="单证存证" name="document">
        <DocumentUploader />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import ProductForm from '../components/ProductForm.vue';
import EventForm from '../components/EventForm.vue';
import DocumentUploader from '../components/DocumentUploader.vue';

const activeTab = ref('product');
</script>
