import {night,NIGHT_LABOUR,NIGHT_MATERIAL,labour,LABOUR_REF,LABOUR_OPTIONS} from './engine.js';
const style=document.createElement('style');
style.textContent='.night-box{margin:12px 0;padding:10px 12px;border:1px solid #c9b88a;border-radius:8px;background:#fbf7ec}.night-box label{display:flex;flex-direction:column;gap:5px;font-size:.875rem;font-weight:700;color:#172b3d}.night-box .night-toggle{flex-direction:row;align-items:center;gap:8px;margin-top:10px}.night-box .night-toggle input{width:auto}.night-box select,.night-box input[type=number]{box-sizing:border-box;width:100%;min-height:40px;padding:5px 8px;border:1px solid #c5cfcd;border-radius:6px;background:#fff;font:inherit;color:#172b3d}.night-box h4{margin:0 0 8px;font-size:.875rem;color:#172b3d}.night-opts,.labour-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}.night-opts{margin-top:10px}.night-opts[hidden],.night-box label[hidden]{display:none}.night-note{margin:8px 0 0;font-size:.75rem;line-height:1.5;color:#4e5d68}@media(max-width:720px){.night-opts,.labour-opts{grid-template-columns:1fr}}';
document.head.append(style);
const pct=v=>`${+(v*100).toFixed(2)}%`;
const hk=v=>`HK$${Number(v).toLocaleString('en-HK')}`;
export function mountNight(anchor,position='after'){
  const box=document.createElement('div');box.className='night-box';
  const labourSel=(k,label)=>`<label>${label}<select data-n="${k}">${LABOUR_OPTIONS[k].map(v=>`<option value="${v}">${hk(v)}／工${v===LABOUR_REF[k]?'（預設）':''}</option>`).join('')}<option value="custom">自訂…</option></select></label><label data-n="${k}Wrap" hidden>自訂${k==='mason'?'泥水':'一般'}人工成本（HK$／工）<input data-n="${k}Custom" type="number" min="500" max="5000" step="10"></label>`;
  box.innerHTML=`<h4>人工成本及施工時段</h4><div class="labour-opts">${labourSel('other','一般工種人工成本')}${labourSel('mason','泥水人工成本')}</div><label class="night-toggle"><input type="checkbox" data-n="on"> 凌晨夜工（0:00–6:00 施工）</label><div class="night-opts" hidden><label>夜工人工倍數（一工當幾工）<select data-n="labour">${NIGHT_LABOUR.map(v=>`<option value="${v}">${v===2?'2 倍（一工當兩工，預設）':v+' 倍'}</option>`).join('')}<option value="custom">自訂…</option></select></label><label data-n="labourWrap" hidden>自訂人工倍數<input data-n="labourCustom" type="number" min="1" max="5" step="0.1"></label><label>夜工物料加幅（運費、夜間裝卸、保安等）<select data-n="material">${NIGHT_MATERIAL.map(v=>`<option value="${v}">${pct(v)}${v===0.08?'（預設）':''}</option>`).join('')}<option value="custom">自訂…</option></select></label><label data-n="materialWrap" hidden>自訂物料加幅 %<input data-n="materialCustom" type="number" min="0" max="100" step="0.5"></label></div><p class="night-note" data-n="note"></p>`;
  anchor[position](box);
  const $=k=>box.querySelector(`[data-n="${k}"]`);
  const custom={other:false,mason:false,labour:false,material:false};
  const emit=()=>document.dispatchEvent(new CustomEvent('nh-night'));
  const setIn=(k,v)=>{if(document.activeElement!==$(k))$(k).value=v;};
  function sync(){
    $('on').checked=night.on;box.querySelector('.night-opts').hidden=!night.on;
    for(const k of ['other','mason']){$(k).value=custom[k]?'custom':String(labour[k]);$(k+'Wrap').hidden=!custom[k];setIn(k+'Custom',custom[k]?labour[k]:'');}
    $('labour').value=custom.labour?'custom':String(night.labour);$('labourWrap').hidden=!custom.labour;setIn('labourCustom',custom.labour?night.labour:'');
    $('material').value=custom.material?'custom':String(night.material);$('materialWrap').hidden=!custom.material;setIn('materialCustom',custom.material?+(night.material*100).toFixed(2):'');
    const parts=[`人工成本：一般 ${hk(labour.other)}／工、泥水 ${hk(labour.mason)}／工（目錄底價基準：${hk(LABOUR_REF.other)}／${hk(LABOUR_REF.mason)}）。只調整人工部分（以「淨安裝」單價計），物料部分不變。`];
    if(night.on)parts.push(`夜工單價 = 人工部分 ×${+night.labour.toFixed(2)} + 物料部分 ×${+(1+night.material).toFixed(3)}；預設物料加 8%：夜間貨車附加費約為運費三至五成，運費通常只佔物料價一成左右，再加夜間裝卸及保安。`);
    $('note').textContent=parts.join(' ');
  }
  for(const k of ['other','mason'])$(k).addEventListener('change',e=>{if(e.target.value==='custom')custom[k]=true;else{custom[k]=false;labour[k]=Number(e.target.value);}sync();emit();});
  for(const k of ['other','mason'])$(k+'Custom').addEventListener('input',e=>{const v=e.target.valueAsNumber;if(!Number.isFinite(v)||v<500||v>5000){e.target.setAttribute('aria-invalid','true');return;}e.target.removeAttribute('aria-invalid');labour[k]=v;sync();emit();});
  $('on').addEventListener('change',e=>{night.on=e.target.checked;sync();emit();});
  $('labour').addEventListener('change',e=>{if(e.target.value==='custom')custom.labour=true;else{custom.labour=false;night.labour=Number(e.target.value);}sync();emit();});
  $('material').addEventListener('change',e=>{if(e.target.value==='custom')custom.material=true;else{custom.material=false;night.material=Number(e.target.value);}sync();emit();});
  $('labourCustom').addEventListener('input',e=>{const v=e.target.valueAsNumber;if(!Number.isFinite(v)||v<1||v>5){e.target.setAttribute('aria-invalid','true');return;}e.target.removeAttribute('aria-invalid');night.labour=v;sync();emit();});
  $('materialCustom').addEventListener('input',e=>{const v=e.target.valueAsNumber;if(!Number.isFinite(v)||v<0||v>100){e.target.setAttribute('aria-invalid','true');return;}e.target.removeAttribute('aria-invalid');night.material=Math.round(v*100)/10000;sync();emit();});
  document.addEventListener('nh-night',sync);
  // 套餐頁：公司利潤加入 0% 快選
  const chips=document.querySelector('.profit-chips');
  if(chips&&!chips.querySelector('[data-profit="0"]')){const b=document.createElement('button');b.type='button';b.dataset.profit='0';b.setAttribute('aria-pressed','false');b.textContent='0%';chips.prepend(b);}
  sync();
  return box;
}
