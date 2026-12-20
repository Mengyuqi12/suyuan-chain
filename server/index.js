const express = require('express');
const cors = require('cors');
const { initRoleKeys } = require('./utils/keys.js');
const { createNodesRouter } = require('./routes/nodes.js');
const { createProductsRouter } = require('./routes/products.js');
const { createTracesRouter } = require('./routes/traces.js');
const { createDocumentsRouter } = require('./routes/documents.js');

const port = Number(process.env.PORT) || 4000;
const app = express();

// 启动前确保三个角色的签名密钥已就绪
initRoleKeys();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.send({ status: 'ok', service: '跨境溯源业务后端' });
});

app.use('/api/nodes', createNodesRouter());
app.use('/api/products', createProductsRouter());
app.use('/api/traces', createTracesRouter());
app.use('/api/documents', createDocumentsRouter());

// 统一异常处理（含上传超限）
app.use((err, req, res, next) => {
    if (!err) {
        next();
        return;
    }
    console.log(`[server] 请求异常: ${err.message}`);
    if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).send({ error: '单个单证文件不能超过 10MB' });
        return;
    }
    res.status(400).send({ error: err.message || '请求处理失败' });
});

app.listen(port, () => {
    console.log(`[server] 业务后端已启动: http://127.0.0.1:${port}`);
});
