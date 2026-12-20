const express = require('express');
const path = require('path');
const { readJson, writeJson } = require('../utils/storage.js');
const { getHealthyChain } = require('../utils/chainClient.js');

const productFile = path.join(__dirname, '..', 'data', 'products.json');

/**
 * 汇总链上已使用的溯源码，避免自动生成的编号与历史区块冲突
 */
async function collectChainTraceCodes() {
    const codes = new Set();
    try {
        const chain = await getHealthyChain();
        (chain.blocks || []).forEach((block) => {
            const code = block?.data?.traceCode;
            if (typeof code === 'string' && code.trim()) {
                codes.add(code.trim());
            }
        });
    } catch (err) {
        console.log(`[products] 链节点不可用，编号查重仅比对链下档案: ${err.message}`);
    }
    return codes;
}

/**
 * 生成形如 FTP-2026-0001 的溯源码
 */
function nextTraceCode(usedCodes) {
    const year = new Date().getFullYear();
    let seq = 1;
    while (true) {
        const candidate = `FTP-${year}-${String(seq).padStart(4, '0')}`;
        if (!usedCodes.has(candidate)) {
            return candidate;
        }
        seq += 1;
    }
}

/**
 * 跨境商品批次档案接口
 */
function createProductsRouter() {
    const router = express.Router();

    // 档案列表，可选按溯源码关键字筛选
    router.get('/', (req, res) => {
        const products = readJson(productFile, []);
        const keyword = (req.query.code || '').trim();

        if (keyword) {
            res.send({ data: products.filter((item) => item.traceCode.includes(keyword)) });
            return;
        }
        res.send({ data: products });
    });

    // 新建商品批次档案
    router.post('/', async (req, res) => {
        const body = req.body || {};
        const productCode = (body.productCode || '').trim();
        const productName = (body.productName || '').trim();
        const origin = (body.origin || '').trim();
        const spec = (body.spec || '').trim();
        const batchNo = (body.batchNo || '').trim();
        const manualCode = (body.traceCode || '').trim();

        if (!productCode || !productName) {
            res.status(400).send({ error: 'productCode 与 productName 为必填项' });
            return;
        }

        const products = readJson(productFile, []);
        const chainCodes = await collectChainTraceCodes();

        if (manualCode) {
            if (products.some((item) => item.traceCode === manualCode)) {
                res.status(400).send({ error: `溯源码 ${manualCode} 已建档，请勿重复提交` });
                return;
            }
            if (chainCodes.has(manualCode)) {
                res.status(400).send({ error: `溯源码 ${manualCode} 在链上已有历史记录，请更换或留空自动生成` });
                return;
            }
        }

        const usedCodes = new Set(chainCodes);
        products.forEach((item) => {
            if (item.traceCode) {
                usedCodes.add(item.traceCode);
            }
        });

        const product = {
            traceCode: manualCode || nextTraceCode(usedCodes),
            productCode,
            productName,
            origin: origin || '澳大利亚',
            spec: spec || '标准包装',
            batchNo: batchNo || `BATCH-${Date.now()}`,
            createdAt: new Date().toISOString()
        };

        products.push(product);
        writeJson(productFile, products);
        console.log(`[products] 新增档案 ${product.traceCode} / ${product.productName}`);

        res.status(201).send({ message: '商品批次建档成功', data: product });
    });

    return router;
}

module.exports = {
    productFile,
    createProductsRouter
};
