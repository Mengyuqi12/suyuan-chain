import { requestJson } from './http.js';

// 提交流转事件（后端自动签名并路由到对应节点出块）
export async function submitTraceEvent(payload) {
  return requestJson('/api/traces/event', { method: 'POST', body: payload });
}

// 按溯源码查询完整跨境流转时间轴
export async function fetchTraceTimeline(traceCode) {
  return requestJson(`/api/traces/${encodeURIComponent(traceCode.trim())}`);
}
