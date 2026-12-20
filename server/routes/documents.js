const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { readJson, writeJson, ensureDir } = require('../utils/storage.js');
const { sha256 } = require('../utils/keys.js');
const { getHealthyChain } = require('../utils/chainClient.js');

const uploadDir = path.join(__dirname, '..', 'uploads');
const documentFile = path.join(__dirname, '..', 'data', 'documents.json');

// 单证先读入内存（最大 10MB），便于直接计算 SHA-256 指纹
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

/**
 * 修复部分客户端上传中文文件名时的 latin1 乱码
 */
function normalizeFileName(rawName) {
    if (!rawName) {
        return 'unnamed_document.bin';
    }
    try {
        if (/[\u4e00-\u9fa5]/.test(rawName)) {
            return rawName;
        }
        return Buffer.from(rawName, 'latin1').toString('utf8');
    } catch (err) {
        return rawName;
    }
}

function safeStoredName(fileName) {
    const base = path.basename(fileName).replace(/[<>:"/\\|?*]/g, '_');
    return `${Date.now()}-${base}`;
}

/**
 * 电子单证存证接口：原件存链下，指纹随流转事件上链
 */
function createDocumentsRouter() {
    const router = express.Router();

    router.get('/', (req, res) => {
        res.send({ data: readJson(documentFile, []) });
    });

    // 上传单证原件，返回 SHA-256 指纹
    router.post('/upload', upload.single('file'), (req, res) => {
        if (!req.file || !req.file.buffer || req.file.size === 0) {
            res.status(400).send({ error: '请通过表单字段 file 上传非空文件' });
            return;
        }

        const fileName = normalizeFileName(req.file.originalname);
        const fileHash = sha256(req.file.buffer);
        const storedName = safeStoredName(fileName);

        ensureDir(uploadDir);
        fs.writeFileSync(path.join(uploadDir, storedName), req.file.buffer);

        const documents = readJson(documentFile, []);
        const document = {
            documentId: `DOC-${Date.now()}`,
            fileName,
            fileHash,
            size: req.file.size,
            mimeType: req.file.mimetype || 'application/octet-stream',
            storedName,
            uploadedAt: new Date().toISOString()
        };

        documents.push(document);
        writeJson(documentFile, documents);
        console.log(`[documents] 单证存证成功 ${fileName}，SHA-256 ${fileHash}`);

        res.status(201).send({
            message: '单证已保存并生成 SHA-256 指纹',
            data: document
        });
    });

    // 下载链下保存的原件
    router.get('/download/:documentId', (req, res) => {
        const documentId = (req.params.documentId || '').trim();
        const document = readJson(documentFile, []).find((item) => item.documentId === documentId);

        if (!document) {
            res.status(404).send({ error: `未找到单证编号 ${documentId}` });
            return;
        }

        const storedPath = path.resolve(uploadDir, path.basename(document.storedName || ''));
        const uploadRoot = path.resolve(uploadDir) + path.sep;

        if (!storedPath.startsWith(uploadRoot) || !fs.existsSync(storedPath)) {
            res.status(404).send({ error: '单证原件不存在或已丢失' });
            return;
        }

        res.download(storedPath, document.fileName);
    });

    // 单证验真：重算指纹并与链上存证比对（不保存待检文件）
    router.post('/verify', upload.single('file'), async (req, res) => {
        if (!req.file || !req.file.buffer || req.file.size === 0) {
            res.status(400).send({ error: '请通过表单字段 file 上传待验真文件' });
            return;
        }

        const traceCode = (req.body?.traceCode || '').trim();
        const fileName = normalizeFileName(req.file.originalname);
        const fileHash = sha256(req.file.buffer);

        let chain;
        try {
            chain = await getHealthyChain();
        } catch (err) {
            res.status(503).send({ error: err.message });
            return;
        }

        const anchored = [];
        (chain.blocks || []).forEach((block) => {
            const data = block?.data;
            if (!data || typeof data !== 'object' || !data.documentHash) {
                return;
            }
            anchored.push({
                blockIndex: block.index,
                blockHash: block.hash,
                traceCode: data.traceCode || '',
                productName: data.productName || '',
                stage: data.stage || '',
                stageName: data.stageName || data.stage || '',
                role: data.role || '',
                documentName: data.documentName || '',
                documentHash: data.documentHash,
                timestamp: data.timestamp || block.timestamp
            });
        });

        const candidates = traceCode ? anchored.filter((item) => item.traceCode === traceCode) : anchored;
        const matches = candidates.filter((item) => item.documentHash === fileHash);

        if (matches.length > 0) {
            const passed = chain.chainValid;
            console.log(`[documents] 验真命中 ${matches.length} 条，链状态 ${passed}`);
            res.send({
                verified: passed,
                status: passed ? 'matched' : 'chain_invalid',
                message: passed
                    ? '文件指纹与区块链存证完全一致，原件真实未被篡改'
                    : '指纹与链上记录一致，但底层账本校验异常，请检查节点',
                traceCode: traceCode || matches[0].traceCode,
                fileName,
                fileHash,
                chainValid: chain.chainValid,
                matches
            });
            return;
        }

        if (traceCode && candidates.length > 0) {
            console.log(`[documents] 验真不匹配（疑似篡改） ${traceCode}: ${fileName}`);
            res.send({
                verified: false,
                status: 'tampered',
                message: '文件指纹不匹配！该文件可能被篡改，或并非链上存证原件',
                traceCode,
                fileName,
                fileHash,
                chainValid: chain.chainValid,
                anchored: candidates
            });
            return;
        }

        if (traceCode) {
            res.send({
                verified: false,
                status: 'not_anchored',
                message: `溯源码 ${traceCode} 暂无链上单证存证记录`,
                traceCode,
                fileName,
                fileHash,
                chainValid: chain.chainValid,
                anchored: []
            });
            return;
        }

        res.send({
            verified: false,
            status: 'not_found',
            message: '全链未检索到与该文件指纹匹配的存证记录',
            traceCode: '',
            fileName,
            fileHash,
            chainValid: chain.chainValid,
            matches: []
        });
    });

    return router;
}

module.exports = {
    createDocumentsRouter,
    documentFile,
    uploadDir
};
