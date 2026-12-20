const net = require('net');
const { MESSAGE, Messages } = require('./messages.js');

/**
 * 基于 TCP 的极简 P2P 网络：节点两两相连，用 NDJSON 传输区块同步消息
 */
class PeerNetwork {
    constructor(blockchain) {
        this.blockchain = blockchain;
        this.peers = [];
        this.serverPort = null;
        this.server = null;
    }

    listen(port) {
        this.serverPort = port;
        this.server = net.createServer((socket) => {
            const meta = {
                host: socket.remoteAddress,
                port: socket.remotePort,
                inbound: true
            };
            this.attach(socket, meta);
        });

        this.server.listen(port, () => {
            console.log(`[p2p] 节点已监听 TCP 端口 ${port}`);
        });
    }

    /**
     * 主动连接邻居节点（启动参数或 /addPeer 触发）
     */
    connect(host, port) {
        const targetPort = Number(port);
        if (!host || !Number.isInteger(targetPort) || targetPort <= 0) {
            throw new Error('邻居节点地址或端口不合法');
        }

        const exists = this.peers.some((peer) => peer.meta.host === host && peer.meta.port === targetPort);
        if (exists) {
            console.log(`[p2p] 已连接 ${host}:${targetPort}，跳过重复连接`);
            return;
        }

        const socket = net.connect(targetPort, host, () => {
            console.log(`[p2p] 已连接到邻居节点 ${host}:${targetPort}`);
            socket.meta = { host, port: targetPort, inbound: false };
            this.attach(socket, socket.meta);
        });

        socket.on('error', (err) => {
            console.log(`[p2p] 连接 ${host}:${targetPort} 失败: ${err.message}`);
        });
    }

    /**
     * 把一个 socket 纳入连接池并挂载消息处理
     */
    attach(socket, meta) {
        const duplicated = this.peers.some((peer) => peer.socket === socket);
        if (duplicated) {
            return;
        }

        socket.meta = meta;
        this.peers.push({ socket, meta });

        let buffer = '';
        socket.on('data', (chunk) => {
            buffer += chunk.toString('utf8');
            const lines = buffer.split('\n');
            buffer = lines.pop();

            lines.forEach((line) => {
                const text = line.trim();
                if (!text) {
                    return;
                }
                try {
                    this.handleMessage(socket, JSON.parse(text));
                } catch (err) {
                    console.log(`[p2p] 消息解析失败: ${err.message}`);
                }
            });
        });

        socket.on('error', (err) => {
            console.log(`[p2p] 连接异常: ${err.message}`);
            this.removePeer(socket);
        });

        socket.on('close', () => {
            console.log(`[p2p] 连接断开: ${meta.host}:${meta.port}`);
            this.removePeer(socket);
        });

        if (this.serverPort) {
            this.send(socket, Messages.handshake(this.serverPort));
        }
        this.send(socket, Messages.getLatest());
    }

    removePeer(socket) {
        this.peers = this.peers.filter((peer) => peer.socket !== socket);
    }

    send(socket, message) {
        if (!socket || socket.destroyed || !socket.writable) {
            return;
        }
        socket.write(`${JSON.stringify(message)}\n`);
    }

    broadcast(message) {
        this.peers.forEach((peer) => this.send(peer.socket, message));
    }

    broadcastLatest() {
        this.broadcast(Messages.latest(this.blockchain.latest));
    }

    /**
     * 主动向邻居要数据：本地链正常只要最新块，本地链异常直接要整链
     */
    syncWithPeers() {
        if (this.peers.length === 0) {
            return false;
        }
        this.broadcast(this.blockchain.validate().valid ? Messages.getLatest() : Messages.getChain());
        return true;
    }

    handleMessage(socket, message) {
        switch (message.type) {
            case MESSAGE.HANDSHAKE:
                if (message.data && message.data.port) {
                    socket.meta.port = Number(message.data.port);
                    console.log(`[p2p] 握手完成，对端真实 P2P 端口 ${socket.meta.port}`);
                }
                break;

            case MESSAGE.GET_LATEST:
                this.send(socket, Messages.latest(this.blockchain.latest));
                break;

            case MESSAGE.GET_CHAIN:
                this.send(socket, Messages.chain(this.blockchain.all()));
                break;

            case MESSAGE.LATEST:
                this.handleLatest(socket, message.data);
                break;

            case MESSAGE.CHAIN:
                this.handleChain(message.data);
                break;

            default:
                console.log(`[p2p] 收到未知消息类型: ${message.type}`);
        }
    }

    handleLatest(socket, incoming) {
        if (!incoming) {
            return;
        }

        // 本地账本已损坏，直接向邻居要整链恢复
        if (!this.blockchain.validate().valid) {
            console.log('[p2p] 本地账本异常，向邻居请求整链恢复');
            this.send(socket, Messages.getChain());
            return;
        }

        const localLatest = this.blockchain.latest;
        if (incoming.hash === localLatest.hash) {
            return;
        }

        // 正好接在本地链尾部，直接追加
        if (incoming.previousHash === localLatest.hash) {
            try {
                this.blockchain.addBlock(incoming);
            } catch (err) {
                console.log(`[p2p] 追加邻居区块失败: ${err.message}`);
            }
            return;
        }

        // 高度不低于本地但接不上，说明分叉或本地落后，拉整链比较
        if (incoming.index >= localLatest.index) {
            this.send(socket, Messages.getChain());
        }
    }

    handleChain(blocks) {
        if (!Array.isArray(blocks) || blocks.length === 0) {
            return;
        }
        try {
            const replaced = this.blockchain.replaceChain(blocks);
            if (!replaced) {
                console.log('[p2p] 邻居账本不比本地更长，保持现状');
            }
        } catch (err) {
            console.log(`[p2p] 拒绝邻居账本: ${err.message}`);
        }
    }

    peerList() {
        return this.peers.map((peer) => `${peer.meta.host}:${peer.meta.port}`);
    }

    close() {
        this.peers.forEach((peer) => {
            try {
                peer.socket.end();
            } catch (err) {
                console.log(`[p2p] 关闭连接出错: ${err.message}`);
            }
        });
        this.peers = [];
    }
}

module.exports = PeerNetwork;
