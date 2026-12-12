import {packages} from './packages.js';
import {night,nightFactorForCode} from './engine.js';
import {mountNight} from './night-ui.js';

const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('zh-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
const cash=n=>fmt.format(n/100);
const asCents=n=>Math.round((n+Number.EPSILON*Math.max(1,Math.abs(n)))*100);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const presets=new Map(packages.map(p=>[p.key,p]));
const changes=new Map();
const TYPES=['公屋','居屋','村屋'].filter(t=>packages.some(p=>p.key.startsWith(t)));
const selectedByType=Object.fromEntries(TYPES.map(t=>[t,packages.find(p=>p.key.startsWith(t)).key]));
let PROFIT=15;
let type='公屋',selected=presets.get(selectedByType[type]);
// 夜工／人工成本調整後底價 / 對客單價（四捨五入至整數港元）
const unitCost=(code,price)=>price*nightFactorForCode(code);
const sellPrice=(code,price)=>Math.round(unitCost(code,price)*(1+PROFIT/100));
const fmtPct=n=>`${+Number(n).toFixed(2)}%`;
const keyLabel=k=>k.replace('_',' · ');
const makeQty=p=>p.lines.map(r=>String(r[3]));
const qtyFor=()=> {
  if(!changes.has(selected.key))changes.set(selected.key,makeQty(selected));
  return changes.get(selected.key);
};
function choose(p){
  selected=p;
  selectedByType[type]=p.key;
  $('status').hidden=true;
  renderOptions();
  renderLines();
}
function renderOptions(){
  document.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===type)));
  $('package-options').innerHTML=packages.filter(p=>p.key.startsWith(type)).map(p=>{
    const [size,kind]=p.key.slice(type.length).split('_');
    return `<button type="button" data-key="${esc(p.key)}" aria-pressed="${p===selected}" aria-label="${esc(keyLabel(p.key))}"><strong>${esc(size)}</strong><span>${esc(kind)}</span></button>`;
  }).join('');
}
function renderLines(){
  const quantities=qtyFor();
  const [title,...spec]=selected.spec.split(' | ');
  $('quote-package').textContent=keyLabel(selected.key);
  $('details-subtitle').textContent=`${title} · ${selected.lines.length} 項工序`;
  $('spec').textContent=spec.join(' · ');
  $('lines').innerHTML=selected.lines.map(([code,name,unit,qty,price,note],i)=>`
    <div class="line">
      <div class="description"><h3><span class="code">${esc(code)}</span> ${esc(name)}</h3><p>HK$ ${cash(asCents(unitCost(code,price)))} / ${esc(unit)}${night.on?'（夜工價）':''}</p>${note?`<p class="line-note">${esc(note)}</p>`:''}</div>
      <label class="qty"><span>數量</span><input type="number" inputmode="decimal" min="0" max="1000000" step="any" data-row="${i}" aria-label="${esc(`${code} ${name} 數量（${unit}）`)}" aria-describedby="qty-help" value="${esc(quantities[i])}"></label>
      <div class="subtotal"><span>底價小計</span><strong data-subtotal="${i}"></strong></div>
    </div>`).join('');
  recalc();
}
function recalc(){
  const values=qtyFor();
  let base=0,invalid=false;
  for(const input of $('lines').querySelectorAll('[data-row]')){
    const i=Number(input.dataset.row),v=input.valueAsNumber;
    values[i]=input.value;
    const subtotal=$('lines').querySelector(`[data-subtotal="${i}"]`);
    if(!Number.isFinite(v)||!input.validity.valid){
      invalid=true;
      input.setAttribute('aria-invalid','true');
      subtotal.textContent='請核對數量';
    }else{
      input.removeAttribute('aria-invalid');
      const line=asCents(unitCost(selected.lines[i][0],selected.lines[i][4])*v);
      base+=line;
      subtotal.textContent=`HK$ ${cash(line)}`;
    }
  }
  const sellTotal=selected.lines.reduce((s,r,i)=>s+asCents(sellPrice(r[0],r[4])*Number(values[i])),0);
  const profit=sellTotal-base;
  $('base-total').textContent=invalid?'待確認':`HK$ ${cash(base)}`;
  $('profit-total').textContent=invalid?'待確認':`HK$ ${cash(profit)}`;
  $('package-total').value=invalid?'待確認':cash(base+profit);
  $('bottom-total').textContent=invalid?'請核對數量':`HK$ ${cash(base+profit)}`;
  $('reset').disabled=!values.some((q,i)=>q===''||Number(q)!==selected.lines[i][3]);
}
const typesBox=document.querySelector('#package-view .types');
for(const t of TYPES){if(typesBox&&!typesBox.querySelector(`[data-type="${t}"]`)){const b=document.createElement('button');b.type='button';b.dataset.type=t;b.setAttribute('aria-pressed','false');b.textContent=t;typesBox.append(b);}}
if(typesBox)typesBox.style.gridTemplateColumns=`repeat(${TYPES.length},minmax(0,1fr))`;
const counter=document.querySelector('#package-view .counter');if(counter)counter.textContent=`${packages.length} 款套餐`;
const pkgTitle=document.querySelector('#package-view h1');if(pkgTitle)pkgTitle.textContent=TYPES.join('／')+'套餐計算器';
const PROFIT_PRESETS=[0,5,8,10,12,15,18,20,25];
const profitStyle=document.createElement('style');
profitStyle.textContent='.profit-box{margin:12px 0;padding:10px 12px;border:1px solid #d6ddd9;border-radius:8px;background:#f7f9f8}.profit-box strong{display:block;margin-bottom:8px;font-size:.875rem}.profit-chips{display:flex;flex-wrap:wrap;gap:6px}.profit-chips button{min-height:36px;min-width:48px;padding:3px 10px;border:1px solid #c7d2d6;border-radius:6px;background:#fff;color:#27445c;font-weight:700;cursor:pointer}.profit-chips button[aria-pressed=true]{background:#27445c;border-color:#27445c;color:#fff}.profit-box label{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:.875rem;font-weight:700}.profit-box input{box-sizing:border-box;width:100px;min-height:38px;padding:5px 8px;border:1px solid #c5cfcd;border-radius:6px;font:inherit}.profit-box input[aria-invalid=true]{border-color:#b02727}';
document.head.append(profitStyle);
const estimateBody=document.querySelector('#package-view .estimate-body');
if(estimateBody){
  const box=document.createElement('div');box.className='profit-box';
  box.innerHTML=`<strong>套餐利潤（自行選擇）</strong><div class="profit-chips" role="group" aria-label="套餐利潤百分比">${PROFIT_PRESETS.map(p=>`<button type="button" data-profit="${p}" aria-pressed="${p===PROFIT}">${p}%</button>`).join('')}</div><label>自訂 <input id="profit-custom" type="number" inputmode="decimal" min="0" max="100" step="0.5" placeholder="例如 12.5"> %</label>`;
  estimateBody.prepend(box);
  mountNight(box,'after');
}
function syncProfitLabels(){
  const text=fmtPct(PROFIT);
  document.querySelectorAll('[data-profit]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.profit)===PROFIT)));
  const tag=document.querySelector('#package-view .estimate-head .tag');if(tag)tag.textContent=`加 ${text}`;
  const badge=document.querySelector('#package-view .badge strong');if(badge)badge.textContent=text;
  const spans=document.querySelectorAll('#package-view .estimate-body .figure span');if(spans[1])spans[1].textContent=`利潤加價（${text}）`;
  const formula=document.querySelector('#package-view .formula');if(formula)formula.textContent=`報價 = 二判明細底價${night.on?'（夜工價）':''} × ${(1+PROFIT/100).toFixed(4).replace(/0+$/,'').replace(/\.$/,'')}（各項單價四捨五入至整數）`;
}
function setProfit(v){PROFIT=v;syncProfitLabels();recalc();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-profit]');if(!b)return;const input=document.getElementById('profit-custom');if(input){input.value='';input.removeAttribute('aria-invalid');}setProfit(Number(b.dataset.profit));});
const profitInput=document.getElementById('profit-custom');
if(profitInput)profitInput.addEventListener('input',()=>{const v=profitInput.valueAsNumber;if(profitInput.value===''||!Number.isFinite(v)||v<0||v>100){profitInput.setAttribute('aria-invalid','true');return;}profitInput.removeAttribute('aria-invalid');setProfit(Math.round(v*100)/100);});
document.addEventListener('nh-night',()=>{renderLines();syncProfitLabels();});
document.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{
  if(type===b.dataset.type)return;
  type=b.dataset.type;
  choose(presets.get(selectedByType[type]));
}));
$('package-options').addEventListener('click',e=>{
  const btn=e.target.closest('[data-key]');
  if(!btn||selected.key===btn.dataset.key)return;
  choose(presets.get(btn.dataset.key));
  [...$('package-options').querySelectorAll('button')].find(b=>b.dataset.key===selected.key)?.focus({preventScroll:true});
});
$('lines').addEventListener('input',e=>{
  if(e.target.matches('[data-row]')){
    $('status').hidden=true;
    recalc();
  }
});
$('reset').addEventListener('click',()=>{
  changes.set(selected.key,makeQty(selected));
  renderLines();
  $('status').textContent='已還原此套餐嘅預設數量。';
  $('status').hidden=false;
});
renderOptions();renderLines();syncProfitLabels();

export function clientLines(){
  const q=qtyFor();
  if(q.some(v=>v===''||!Number.isFinite(+v)||+v<0||+v>1000000))throw Error('請更正套餐數量');
  return selected.lines.flatMap((r,i)=>+q[i]>0?[{name:r[1],unit:r[2],qty:+q[i],price:sellPrice(r[0],r[4]),tier:'二判',note:(night.on?'凌晨夜工；':'')+(r[5]||'')}]:[]);
}
