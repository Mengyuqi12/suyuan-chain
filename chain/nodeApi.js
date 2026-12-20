const express = require('express');
const cors = require('cors');

/**
 * 启动单个链节点的 HTTP 接口，供业务后端调用
 */
function startNodeApi({ apiPort, role, blockchain, network }) {
    const app = express();
    app.use(cors());
    app.use(express.json({ limit: '2mb' }));

    // 节点概览：角色、端口、高度、最新哈希、账本健康度、邻居数
    app.get('/nodeinfo', (req, res) => {
        const check = blockchain.validate();
        res.send({
            role,
            apiPort,
            p2pPort: network.serverPort,
            blockCount: blockchain.height,
            latestHash: blockchain.latest.hash,
            valid: check.valid,
            peerCount: network.peers.length
        });
    });

    app.get('/blocks', (req, res) => {
        res.send(blockchain.all());
    });

    app.get('/validate', (req, res) => {
        res.send(blockchain.validate());
    });

    // 出块并广播；data 支持字符串或结构化溯源事件对象
    app.post('/mineBlock', (req, res) => {
        const { data } = req.body || {};
        if (data === undefined || data === null || data === '') {
            res.status(400).send({ error: '缺少区块 data 参数' });
            return;
        }

        try {
            const block = blockchain.mine(data);
            network.broadcastLatest();
            console.log(`[${role}] 已出块 #${block.index} 并广播`);
            res.send(block);
        } catch (err) {
            console.log(`[${role}] 出块失败: ${err.message}`);
            res.status(500).send({ error: err.message });
        }
    });

    app.get('/peers', (req, res) => {
        res.send(network.peerList());
    });

    // 建立新的 P2P 连接，支持 { host, port } 或 { peer: "host:port" }
    app.post('/addPeer', (req, res) => {
        const body = req.body || {};
        let host = body.host;
        let port = body.port;

        if (!host && typeof body.peer === 'string' && body.peer.includes(':')) {
            const [peerHost, peerPort] = body.peer.split(':');
            host = peerHost;
            port = peerPort;
        }

        const portNumber = Number(port);
        if (!host || !Number.isInteger(portNumber) || portNumber <= 0) {
            res.status(400).send({ error: '请传入有效的 host 和 port（或 peer: "host:port"）' });
            return;
        }

        try {
            network.connect(host, portNumber);
            res.send({ message: `正在连接 ${host}:${portNumber}` });
        } catch (err) {
            res.status(400).send({ error: err.message });
        }
    });

    // 主动向邻居请求同步
    app.post('/sync', (req, res) => {
        const sent = network.syncWithPeers();
        if (!sent) {
            res.status(400).send({ error: '当前没有已连接的邻居节点，无法同步' });
            return;
        }
        res.send({ message: '已向邻居节点发送同步请求，请稍后刷新查看结果' });
    });

    const httpServer = app.listen(apiPort, () => {
        console.log(`[${role}] HTTP 接口已启动: http://127.0.0.1:${apiPort}`);
    });

    return httpServer;
}

module.exports = {
    startNodeApi
};
