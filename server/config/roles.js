/**
 * 联盟链三个记账角色的配置：
 * 角色与链节点一一对应，并限定该角色有权提交的流转环节。
 */
const ROLES = {
    supplier: {
        id: 'supplier',
        name: '海外供应商',
        apiBase: 'http://127.0.0.1:3001',
        p2pPort: 2727,
        stages: ['factory_record', 'overseas_departure']
    },
    logistics: {
        id: 'logistics',
        name: '保税物流仓',
        apiBase: 'http://127.0.0.1:3002',
        p2pPort: 2728,
        stages: ['ocean_shipping', 'bonded_warehousing', 'cold_chain_check']
    },
    customs: {
        id: 'customs',
        name: '自贸港海关',
        apiBase: 'http://127.0.0.1:3003',
        p2pPort: 2729,
        stages: ['customs_declaration', 'customs_release']
    }
};

// 环节英文标识 → 中文展示名
const STAGE_LABELS = {
    factory_record: '出厂备案',
    overseas_departure: '海外离港发货',
    ocean_shipping: '国际海运运输',
    bonded_warehousing: '自贸港保税入库',
    cold_chain_check: '保税仓温控巡检',
    customs_declaration: '报关单证核验',
    customs_release: '自贸港海关查验放行'
};

module.exports = {
    ROLES,
    STAGE_LABELS
};
