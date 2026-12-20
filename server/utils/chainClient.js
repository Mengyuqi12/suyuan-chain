const { ROLES } = require('../config/roles.js');

/**
 * 向链节点发请求，统一超时与错误信息
 */
async function requestNode(apiBase, route, options = {}) {
    const url = `${apiBase}${route}`;
    const fetchOptions = {
        method: options.method || 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        signal: AbortSignal.timeout(5000)
    };

    if (options.body !== undefined) {
        fetchOptions.body = JSON.stringify(options.body);
    }

    const response = await fetch(url, fetchOptions);
    const text = await response.text();

    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch (err) {
            data = { error: text };
        }
    }

    if (!response.ok) {
        throw new Error(data?.error || `链节点请求失败（状态码 ${response.status}）`);
    }

    return data;
}

/**
 * 依次尝试海关 → 物流 → 供应商节点，优先返回整链校验通过的健康账本；
 * 若全部异常，则退回第一个能连上的节点数据，保证页面仍可展示。
 */
async function getHealthyChain() {
    const order = [ROLES.customs, ROLES.logistics, ROLES.supplier];
    let fallback = null;

    for (const node of order) {
        try {
            const [blocks, check] = await Promise.all([
                requestNode(node.apiBase, '/blocks'),
                requestNode(node.apiBase, '/validate')
            ]);

            const result = {
                source: node.id,
                sourceName: node.name,
                chainValid: Boolean(check.valid),
                reason: check.reason || '',
                invalidIndex: check.invalidIndex ?? -1,
                blocks
            };

            if (result.chainValid) {
                return result;
            }

            if (!fallback) {
                fallback = result;
            }
            console.log(`[chainClient] 节点 ${node.id} 账本异常，改试其他节点`);
        } catch (err) {
            console.log(`[chainClient] 节点 ${node.id} 不可用: ${err.message}`);
        }
    }

    if (fallback) {
        return fallback;
    }

    throw new Error('三个链节点均不可用，请确认节点进程已启动');
}

module.exports = {
    requestNode,
    getHealthyChain
};
