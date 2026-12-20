import { requestJson } from './http.js';

// 三个链节点的巡检结果 + 全网一致性
export async function fetchNodeStatus() {
  const result = await requestJson('/api/nodes/status');
  console.log('[nodes] 巡检完成，全网一致:', result.allConsistent);
  return result;
}

// 读取健康节点的完整账本
export async function fetchChainBlocks() {
  const result = await requestJson('/api/nodes/blocks');
  console.log('[nodes] 拉取账本，区块数:', result.blocks?.length || 0);
  return result;
}

// 触发指定角色节点向邻居同步
export async function syncNode(roleId) {
  return requestJson(`/api/nodes/${encodeURIComponent(roleId)}/sync`, { method: 'POST' });
}
