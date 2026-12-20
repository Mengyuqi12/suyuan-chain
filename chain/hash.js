const crypto = require('crypto');

/**
 * 计算区块哈希：字段之间用 :: 分隔，data 统一 JSON 序列化，
 * 避免对象被隐式转成 [object Object] 导致哈希失去区分度。
 */
function computeHash({ index, previousHash, timestamp, data, nonce }) {
    const payload = [index, previousHash, timestamp, JSON.stringify(data), nonce].join('::');
    return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

/**
 * 判断哈希是否满足难度要求（前缀连续 0 的个数）
 */
function meetsDifficulty(hash, difficulty) {
    if (typeof hash !== 'string') {
        return false;
    }
    return hash.startsWith('0'.repeat(difficulty));
}

module.exports = {
    computeHash,
    meetsDifficulty
};
