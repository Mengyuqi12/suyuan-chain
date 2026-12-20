import { ref } from 'vue';

// 侧边栏「刷新全网状态」通过自增信号通知监控页重新拉取数据
export const refreshSignal = ref(0);
export const refreshing = ref(false);

export function triggerRefresh() {
  refreshSignal.value += 1;
  console.log('[refresh] 触发全网刷新，序号:', refreshSignal.value);
}
