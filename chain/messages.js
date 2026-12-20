// P2P 协议消息类型（字符串枚举，便于抓包调试）
const MESSAGE = {
    HANDSHAKE: 'HANDSHAKE', // 握手：告知对端自己真实的 P2P 监听端口
    GET_LATEST: 'GET_LATEST', // 请求最新区块
    LATEST: 'LATEST', // 响应最新区块
    GET_CHAIN: 'GET_CHAIN', // 请求整条链
    CHAIN: 'CHAIN' // 响应整条链
};

const Messages = {
    handshake(port) {
        return { type: MESSAGE.HANDSHAKE, data: { port } };
    },
    getLatest() {
        return { type: MESSAGE.GET_LATEST };
    },
    latest(block) {
        return { type: MESSAGE.LATEST, data: block };
    },
    getChain() {
        return { type: MESSAGE.GET_CHAIN };
    },
    chain(blocks) {
        return { type: MESSAGE.CHAIN, data: blocks };
    }
};

module.exports = {
    MESSAGE,
    Messages
};
