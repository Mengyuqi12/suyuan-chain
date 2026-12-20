const Block = require('./block.js');
const { computeHash, meetsDifficulty } = require('./hash.js');
const { readChain, writeChain } = require('./storage.js');

/**
 * 区块链核心：负责出块（PoW）、校验、持久化与整链替换
 */
class Blockchain {
    constructor(chainFile = null, difficulty = 3) {
        this.chainFile = chainFile;
        this.difficulty = difficulty;
        this.blocks = [Block.genesis];

        if (this.chainFile) {
            this.load();
        }
    }

    /**
     * 启动时载入本地账本。即使校验不通过也先载入内存，
     * 便于后续把异常暴露给前端，并通过 P2P 同步覆盖修复。
     */
    load() {
        const localChain = readChain(this.chainFile);
        if (!localChain) {
            this.save();
            console.log('[chain] 初始化新账本文件:', this.chainFile);
            return;
        }

        this.blocks = localChain;
        const result = this.validate();
        if (result.valid) {
            console.log(`[chain] 账本载入成功，当前高度 ${this.blocks.length}`);
        } else {
            console.log(`[chain] 警告：本地账本校验异常（区块 #${result.invalidIndex}）：${result.reason}`);
        }
    }

    save() {
        if (this.chainFile) {
            writeChain(this.chainFile, this.blocks);
        }
    }

    all() {
        return this.blocks;
    }

    get latest() {
        return this.blocks[this.blocks.length - 1];
    }

    get height() {
        return this.blocks.length;
    }

    /**
     * 计算某个区块对象的哈希
     */
    hashOf(block) {
        const { index, previousHash, timestamp, data, nonce } = block;
        return computeHash({ index, previousHash, timestamp, data, nonce });
    }

    /**
     * 校验 next 是否为 prev 的合法后继，合法返回 null，否则返回错误原因
     */
    checkSuccessor(next, prev) {
        if (!next || !prev) {
            return '区块对象为空';
        }
        if (prev.index + 1 !== next.index) {
            return `区块 #${next.index} 的索引与上一区块不连续`;
        }
        if (prev.hash !== next.previousHash) {
            return `区块 #${next.index} 的 previousHash 与上一区块哈希不一致`;
        }
        if (this.hashOf(next) !== next.hash) {
            return `区块 #${next.index} 的内容与哈希不匹配，数据可能已被篡改`;
        }
        if (!meetsDifficulty(next.hash, this.difficulty)) {
            return `区块 #${next.index} 不满足工作量证明难度（前缀 ${this.difficulty} 个 0）`;
        }
        return null;
    }

    /**
     * 详细校验整条链，返回是否合法、异常区块高度与原因
     */
    validate(chain = this.blocks) {
        if (!Array.isArray(chain) || chain.length === 0) {
            return { valid: false, invalidIndex: -1, reason: '区块链为空' };
        }

        const genesis = chain[0];
        if (
            genesis.index !== 0 ||
            genesis.previousHash !== '0' ||
            genesis.hash !== Block.genesis.hash
        ) {
            return { valid: false, invalidIndex: 0, reason: '创世区块与标准创世区块不一致' };
        }

        for (let i = 1; i < chain.length; i++) {
            const reason = this.checkSuccessor(chain[i], chain[i - 1]);
            if (reason) {
                return { valid: false, invalidIndex: chain[i].index ?? i, reason };
            }
        }

        return { valid: true, invalidIndex: -1, reason: '整链校验通过，所有区块完整未被篡改' };
    }

    /**
     * 挖矿：找到满足难度的 nonce，生成新区块
     */
    mineNext(data) {
        const index = this.latest.index + 1;
        const previousHash = this.latest.hash;
        const timestamp = Date.now();
        let nonce = 0;
        let hash = computeHash({ index, previousHash, timestamp, data, nonce });

        while (!meetsDifficulty(hash, this.difficulty)) {
            nonce += 1;
            hash = computeHash({ index, previousHash, timestamp, data, nonce });
        }

        return new Block(index, previousHash, timestamp, data, hash, nonce);
    }

    /**
     * 出块并写入账本
     */
    mine(data) {
        const block = this.mineNext(data);
        this.addBlock(block);
        return block;
    }

    addBlock(block) {
        const reason = this.checkSuccessor(block, this.latest);
        if (reason) {
            throw new Error(`区块非法：${reason}`);
        }
        this.blocks.push(block);
        this.save();
        console.log(`[chain] 新区块 #${block.index} 已上链，hash ${block.hash}`);
    }

    /**
     * 用外部整链替换本地链：外部链必须合法，且比本地更长；
     * 若本地链已损坏，则同高度也允许覆盖。
     */
    replaceChain(incoming) {
        if (!this.validate(incoming).valid) {
            throw new Error('外部区块链校验不通过，拒绝替换');
        }

        const localValid = this.validate().valid;
        const canReplace = incoming.length > this.blocks.length || (!localValid && incoming.length >= this.blocks.length);
        if (!canReplace) {
            return false;
        }

        this.blocks = JSON.parse(JSON.stringify(incoming));
        this.save();
        console.log(`[chain] 已用邻居账本覆盖本地链，当前高度 ${this.blocks.length}`);
        return true;
    }
}

module.exports = Blockchain;
