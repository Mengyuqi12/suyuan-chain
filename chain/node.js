const path = require('path');
const Blockchain = require('./blockchain.js');
const PeerNetwork = require('./p2p.js');
const { startNodeApi } = require('./nodeApi.js');

/**
 * 解析启动参数：
 *   --role supplier --p2p 2727 --api 3001 --peers 127.0.0.1:2728,127.0.0.1:2729
 */
function parseArgs(argv) {
    const options = {
        role: 'node',
        p2pPort: null,
        apiPort: null,
        peers: []
    };

    for (let i = 0; i < argv.length; i++) {
        const current = argv[i];
        const next = argv[i + 1];

        if (current === '--role' && next) {
            options.role = next;
            i += 1;
        } else if (current === '--p2p' && next) {
            options.p2pPort = Number(next);
            i += 1;
        } else if (current === '--api' && next) {
            options.apiPort = Number(next);
            i += 1;
        } else if (current === '--peers' && next) {
            options.peers = next.split(',').map((item) => item.trim()).filter(Boolean);
            i += 1;
        }
    }

    return options;
}

const options = parseArgs(process.argv.slice(2));
const p2pPort = options.p2pPort || 2727;
const apiPort = options.apiPort || 3001;
const chainFile = path.join(__dirname, 'data', `chain-${p2pPort}.json`);

// 每个端口对应一份独立账本，方便同一台机器模拟多个节点
const blockchain = new Blockchain(chainFile);
const network = new PeerNetwork(blockchain);

network.listen(p2pPort);
startNodeApi({ apiPort, role: options.role, blockchain, network });

// 等 P2P 服务就绪后再去连接邻居
if (options.peers.length > 0) {
    setTimeout(() => {
        options.peers.forEach((peer) => {
            const [host, port] = peer.split(':');
            if (host && port) {
                network.connect(host, Number(port));
            }
        });
    }, 400);
}
