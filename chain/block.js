const { computeHash } = require('./hash.js');

// 创世区块使用固定时间戳与固定数据，保证任何节点算出的创世区块完全一致
const GENESIS_TIMESTAMP = 1704067200000;
const GENESIS_DATA = '第一个区块（创世区块）';
const GENESIS_DIFFICULTY = 3;

/**
 * 区块数据结构
 */
class Block {
    constructor(index, previousHash, timestamp, data, hash, nonce) {
        this.index = index;
        this.previousHash = previousHash;
        this.timestamp = timestamp;
        this.data = data;
        this.hash = hash;
        this.nonce = nonce;
    }

    /**
     * 创世区块：直接按难度要求现场算出来，避免写死一个来源不明的哈希
     */
    static get genesis() {
        if (!Block._genesis) {
            let nonce = 0;
            let hash = computeHash({
                index: 0,
                previousHash: '0',
                timestamp: GENESIS_TIMESTAMP,
                data: GENESIS_DATA,
                nonce
            });

            while (!hash.startsWith('0'.repeat(GENESIS_DIFFICULTY))) {
                nonce += 1;
                hash = computeHash({
                    index: 0,
                    previousHash: '0',
                    timestamp: GENESIS_TIMESTAMP,
                    data: GENESIS_DATA,
                    nonce
                });
            }

            Block._genesis = new Block(0, '0', GENESIS_TIMESTAMP, GENESIS_DATA, hash, nonce);
        }
        return Block._genesis;
    }
}

module.exports = Block;
