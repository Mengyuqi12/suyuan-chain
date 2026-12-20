// 与后端 roles.js 对应的角色、环节字典
export const stageLabels = {
  factory_record: '出厂备案',
  overseas_departure: '海外离港发货',
  ocean_shipping: '国际海运运输',
  bonded_warehousing: '自贸港保税入库',
  cold_chain_check: '保税仓温控巡检',
  customs_declaration: '报关单证核验',
  customs_release: '自贸港海关查验放行',
};

export const roleOptions = [
  {
    id: 'supplier',
    name: '海外供应商',
    nodeHint: '节点 1 · API 3001 / P2P 2727',
    defaultLocation: '澳大利亚墨尔本工厂',
    stages: ['factory_record', 'overseas_departure'],
  },
  {
    id: 'logistics',
    name: '保税物流仓',
    nodeHint: '节点 2 · API 3002 / P2P 2728',
    defaultLocation: '海口自贸港保税仓库',
    stages: ['ocean_shipping', 'bonded_warehousing', 'cold_chain_check'],
  },
  {
    id: 'customs',
    name: '自贸港海关',
    nodeHint: '节点 3 · API 3003 / P2P 2729',
    defaultLocation: '海口综合保税区查验场',
    stages: ['customs_declaration', 'customs_release'],
  },
];

export function findRole(roleId) {
  return roleOptions.find((role) => role.id === roleId) || null;
}
