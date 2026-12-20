const fs = require('fs');
const path = require('path');

/**
 * 读取本地账本 JSON，文件不存在或内容损坏时返回 null
 */
function readChain(filePath) {
    if (!filePath || !fs.existsSync(filePath)) {
        return null;
    }

    try {
        const text = fs.readFileSync(filePath, 'utf8').trim();
        if (!text) {
            return null;
        }
        const blocks = JSON.parse(text);
        if (!Array.isArray(blocks) || blocks.length === 0) {
            return null;
        }
        return blocks;
    } catch (err) {
        console.log('[storage] 读取本地账本失败:', err.message);
        return null;
    }
}

/**
 * 将整条链写回本地账本 JSON
 */
function writeChain(filePath, blocks) {
    if (!filePath) {
        return;
    }
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(blocks, null, 2), 'utf8');
}

module.exports = {
    readChain,
    writeChain
};
