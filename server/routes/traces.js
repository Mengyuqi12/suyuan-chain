const express = require('express');
const { ROLES, STAGE_LABELS } = require('../config/roles.js');
const { readJson } = require('../utils/storage.js');
const { requestNode, getHealthyChain } = require('../utils/chainClient.js');
const { signEvent, verifyEventSignature } = require('../utils/keys.js');
const { productFile } = require('./products.js');

/**
 * 跨境流转事件接口：校验权限 → 角色私钥签名 → 路由到对应节点出块
 */
function createTracesRouter() {
    const router = express.Router();

    router.post('/event', async (req, res) => {
        const body = req.body || {};
        const traceCode = (body.traceCode || '').trim();
        const roleId = (body.role || '').trim();
        const stage = (body.stage || '').trim();
        const location = (body.location || '').trim();
        const remark = (body.remark || '').trim();
        const documentName = (body.documentName || '').trim();
        const documentHash = (body.documentHash || '').trim();

        if (!traceCode || !roleId || !stage || !location) {
            res.status(400).send({ error: 'traceCode、role、stage、location 均为必填项' });
            return;
        }

        const role = ROLES[roleId];
        if (!role) {
            res.status(400).send({ error: `未知操作角色: ${roleId}` });
            return;
        }

        // 越权校验：角色只能提交自己负责的环节
        if (!role.stages.includes(stage)) {
            console.log(`[traces] 拦截越权提交：${roleId} → ${stage}`);
            res.status(403).send({ error: `角色 ${role.name}(${roleId}) 无权提交环节 ${stage}` });
            return;
        }

        const products = readJson(productFile, []);
        const product = products.find((item) => item.traceCode === traceCode);
        if (!product) {
            res.status(404).send({ error: `未找到溯源码 ${traceCode} 对应的商品档案，请先建档` });
            return;
        }

        const event = {
            eventId: `EVT-${Date.now()}`,
            traceCode: product.traceCode,
            productCode: product.productCode,
            productName: product.productName,
            stage,
            stageName: STAGE_LABELS[stage] || stage,
            role: roleId,
            location,
            documentName,
            documentHash,
            remark,
            timestamp: Date.now()
        };

        let signedEvent;
        try {
            signedEvent = signEvent(roleId, event);
        } catch (err) {
            res.status(500).send({ error: `生成数字签名失败: ${err.message}` });
            return;
        }

        try {
            const block = await requestNode(role.apiBase, '/mineBlock', {
                method: 'POST',
                body: { data: signedEvent }
            });
            console.log(`[traces] ${roleId} 节点出块 #${block.index}，溯源码 ${traceCode}`);
            res.status(201).send({
                message: '流转事件已签名并上链',
                node: role.apiBase,
                block
            });
        } catch (err) {
            res.status(502).send({ error: `链节点 ${role.apiBase} 调用失败: ${err.message}` });
        }
    });

    // 按溯源码聚合整条链上的流转时间轴
    router.get('/:traceCode', async (req, res) => {
        const traceCode = (req.params.traceCode || '').trim();
        if (!traceCode) {
            res.status(400).send({ error: 'traceCode 不能为空' });
            return;
        }

        const products = readJson(productFile, []);
        const product = products.find((item) => item.traceCode === traceCode) || null;

        let chain;
        try {
            chain = await getHealthyChain();
        } catch (err) {
            res.status(503).send({ error: err.message });
            return;
        }

        const timeline = [];
        (chain.blocks || []).forEach((block) => {
            const data = block?.data;
            if (!data || typeof data !== 'object' || data.traceCode !== traceCode) {
                return;
            }

            const signature = verifyEventSignature(data);
            const role = ROLES[data.role];

            timeline.push({
                blockIndex: block.index,
                blockHash: block.hash,
                previousHash: block.previousHash,
                blockTime: block.timestamp,
                eventId: data.eventId || `BLK-${block.index}`,
                traceCode: data.traceCode,
                productCode: data.productCode || product?.productCode || '',
                productName: data.productName || product?.productName || '',
                stage: data.stage || '',
                stageName: data.stageName || STAGE_LABELS[data.stage] || data.stage || '',
                role: data.role || '',
                roleName: role?.name || data.role || '',
                location: data.location || '',
                documentName: data.documentName || '',
                documentHash: data.documentHash || '',
                remark: data.remark || '',
                timestamp: data.timestamp || block.timestamp,
                signed: signature.signed,
                signatureValid: signature.valid,
                signatureMessage: signature.message
            });
        });

        if (!product && timeline.length === 0) {
            res.status(404).send({ error: `未找到溯源码 ${traceCode} 的档案或链上记录` });
            return;
        }

        timeline.sort((a, b) => (a.timestamp - b.timestamp) || (a.blockIndex - b.blockIndex));

        res.send({
            traceCode,
            product: product || {
                traceCode,
                productCode: timeline[0]?.productCode || '',
                productName: timeline[0]?.productName || '',
                origin: '链上直录记录',
                spec: '-',
                batchNo: '-'
            },
            chainStatus: {
                source: chain.source,
                sourceName: chain.sourceName,
                chainValid: chain.chainValid,
                reason: chain.reason,
                totalBlocks: chain.blocks.length
            },
            timeline,
            stats: {
                eventCount: timeline.length,
                documentCount: timeline.filter((item) => Boolean(item.documentHash)).length,
                signedCount: timeline.filter((item) => item.signatureValid === true).length
            }
        });
    });

    return router;
}

module.exports = {
    createTracesRouter
};
