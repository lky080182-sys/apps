import { config, items } from './catalog.js';
import { extraRows as woodRows } from './catalog-wood.js';
import { extraRows as labourRows } from './catalog-labour.js';
import { extraRows as mepRows } from './catalog-mep.js';
import { extraRows as hosRows } from './catalog-hos.js';
const extraRows = [...woodRows, ...labourRows, ...mepRows, ...hosRows];

// 合併木工細分工序：以錨點項目單價 × 倍數計出（跟隨目前人工成本基準），插入同分類最尾
(function mergeExtra() {
  const rnd = x => x < 100 ? Math.round(x * 10) / 10 : Math.round(x);
  const byId = new Map(items.map(i => [i[1], i]));
  const label = {};
  for (const i of items) if (!label[i[1][0]]) label[i[1][0]] = i[0];
  const added = {};
  for (const [id, name, unit, scope, conf, anchor, k, alias, flag] of extraRows) {
    if (byId.has(id)) continue;
    const a = byId.get(anchor);
    if (!a) continue;
    const v = flag === 'I' ? [a[7], a[7], a[9], a[9]] : [a[6], a[7], a[8], a[9]];
    const row = [label[id[0]] || id[0], id, name, unit, scope, conf, ...v.map(x => rnd(x * k)), '見備註', alias];
    byId.set(id, row);
    (added[id[0]] = added[id[0]] || []).push(row);
  }
  const lastIdx = {};
  items.forEach((i, n) => { lastIdx[i[1][0]] = n; });
  const merged = [];
  items.forEach((i, n) => {
    merged.push(i);
    const c = i[1][0];
    if (lastIdx[c] === n && added[c]) merged.push(...added[c].sort((x, y) => Number(x[1].slice(1)) - Number(y[1].slice(1))));
  });
  items.splice(0, items.length, ...merged);
})();

// 公司利潤選項加入 0%（只加一次；預設仍指向原本的標準利潤）
if (!config.profit.options.some(o => o[1] === 0)) {
  config.profit.options.unshift(['不加利潤 (0%)', 0]);
  config.profit.default += 1;
}

export const mgmtConfig = {
  label: '三判公司管理及風險',
  options: [['不加 (0%)',0],['3%',0.03],['5%',0.05],['8%',0.08],['10%（預設）',0.1],['12%',0.12],['15%',0.15],['20%',0.2],['25%',0.25]],
  default: 4
};
export const DUTIES = {
  internal: {
    '二判': {title:'二判（以公司名義承接）', items:['以公司名義承接工程，負責整體工程管理。','負責度尺及工程量核算（QS）。','負責工程保險及工程保養。','負責墊支及收款。','二判單價已包含二判管理費及最低利潤，不另加「三判公司管理及風險」。']},
    '三判': {title:'三判（以個人名義／班組承接）', items:['以個人名義或班組承接，主要負責提供人手施工。','負責班組管理、班組保險及施工風險。','三判單價已包含班組管理、保險、風險及最低利潤。','另按所選比例加「公司管理及風險」（預設10%），只適用於三判單價。']}
  },
  client: {
    '二判': ['以公司名義承接工程，負責整體工程管理。','負責度尺、工程量及報價核算。','負責工程保險。','負責工程保養（保養範圍及期限以雙方書面確認為準）。','負責墊支及收款安排。'],
    '三判': ['以個人名義或班組承接，主要負責提供人手施工。','負責班組管理及施工安排。','負責班組保險及施工風險。','按雙方確認的工程範圍及規格施工。']
  }
};

// 人工成本（HK$／工）：目錄底價以「一般 1,800／工、泥水 2,200／工」計；改動只影響人工部分（以淨安裝單價作人工）
export const LABOUR_REF = { other: 1800, mason: 2200 };
export const LABOUR_OPTIONS = { other: [1500, 1600, 1700, 1800, 1900, 2000], mason: [1800, 2000, 2200, 2400, 2600] };
export const labour = { other: LABOUR_REF.other, mason: LABOUR_REF.mason };
const MASON_EXTRA = new Set(['A01','A02','A13','A14','A15','A17','A20','A21','A22','C01','C02','D03','E18','F38','G15','M12','O05']);
export const isMason = id => /^B/.test(id) || MASON_EXTRA.has(id);
export const labourScale = id => isMason(id) ? labour.mason / LABOUR_REF.mason : labour.other / LABOUR_REF.other;

// 凌晨夜工：人工部分乘「人工倍數」（2 = 一工當兩工），物料部分另加運費及夜間裝卸等加幅
export const NIGHT_LABOUR = [1.5, 2, 2.5, 3];
export const NIGHT_MATERIAL = [0, 0.05, 0.08, 0.1, 0.15, 0.2];
export const night = { on: false, labour: 2, material: 0.08 };
export const nightNote = () => `凌晨夜工（人工×${+night.labour.toFixed(2)}，物料+${+(night.material*100).toFixed(2)}%）`;
export const defaults = {...Object.fromEntries(Object.entries(config).map(([k,v]) => [k,v.default])), mgmt: mgmtConfig.default, mgmtCustom: null};
export const itemMap = new Map(items.map(i => [i[1],i]));
export const extraKeys = ['loading','protection','cleaning','caulk','touchup'];
export const fmt = new Intl.NumberFormat('zh-HK',{minimumFractionDigits:0,maximumFractionDigits:2});
export const money = n => fmt.format(n);
export const cents = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const mgmtRate = settings => settings.mgmtCustom != null ? settings.mgmtCustom : mgmtConfig.options[settings.mgmt ?? mgmtConfig.default][1];
export const factorDetails = settings => {
  const n = k => config[k].options[settings[k]][1];
  return {site:n('site'),fin:n('payment')+n('risk'),profit:n('profit'),extras:extraKeys.reduce((t,k)=>t+n(k),0),mgmt:mgmtRate(settings)};
};
// 人工部分 = 淨安裝單價；物料部分 = 連工包料 − 淨安裝
function adjustedBase(item, tier, supply) {
  const pkg = item[6+tier*2], instRaw = item[7+tier*2], inst = Math.min(instRaw, pkg);
  const ls = labourScale(item[1]);
  const lm = night.on ? night.labour : 1, mm = night.on ? 1 + night.material : 1;
  return supply === 0 ? inst*ls*lm + (pkg-inst)*mm : instRaw*ls*lm;
}
// 套餐用：按項目編號計人工成本及夜工後單價倍數（二判）
export function nightFactorForCode(code) {
  const item = itemMap.get(code);
  if (!item || !item[6]) return 1;
  const pkg = item[6], share = Math.min(item[7], pkg) / pkg;
  const lm = night.on ? night.labour : 1, mm = night.on ? 1 + night.material : 1;
  return share*labourScale(code)*lm + (1-share)*mm;
}
// tier 0 = 二判, tier 1 = 三判; 公司管理及風險只加落三判
export function rate(item, tier, supply, settings) {
  const {site,fin,profit,extras,mgmt}=factorDetails(settings);
  return Math.round(adjustedBase(item,tier,supply)*site*(1+profit+extras+(tier===1?mgmt:0))*(1+fin));
}
