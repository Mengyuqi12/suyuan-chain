import { createRouter, createWebHistory } from 'vue-router';
import MonitorView from '../views/MonitorView.vue';
import RecordView from '../views/RecordView.vue';
import TraceView from '../views/TraceView.vue';

const routes = [
  { path: '/', redirect: '/monitor' },
  { path: '/monitor', name: 'monitor', component: MonitorView, meta: { title: '联盟链节点监控' } },
  { path: '/record', name: 'record', component: RecordView, meta: { title: '跨境流转与存证' } },
  { path: '/trace', name: 'trace', component: TraceView, meta: { title: '扫码溯源与验真' } },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
