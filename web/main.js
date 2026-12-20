import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
import { EditPen, Monitor, Refresh, Search, Upload } from '@element-plus/icons-vue';
import App from './App.vue';
import router from './router/index.js';
import './style.css';

const app = createApp(App);

// 侧边栏与表单中反复用到的图标统一注册
app.component('Monitor', Monitor);
app.component('EditPen', EditPen);
app.component('Search', Search);
app.component('Refresh', Refresh);
app.component('Upload', Upload);

app.use(router);
app.use(ElementPlus, { locale: zhCn });
app.mount('#app');
