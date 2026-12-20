const crypto = require('crypto');
const path = require('path');
const { ROLES } = require('../config/roles.js');
const { readJson, writeJson } = require('./storage.js');

// 角色私钥仅保存在后端，不对外暴露；链上只放公钥与签名
const keyFile = path.join(__dirname, '..', 'keys', 'role-keys.json');

/**
 * 首次启动时为三个角色生成 Ed25519 密钥对，后续复用已有密钥
 */
function initRoleKeys() {
    const keyMap = readJson(keyFile, {}) || {};
    let changed = false;

    Object.keys(ROLES).forEach((roleId) => {
        if (!keyMap[roleId] || !keyMap[roleId].publicKey || !keyMap[roleId].privateKey) {
            const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
                publicKeyEncoding: { type: 'spki', format: 'pem' },
                privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
            });
            keyMap[roleId] = {
                role: roleId,
                name: ROLES[roleId].name,
                publicKey,
                privateKey
            };
            changed = true;
        }
    });

    if (changed) {
        writeJson(keyFile, keyMap);
        console.log('[keys] 已生成三个角色的 Ed25519 密钥对');
    }

    return keyMap;
}

/**
 * 拼接待签名原文：字段顺序固定，签名/公钥字段不参与
 */
function canonicalPayload(event) {
    return JSON.stringify({
        eventId: event.eventId || '',
        traceCode: event.traceCode || '',
        productCode: event.productCode || '',
        productName: event.productName || '',
        stage: event.stage || '',
        stageName: event.stageName || '',
        role: event.role || '',
        location: event.location || '',
        documentName: event.documentName || '',
        documentHash: event.documentHash || '',
        remark: event.remark || '',
        timestamp: event.timestamp || 0
    });
}

/**
 * 用角色私钥给流转事件签名，返回带 publicKey / signature 的完整载荷
 */
function signEvent(roleId, event) {
    const keyMap = readJson(keyFile, {}) || initRoleKeys();
    const roleKey = keyMap[roleId];
    if (!roleKey || !roleKey.privateKey) {
        throw new Error(`角色 ${roleId} 的签名私钥不存在`);
    }

    const payload = canonicalPayload(event);
    const signature = crypto.sign(null, Buffer.from(payload, 'utf8'), roleKey.privateKey);

    return {
        ...event,
        publicKey: roleKey.publicKey,
        signature: signature.toString('base64')
    };
}

/**
 * 校验链上事件的 Ed25519 签名（兼容早期无签名数据）
 */
function verifyEventSignature(event) {
    if (!event || typeof event !== 'object') {
        return { signed: false, valid: null, message: '非结构化区块载荷' };
    }

    if (!event.signature && !event.publicKey) {
        return { signed: false, valid: null, message: '无签名历史数据' };
    }

    if (!event.signature || !event.publicKey) {
        return { signed: true, valid: false, message: '签名数据不完整' };
    }

    const keyMap = readJson(keyFile, {}) || {};
    const roleKey = keyMap[event.role];
    if (!roleKey || !roleKey.publicKey || roleKey.publicKey !== event.publicKey) {
        return { signed: true, valid: false, message: '公钥与登记角色不匹配' };
    }

    try {
        const passed = crypto.verify(
            null,
            Buffer.from(canonicalPayload(event), 'utf8'),
            roleKey.publicKey,
            Buffer.from(event.signature, 'base64')
        );
        return {
            signed: true,
            valid: passed,
            message: passed ? 'Ed25519 签名验真通过' : 'Ed25519 签名验真失败'
        };
    } catch (err) {
        return { signed: true, valid: false, message: `签名格式异常: ${err.message}` };
    }
}

/**
 * 计算文件 SHA-256 指纹
 */
function sha256(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

module.exports = {
    keyFile,
    initRoleKeys,
    canonicalPayload,
    signEvent,
    verifyEventSignature,
    sha256
};
