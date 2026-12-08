import {night,NIGHT_LABOUR,NIGHT_MATERIAL} from './engine.js';
const style=document.createElement('style');
style.textContent='.night-box{margin:12px 0;padding:10px 12px;border:1px solid #c9b88a;border-radius:8px;background:#fbf7ec}.night-box label{display:flex;flex-direction:column;gap:5px;font-size:.875rem;font-weight:700;color:#172b3d}.night-box .night-toggle{flex-direction:row;align-items:center;gap:8px}.night-box .night-toggle input{width:auto}.night-box select,.night-box input[type=number]{box-sizing:border-box;width:100%;min-height:40px;padding:5px 8px;border:1px solid #c5cfcd;border-radius:6px;background:#fff;font:inherit;color:#172b3d}.night-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.night-opts[hidden],.night-opts label[hidden]{display:none}.night-note{margin:8px 0 0;font-size:.75rem;line-height:1.5;color:#4e5d68}@media(max-width:720px){.night-opts{grid-template-columns:1fr}}';
document.head.append(style);
const pct=v=>`${+(v*100).toFixed(2)}%`;
export function mountNight(anchor,position='after'){
  const box=document.createElement('div');box.className='night-box';
  box.innerHTML=`<label class="night-toggle"><input type="checkbox" data-n="on"> 凌晨夜工（0:00–6:00 施工）</label><div class="night-opts" hidden><label>人工倍數（一工當幾工）<select data-n="labour">${NIGHT_LABOUR.map(v=>`<option value="${v}">${v===2?'2 倍（一工當兩工，預設）':v+' 倍'}</option>`).join('')}<option value="custom">自訂…</option></select></label><label data-n="labourWrap" hidden>自訂人工倍數<input data-n="labourCustom" type="number" min="1" max="5" step="0.1"></label><label>物料加幅（運費、夜間裝卸、保安等）<select data-n="material">${NIGHT_MATERIAL.map(v=>`<option value="${v}">${pct(v)}${v===0.08?'（預設）':''}</option>`).join('')}<option value="custom">自訂…</option></select></label><label data-n="materialWrap" hidden>自訂物料加幅 %<input data-n="materialCustom" type="number" min="0" max="100" step="0.5"></label></div><p class="night-note" data-n="note" hidden></p>`;
  anchor[position](box);
  const $=k=>box.querySelector(`[data-n="${k}"]`);
  let labourCustom=false,materialCustom=false;
  const emit=()=>document.dispatchEvent(new CustomEvent('nh-night'));
  function sync(){
    $('on').checked=night.on;box.querySelector('.night-opts').hidden=!night.on;$('note').hidden=!night.on;
    $('labour').value=labourCustom?'custom':String(night.labour);
    $('material').value=materialCustom?'custom':String(night.material);
    $('labourWrap').hidden=!labourCustom;$('materialWrap').hidden=!materialCustom;
    if(document.activeElement!==$('labourCustom'))$('labourCustom').value=labourCustom?night.labour:'';
    if(document.activeElement!==$('materialCustom'))$('materialCustom').value=materialCustom?+(night.material*100).toFixed(2):'';
    $('note').textContent=`夜工單價 = 人工部分 ×${+night.labour.toFixed(2)} + 物料部分 ×${+(1+night.material).toFixed(3)}（人工以「淨安裝」單價計，物料 = 連工包料 − 淨安裝）。預設物料加 8%：夜間貨車附加費約為運費三至五成，運費通常只佔物料價一成左右，再加夜間裝卸及保安。其他附加費（利潤、管理及風險等）照常計算。`;
  }
  $('on').addEventListener('change',e=>{night.on=e.target.checked;sync();emit();});
  $('labour').addEventListener('change',e=>{if(e.target.value==='custom'){labourCustom=true;}else{labourCustom=false;night.labour=Number(e.target.value);}sync();emit();});
  $('material').addEventListener('change',e=>{if(e.target.value==='custom'){materialCustom=true;}else{materialCustom=false;night.material=Number(e.target.value);}sync();emit();});
  $('labourCustom').addEventListener('input',e=>{const v=e.target.valueAsNumber;if(!Number.isFinite(v)||v<1||v>5){e.target.setAttribute('aria-invalid','true');return;}e.target.removeAttribute('aria-invalid');night.labour=v;sync();emit();});
  $('materialCustom').addEventListener('input',e=>{const v=e.target.valueAsNumber;if(!Number.isFinite(v)||v<0||v>100){e.target.setAttribute('aria-invalid','true');return;}e.target.removeAttribute('aria-invalid');night.material=Math.round(v*100)/10000;sync();emit();});
  document.addEventListener('nh-night',sync);
  sync();
  return box;
}
