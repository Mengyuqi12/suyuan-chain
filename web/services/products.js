import { requestJson } from './http.js';

// 商品档案列表（可按溯源码筛选）
export async function fetchProducts(traceCode = '') {
  const query = traceCode.trim() ? `?code=${encodeURIComponent(traceCode.trim())}` : '';
  return requestJson(`/api/products${query}`);
}

// 新建商品批次档案
export async function createProduct(payload) {
  return requestJson('/api/products', { method: 'POST', body: payload });
}
