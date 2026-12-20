const express = require('express');
const { ROLES } = require('../config/roles.js');
const { requestNode, getHealthyChain } = require('../utils/chainClient.js');

/**
 * 联盟链节点巡检与账本读取接口
 */
function createNodesRouter() {
    const router = express.Router();

    // 并发巡检三个节点：在线状态、块高、邻居数、账本校验结果与全网一致性
    router.get('/status', async (req, res) => {
        const nodes = await Promise.all(
            Object.values(ROLES).map(async (node) => {
                try {
                    const [info, check] = await Promise.all([
                        requestNode(node.apiBase, '/nodeinfo'),
                        requestNode(node.apiBase, '/validate')
                    ]);

                    return {
                        id: node.id,
                        name: node.name,
                        apiBase: node.apiBase,
                        apiPort: info.apiPort,
                        p2pPort: info.p2pPort,
                        online: true,
                        blockCount: info.blockCount,
                        latestHash: info.latestHash,
                        peerCount: info.peerCount,
                        valid: Boolean(check.valid),
                        invalidIndex: check.invalidIndex ?? -1,
                        reason: check.reason
                    };
                } catch (err) {
                    return {
                        id: node.id,
                        name: node.name,
                        apiBase: node.apiBase,
                        apiPort: null,
                        p2pPort: node.p2pPort,
                        online: false,
                        blockCount: 0,
                        latestHash: '',
                        peerCount: 0,
                        valid: false,
                        invalidIndex: -1,
                        reason: '节点离线，无法校验',
                        error: err.message
                    };
                }
            })
        );

        const onlineNodes = nodes.filter((node) => node.online);
        const hashSet = new Set(onlineNodes.map((node) => node.latestHash));
        const allConsistent =
            onlineNodes.length > 0 &&
            hashSet.size === 1 &&
            onlineNodes.every((node) => node.valid);

        console.log(`[nodes] 巡检完成，在线 ${onlineNodes.length}/3，全网一致: ${allConsistent}`);
        res.send({ allConsistent, nodes });
    });

    // 触发指定角色节点向邻居发起同步
    router.post('/:role/sync', async (req, res) => {
        const roleId = (req.params.role || '').trim();
        const node = ROLES[roleId];

        if (!node) {
            res.status(400).send({ error: `未知节点角色: ${roleId}` });
            return;
        }

        try {
            // 节点重启后可能还没有任何邻居，先让它主动连上一个健康节点再同步
            const peers = await requestNode(node.apiBase, '/peers');
            if (!Array.isArray(peers) || peers.length === 0) {
                const candidates = Object.values(ROLES).filter((item) => item.id !== node.id);
                for (const candidate of candidates) {
                    try {
                        await requestNode(candidate.apiBase, '/nodeinfo');
                        await requestNode(node.apiBase, '/addPeer', {
                            method: 'POST',
                            body: { peer: `127.0.0.1:${candidate.p2pPort}` }
                        });
                        console.log(`[nodes] ${roleId} 暂无邻居，已自动连接 ${candidate.id} 节点`);
                        await new Promise((resolve) => setTimeout(resolve, 300));
                        break;
                    } catch (err) {
                        console.log(`[nodes] ${roleId} 连接 ${candidate.id} 失败: ${err.message}`);
                    }
                }
            }

            const result = await requestNode(node.apiBase, '/sync', { method: 'POST' });
            console.log(`[nodes] 已触发 ${roleId} 同步: ${result.message}`);
            res.send({
                message: result.message || '已触发同步请求',
                nodeId: node.id,
                nodeName: node.name
            });
        } catch (err) {
            res.status(502).send({ error: `触发 ${node.name}(${roleId}) 同步失败: ${err.message}` });
        }
    });

    // 读取健康节点的完整账本
    router.get('/blocks', async (req, res) => {
        try {
            const chain = await getHealthyChain();
            res.send({
                source: chain.source,
                sourceName: chain.sourceName,
                chainValid: chain.chainValid,
                blocks: chain.blocks
            });
        } catch (err) {
            res.status(503).send({ error: err.message });
        }
    });

    return router;
}

module.exports = {
    createNodesRouter
};
