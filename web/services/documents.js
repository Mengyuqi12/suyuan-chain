import { requestJson, uploadForm } from './http.js';

// 已存证单证列表
export async function fetchDocuments() {
  return requestJson('/api/documents');
}

// 上传单证原件，返回 SHA-256 指纹
export async function uploadDocument(file) {
  const form = new FormData();
  form.append('file', file);
  return uploadForm('/api/documents/upload', form);
}

// 单证下载地址（通过 Vite 代理）
export function downloadUrl(documentId) {
  return `/api/documents/download/${encodeURIComponent(documentId)}`;
}

// 上传待验真文件，与链上存证指纹比对
export async function verifyDocument(file, traceCode = '') {
  const form = new FormData();
  if (traceCode.trim()) {
    form.append('traceCode', traceCode.trim());
  }
  form.append('file', file);
  return uploadForm('/api/documents/verify', form);
}
