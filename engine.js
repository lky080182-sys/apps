import { config, items } from './catalog.js';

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
// 人工部分以「淨安裝」單價為準，物料部分 = 連工包料 − 淨安裝
function baseWithNight(item, tier, supply) {
  const pkg = item[6+tier*2], inst = Math.min(item[7+tier*2], pkg);
  if (!night.on) return item[6+tier*2+supply];
  return supply === 0 ? inst*night.labour + (pkg-inst)*(1+night.material) : inst*night.labour;
}
// 套餐用：按項目編號計夜工後單價倍數（二判）
export function nightFactorForCode(code) {
  if (!night.on) return 1;
  const item = itemMap.get(code);
  if (!item || !item[6]) return 1;
  const pkg = item[6], share = Math.min(item[7], pkg) / pkg;
  return share*night.labour + (1-share)*(1+night.material);
}
// tier 0 = 二判, tier 1 = 三判; 公司管理及風險只加落三判
export function rate(item, tier, supply, settings) {
  const {site,fin,profit,extras,mgmt}=factorDetails(settings);
  return Math.round(baseWithNight(item,tier,supply)*site*(1+profit+extras+(tier===1?mgmt:0))*(1+fin));
}
