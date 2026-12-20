const fs = require('fs');
const path = require('path');

/**
 * 读取链下 JSON 文件，不存在或解析失败时返回默认值
 */
function readJson(filePath, fallback = []) {
    if (!filePath || !fs.existsSync(filePath)) {
        return fallback;
    }
    try {
        const text = fs.readFileSync(filePath, 'utf8').trim();
        if (!text) {
            return fallback;
        }
        return JSON.parse(text);
    } catch (err) {
        console.log(`[storage] 读取 ${filePath} 失败: ${err.message}`);
        return fallback;
    }
}

/**
 * 写入链下 JSON 文件（自动创建目录）
 */
function writeJson(filePath, data) {
    if (!filePath) {
        return;
    }
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * 确保目录存在
 */
function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

module.exports = {
    readJson,
    writeJson,
    ensureDir
};
