import {config,items} from './catalog.js';
import {cents,defaults,itemMap,money,rate,mgmtConfig,mgmtRate,DUTIES,night,nightNote} from './engine.js';
import {mountNight} from './night-ui.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes=['二判 · 連工包料','二判 · 淨安裝','三判 · 連工包料','三判 · 淨安裝'];
const labels={site:'工地類型',payment:'收款期',risk:'壞帳風險',profit:'公司利潤',loading:'上料',protection:'保護',cleaning:'清場',caulk:'唧膠',touchup:'細油執色'};
const groups=[['site'],['payment','risk','profit'],['loading','protection','cleaning','caulk','touchup']];
const groupTitles=['工地','收款及利潤','工地附加費'];
const perPage=10;
let selected=items[0], mode=0, settings={...defaults}, lines=[], pageNo=1, filtered=items, timer, fuzzy=false, tradeKey='all', searchFrame=0;

const norm=s=>String(s??'').normalize('NFKC').toLowerCase();
const SIMP={门:'門',柜:'櫃',橱:'櫥',灯:'燈',电:'電',铺:'鋪',砖:'磚',顶:'頂',龙:'龍',层:'層',装:'裝',饰:'飾',纸:'紙',开:'開',关:'關',线:'線',质:'質',锁:'鎖',钉:'釘',铝:'鋁',钢:'鋼',设:'設',价:'價',费:'費',单:'單',条:'條',厨:'廚',厕:'廁',边:'邊',气:'氣',热:'熱',风:'風',内:'內',无:'無',过:'過',后:'後',实:'實',涂:'塗',帘:'簾',镜:'鏡',栏:'欄',杆:'桿',阳:'陽',点:'點',个:'個',张:'張',块:'塊',项:'項',组:'組',处:'處',间:'間',发:'發',会:'會',时:'時',级:'級',带:'帶',钻:'鑽',补:'補',换:'換',维:'維',护:'護',画:'畫',号:'號'};
const toTrad=s=>s.replace(/[\u4e00-\u9fff]/g,c=>SIMP[c]||c);
const GROUPS=[['趟門','拉門','推拉門','滑門'],['假天花','平頂','天花','石膏板天花','級位天花','造型天花'],['窗台','窗台櫃','飄窗','窗邊','窗台板'],['衣櫃','衣櫥','衣帽間','掛衣'],['鞋櫃','玄關','入門櫃'],['地磚','地板磚','鋪地磚','貼地磚'],['牆磚','貼牆磚','鋪牆磚'],['批灰','批盪','補灰','批嗱'],['油漆','髹油','落油','乳膠漆','掃油','噴油'],['清拆','打拆','拆除','打爛','拆卸'],['水喉','來去水','去水','冷熱水','喉管'],['電掣','插座','燈掣','電制','電線','電工'],['冷氣','冷氣機','分體機','窗口機'],['燈槽','燈帶','間接燈'],['門鎖','執手鎖','電子鎖'],['廚櫃','櫥櫃','廚房櫃'],['書枱','書桌','工作枱','電腦枱'],['地台','榻榻米','地台床'],['封窗','封牆','封門洞','封洞','封門'],['包喉','包封','喉管包封','包樑','包柱'],['日薪','日工','師傅日薪','散工','按日計'],['木地板','實木地板','複合木地板','地板'],['防水','滲漏','漏水','閉水'],['玻璃','玻璃門','鏡面'],['傢俬','家具','家私'],['層板','層架','隔板','格架','書架','書櫃'],['腳線','踢腳線','地腳線'],['門鉸','鉸鏈','門轉'],['閉門器','閂門器','門頂'],['貓眼','防盜眼','門眼'],['師傅','裝修佬','工人'],['補洞','補窿','補牆','修牆'],['電視','電視櫃','電視牆','電視背板'],['商舖','鋪頭','店舖','舖頭','商店'],['招牌','廣告牌','燈箱','字牌'],['圍街板','圍板','工程圍封','行人路圍封']].map(g=>g.map(norm));
const TRADES=[['all','全部'],['wood','木工'],['mason','泥水'],['elec','水電'],['paint','油漆'],['demo','拆卸清運'],['glass','玻璃鋁窗'],['other','其他']];
const TRADE_BY_CAT={A:'demo',B:'mason',C:'wood',D:'wood',E:'wood',F:'wood',G:'wood',H:'wood',I:'wood',J:'wood',K:'other',L:'glass',M:'paint',N:'paint',O:'paint',P:'other',Q:'glass',R:'elec',S:'elec',T:'elec',U:'elec',V:'glass',W:'other',X:'paint'};
const TRADE_BY_ID={C01:'mason',C02:'mason',G07:'glass',G08:'other',G09:'mason',G10:'mason',G11:'mason',G15:'mason',G17:'mason',O04:'wood',O05:'mason',O06:'other',P12:'wood',P13:'wood',P14:'wood',P15:'wood',P16:'wood',K02:'wood'};
const TRADE_TAGS={wood:'木工 木器 木匠 裝修',mason:'泥水 水泥',elec:'水電 水喉 電工',paint:'油漆 髹油',demo:'打拆 清拆 清運',glass:'玻璃 鋁窗 窗簾',other:'雜項'};
const tradeOf=i=>TRADE_BY_ID[i[1]]||TRADE_BY_CAT[i[1][0]]||'other';
const idNorm=id=>norm(id).replace(/^([a-z])0+(\d)/,'$1$2');
const index=items.map((item,order)=>{const trade=tradeOf(item);return {item,order,trade,id:norm(item[1]),idn:idNorm(item[1]),name:norm(item[2]),alias:norm(item[11]),cat:norm(item[0]),scope:norm(item[4]),tags:norm(TRADE_TAGS[trade])};});
const tradeCount=Object.fromEntries(TRADES.map(([k])=>[k,k==='all'?index.length:index.filter(r=>r.trade===k).length]));
const expand=w=>{const out=new Map([[w,1]]);for(const g of GROUPS){if(g.some(t=>t===w||(w.length>=2&&(t.startsWith(w)||(w.startsWith(t)&&t.length>=2)))))for(const t of g)if(!out.has(t))out.set(t,.7);}return [...out];};
function fieldScore(r,v){
  let s=0;
  if(r.id===v||r.idn===v)s=100;else if((r.id.startsWith(v)||r.idn.startsWith(v))&&/^[a-z]\d*$/.test(v))s=85;
  const n=r.name.indexOf(v);if(n>=0)s=Math.max(s,n===0?72:62-Math.min(n,24)*.5);
  if(r.alias&&r.alias.includes(v))s=Math.max(s,52);
  if(r.cat.includes(v))s=Math.max(s,30);
  if(r.tags.includes(v))s=Math.max(s,24);
  if(r.scope.includes(v))s=Math.max(s,16);
  return s;
}
function search(words,whole){
  const exp=words.map(expand),hits=[];
  for(const r of index){
    if(tradeKey!=='all'&&r.trade!==tradeKey)continue;
    let total=0,ok=true;
    for(const variants of exp){let best=0;for(const [v,wt] of variants){const s=fieldScore(r,v)*wt;if(s>best)best=s;}if(!best){ok=false;break;}total+=best;}
    if(!ok)continue;
    if(words.length>1&&r.name.includes(whole))total+=30;
    if(r.item[1][0]==='A'&&!/拆|清|打|爛|運|斗|垃圾/.test(whole))total*=.55;
    hits.push([total,r]);
  }
  return hits.sort((a,b)=>b[0]-a[0]||a[1].order-b[1].order).map(h=>h[1].item);
}
function fuzzySearch(words){
  const hits=[];
  for(const r of index){
    if(tradeKey!=='all'&&r.trade!==tradeKey)continue;
    const hay=r.name+r.alias+r.cat+r.scope;let total=0,ok=true;
    for(const w of words){const chars=[...new Set([...w])];if(chars.length<2||!chars.every(c=>hay.includes(c))){ok=false;break;}total+=chars.filter(c=>r.name.includes(c)).length/chars.length*10+1;}
    if(ok)hits.push([total,r]);
  }
  return hits.sort((a,b)=>b[0]-a[0]||a[1].order-b[1].order).map(h=>h[1].item);
}
let queryWords=[];
function markText(text,words){
  const raw=String(text??'');if(!words.length)return esc(raw);
  const low=norm(raw);if(low.length!==raw.length)return esc(raw);
  const mask=new Array(raw.length).fill(false);
  for(const w of words){if(!w)continue;let p=low.indexOf(w);while(p>=0){for(let k=p;k<p+w.length;k++)mask[k]=true;p=low.indexOf(w,p+w.length);}}
  let out='',open=false;
  for(let k=0;k<raw.length;k++){if(mask[k]&&!open){out+='<mark>';open=true;}if(!mask[k]&&open){out+='</mark>';open=false;}out+=esc(raw[k]);}
  return out+(open?'</mark>':'');
}
const extraStyle=document.createElement('style');
extraStyle.textContent='.search-tools{margin-top:8px}.trade-chips{display:flex;flex-wrap:wrap;gap:6px}.trade-chips button{min-height:34px;padding:3px 11px;border:1px solid #c7d2d6;border-radius:999px;background:#fff;color:var(--blue,#27445c);font-size:var(--xs,.75rem);font-weight:700;cursor:pointer}.trade-chips button small{font-weight:500;opacity:.7;margin-left:3px}.trade-chips button[aria-pressed=true]{background:var(--blue,#27445c);border-color:var(--blue,#27445c);color:#fff}#items mark{background:#ffe8a3;color:inherit;border-radius:2px;padding:0 1px}.item-cat{color:var(--muted,#4e5d68)}'
 +'.mgmt-quick{margin:12px 0;padding:10px 12px;border:1px solid #d6ddd9;border-radius:8px;background:#f7f9f8}.mgmt-quick[hidden]{display:none}.mgmt-quick label{display:flex;flex-direction:column;gap:5px;font-size:var(--sm,.875rem);font-weight:700;color:var(--ink,#172b3d)}.mgmt-quick select,.mgmt-quick input,.mgmt-custom input{box-sizing:border-box;width:100%;min-height:42px;padding:6px 9px;border:1px solid #c5cfcd;border-radius:6px;background:#fff;font:inherit;color:var(--ink,#172b3d)}.mgmt-quick .mgmt-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mgmt-quick .mgmt-row label[hidden]{display:none}.mgmt-note{margin:8px 0 0;font-size:var(--xs,.75rem);color:var(--muted,#4e5d68)}.mgmt-custom{display:flex;flex-direction:column;gap:5px;margin-top:10px;font-size:var(--sm,.875rem);font-weight:700}'
 +'.duty-box{margin:12px 0;border:1px solid #d6ddd9;border-radius:8px;background:#fff}.duty-box summary{cursor:pointer;padding:10px 12px;font-weight:700;font-size:var(--sm,.875rem);color:var(--blue,#27445c)}.duty-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 12px 12px}.duty-grid h4{margin:0 0 6px;font-size:var(--sm,.875rem)}.duty-grid ul{margin:0;padding-left:18px;font-size:var(--xs,.75rem);line-height:1.6;color:var(--muted,#4e5d68)}@media(max-width:720px){.duty-grid,.mgmt-quick .mgmt-row{grid-template-columns:1fr}}';
document.head.append(extraStyle);
const tools=document.createElement('div');tools.className='search-tools';
tools.innerHTML=`<div class="trade-chips" role="group" aria-label="按工種篩選">${TRADES.map(([k,label])=>`<button type="button" data-trade="${k}" aria-pressed="${k==='all'}">${label}<small>${tradeCount[k]}</small></button>`).join('')}</div>`;
$('search').closest('label').after(tools);

const cost=(item,m)=>rate(item,m>>1,m%2,settings);
const amount=(q,r)=>cents(q*r);
const validQty=input=>input.value!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber);
const priceFormat=n=>`HK$ ${money(n)}`;
const settingText=(key,label,value)=>key==='site'?`<span>${esc(label)}</span><small>×${value}</small>`:
  key==='payment'?`<span>${esc(label)}</span><small>${value?(value*100).toFixed(2)+'%':'0%'}</small>`:esc(label);

$('modes').innerHTML=modes.map((m,i)=>`<button type="button" data-mode="${i}" aria-pressed="${i===mode}">${m}</button>`).join('');
$('option-groups').innerHTML=groups.map((keys,i)=>`<div class="settings-group"><h3>${groupTitles[i]}</h3>${keys.map(key=>{
  const {options}=config[key];
  return `<fieldset class="option-field"><legend>${labels[key]}</legend><div class="choice-grid ${key==='site'?'sites':''}" data-setting-group="${key}">${options.map(([label,value],n)=>`<button type="button" data-setting="${key}" data-value="${n}" aria-pressed="${settings[key]===n}">${settingText(key,label,value)}</button>`).join('')}</div></fieldset>`;
}).join('')}</div>`).join('');

const dutyMarkup=open=>`<details class="duty-box" ${open?'open':''}><summary>二判／三判責任</summary><div class="duty-grid">${['二判','三判'].map(k=>`<div><h4>${esc(DUTIES.internal[k].title)}</h4><ul>${DUTIES.internal[k].items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div></details>`;
$('option-groups').insertAdjacentHTML('beforeend',`<div class="settings-group"><h3>三判管理及風險</h3><fieldset class="option-field"><legend>${esc(mgmtConfig.label)}（只加落三判單價，二判不加）</legend><div class="choice-grid" data-setting-group="mgmt">${mgmtConfig.options.map(([label],n)=>`<button type="button" data-setting="mgmt" data-value="${n}" aria-pressed="${settings.mgmt===n}">${esc(label)}</button>`).join('')}</div><label class="mgmt-custom">自訂百分比（0–100%）<input id="mgmt-custom-input" type="number" inputmode="decimal" min="0" max="100" step="0.5" placeholder="例如 12.5"></label></fieldset>${dutyMarkup(true)}</div>`);
const quick=document.createElement('div');quick.className='mgmt-quick';quick.id='mgmt-quick';quick.hidden=true;
quick.innerHTML=`<div class="mgmt-row"><label>${esc(mgmtConfig.label)}<select id="mgmt-select">${mgmtConfig.options.map(([label],n)=>`<option value="${n}">${esc(label)}</option>`).join('')}<option value="custom">自訂…</option></select></label><label id="mgmt-quick-wrap" hidden>自訂 %<input id="mgmt-quick-custom" type="number" inputmode="decimal" min="0" max="100" step="0.5"></label></div><p class="mgmt-note" id="mgmt-note"></p>`;
document.querySelector('#editor .mode-block').after(quick);
quick.insertAdjacentHTML('afterend',dutyMarkup(false));
mountNight(quick,'before');
const pctText=r=>`${+(r*100).toFixed(2)}%`;
function syncMgmtControls(){
  const custom=settings.mgmtCustom!=null;
  quick.hidden=mode<2;
  $('mgmt-select').value=custom?'custom':String(settings.mgmt);
  $('mgmt-quick-wrap').hidden=!custom;
  for(const input of [$('mgmt-quick-custom'),$('mgmt-custom-input')])if(document.activeElement!==input)input.value=custom?+(settings.mgmtCustom*100).toFixed(2):'';
  $('mgmt-note').textContent=`三判單價已另加公司管理及風險 ${pctText(mgmtRate(settings))}；二判單價不加。`;
  document.querySelectorAll('[data-setting="mgmt"]').forEach(b=>b.setAttribute('aria-pressed',String(!custom&&settings.mgmt===Number(b.dataset.value))));
}
function setMgmtCustomFrom(input){
  const v=input.valueAsNumber;
  if(input.value===''||!Number.isFinite(v)||v<0||v>100){input.setAttribute('aria-invalid','true');return;}
  input.removeAttribute('aria-invalid');settings.mgmtCustom=Math.round(v*100)/10000;syncSettings();
}
$('mgmt-select').addEventListener('change',e=>{
  if(e.target.value==='custom')settings.mgmtCustom=mgmtRate(settings);
  else{settings.mgmtCustom=null;settings.mgmt=Number(e.target.value);}
  syncSettings();
});
$('mgmt-quick-custom').addEventListener('input',e=>setMgmtCustomFrom(e.target));
$('mgmt-custom-input').addEventListener('input',e=>setMgmtCustomFrom(e.target));

function switchView(view,moveFocus=false){
  const isSettings=view==='settings';
  $('calculator').hidden=isSettings;$('settings').hidden=!isSettings;
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  if(moveFocus){
    $('show-calculator').scrollIntoView({block:'start'});
    $('show-calculator').focus({preventScroll:true});
  }
}
function filter(){
  const term=toTrad(norm($('search').value)).trim();
  const words=term.split(/\s+/).filter(Boolean);
  queryWords=[...new Set(words.flatMap(w=>expand(w).map(x=>x[0])))];fuzzy=false;
  if(!words.length)filtered=tradeKey==='all'?items:index.filter(r=>r.trade===tradeKey).map(r=>r.item);
  else{filtered=search(words,words.join(' '));if(!filtered.length){filtered=fuzzySearch(words);fuzzy=filtered.length>0;}}
  pageNo=1;renderItems();
}
function scheduleFilter(){cancelAnimationFrame(searchFrame);searchFrame=requestAnimationFrame(filter);}
function renderItems(){
  const pages=Math.max(1,Math.ceil(filtered.length/perPage)),start=(pageNo-1)*perPage;
  const rows=filtered.slice(start,start+perPage);
  $('item-count').textContent=filtered.length?`${filtered.length} 個項目 · ${start+1}–${start+rows.length}${fuzzy?' · 近似結果':''}`:'0 個項目';
  $('items').innerHTML=rows.length?rows.map(i=>`<button type="button" class="item" data-item="${esc(i[1])}" aria-pressed="${selected===i}"><span class="code">${markText(i[1],queryWords)}</span><span class="item-text"><strong>${markText(i[2],queryWords)}</strong><small>${esc(i[3])} <span class="item-cat">· ${esc(i[0])}</span></small></span><span class="item-price">${priceFormat(cost(i,mode))}</span></button>`).join(''):
    '<p class="empty">搵唔到工程項目。試下用工程編號、工種（例如木工、趟門、假天花）或者其他關鍵字。</p>';
  $('pager').innerHTML=pages>1?`<button type="button" class="button secondary" data-page="-1" ${pageNo===1?'disabled':''}>上一頁</button><span>第 ${pageNo}／${pages} 頁</span><button type="button" class="button secondary" data-page="1" ${pageNo===pages?'disabled':''}>下一頁</button>`:'';
}
function updateEditor(){
  const q=$('qty'),valid=validQty(q),price=cost(selected,mode),invalid=!valid&&(q.value!==''||q.validity.badInput);
  $('selected-name').textContent=`${selected[1]} · ${selected[2]}`;
  $('rate').textContent=`${priceFormat(price)} / ${selected[3]}`;
  $('unit').textContent=selected[3];
  $('preview-total').value=valid?money(amount(q.valueAsNumber,price)):'不適用';
  $('scope').textContent=selected[4]||'';$('scope').hidden=!selected[4];
  $('warning').hidden=selected[5]!=='C';$('qty-error').hidden=!invalid;
  if(invalid)q.setAttribute('aria-invalid','true');else q.removeAttribute('aria-invalid');
  $('add').disabled=!valid||q.valueAsNumber<=0;
  syncMgmtControls();
}
const keyOf=(id,m)=>`${id}:${m}`;
function lineMarkup(l){
  const i=itemMap.get(l.id),key=keyOf(l.id,l.mode),r=cost(i,l.mode);
  return `<article class="line" data-line="${key}"><div class="line-head"><div><h3><span class="code">${esc(l.id)}</span> ${esc(i[2])}</h3><p>${modes[l.mode]} · <span data-line-rate>${priceFormat(r)}</span> / ${esc(i[3])}</p></div><button type="button" class="remove" data-remove="${key}" aria-label="移除 ${esc(l.id)} ${esc(modes[l.mode])}">移除</button></div><div class="line-tail"><label>數量 <input type="number" inputmode="decimal" min="0" max="10000000" step="any" data-quantity="${key}" aria-label="${esc(l.id)} ${esc(modes[l.mode])} 數量" value="${esc(l.invalidValue??l.qty)}"></label><strong data-line-total>${priceFormat(amount(l.qty,r))}</strong></div></article>`;
}
function renderQuote(){
  $('quote-lines').innerHTML=lines.length?lines.map(lineMarkup).join(''):'<p class="empty">未有工程項目。撳「加入報價合計」就可以開始。</p>';
  updateQuote();
}
function updateQuote(){
  let total=0, invalid=false;
  for(const l of lines){
    const el=document.querySelector(`[data-line="${keyOf(l.id,l.mode)}"]`),r=cost(itemMap.get(l.id),l.mode);
    const input=el.querySelector('input'),ok=validQty(input);
    el.querySelector('[data-line-rate]').textContent=priceFormat(r);
    el.querySelector('[data-line-total]').textContent=ok?priceFormat(amount(l.qty,r)):'請輸入有效數量';
    if(ok){input.removeAttribute('aria-invalid');total+=amount(l.qty,r);}
    else{input.setAttribute('aria-invalid','true');invalid=true;}
  }
  $('quote-count').textContent=`${lines.length} 項工程`;
  $('quote-total').textContent=invalid?'請核對數量':priceFormat(cents(total));
}
function status(message){
  clearTimeout(timer);$('add-status').hidden=false;$('add-status').textContent=message;
  timer=setTimeout(()=>$('add-status').hidden=true,3400);
}
function add(){
  const q=$('qty');
  if(!validQty(q)||q.valueAsNumber<=0)return;
  const line=lines.find(l=>l.id===selected[1]&&l.mode===mode);
  if(line){
    if(line.invalidValue!=null){status('請先更正報價清單內呢項工程嘅數量。');return;}
    if(line.qty+q.valueAsNumber>10000000){status('合計數量已達上限。');return;}
    line.qty=Number((line.qty+q.valueAsNumber).toPrecision(15));
  }else lines.push({id:selected[1],mode,qty:q.valueAsNumber});
  renderQuote();status(`已加入 ${selected[1]} · 共 ${lines.length} 項工程`);
}
function syncSettings(){
  document.querySelectorAll('[data-setting]').forEach(b=>b.setAttribute('aria-pressed',String(settings[b.dataset.setting]===Number(b.dataset.value))));
  renderItems();updateEditor();updateQuote();
}
$('search').addEventListener('input',scheduleFilter);
$('search').addEventListener('search',filter);
$('search').addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();$('items').querySelector('[data-item]')?.click();}
  if(e.key==='ArrowDown'){e.preventDefault();$('items').querySelector('[data-item]')?.focus();}
  if(e.key==='Escape'&&$('search').value){$('search').value='';filter();}
});
$('items').addEventListener('keydown',e=>{
  const list=[...$('items').querySelectorAll('[data-item]')],at=list.indexOf(document.activeElement);
  if(at<0)return;
  if(e.key==='ArrowDown'){e.preventDefault();list[Math.min(at+1,list.length-1)].focus();}
  if(e.key==='ArrowUp'){e.preventDefault();if(at===0)$('search').focus();else list[at-1].focus();}
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&!$('calculator').hidden&&$('calculator').offsetParent!==null){e.preventDefault();$('search').focus();}
});
tools.addEventListener('click',e=>{
  const b=e.target.closest('[data-trade]');if(!b)return;
  tradeKey=b.dataset.trade;
  tools.querySelectorAll('[data-trade]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  filter();
});
document.addEventListener('nh-night',()=>syncSettings());
$('qty').addEventListener('input',updateEditor);
$('add').onclick=add;
$('back').onclick=()=>switchView('calculator',true);
$('reset-settings').onclick=()=>{settings={...defaults};syncSettings();};
$('quote-lines').addEventListener('input',e=>{
  const input=e.target.closest('[data-quantity]');
  if(!input)return;
  const line=lines.find(l=>keyOf(l.id,l.mode)===input.dataset.quantity);
  if(line){
    if(validQty(input)){line.qty=input.valueAsNumber;delete line.invalidValue;}
    else line.invalidValue=input.value;
  }
  updateQuote();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.view)switchView(b.dataset.view);
  if(b.dataset.page){
    pageNo+=Number(b.dataset.page);renderItems();
    (document.querySelector(`[data-page="${b.dataset.page}"]:enabled`)||$('search')).focus({preventScroll:true});
  }
  if(b.dataset.item){
    selected=itemMap.get(b.dataset.item);
    document.querySelectorAll('[data-item]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.item===selected[1])));
    updateEditor();
    if(matchMedia('(max-width: 720px)').matches){
      $('editor').scrollIntoView({block:'start'});
      $('editor').focus({preventScroll:true});
    }
  }
  if(b.dataset.mode!=null){
    mode=Number(b.dataset.mode);
    document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
    document.querySelectorAll('[data-item]').forEach(btn=>btn.querySelector('.item-price').textContent=priceFormat(cost(itemMap.get(btn.dataset.item),mode)));
    updateEditor();
  }
  if(b.dataset.setting){
    if(b.dataset.setting==='mgmt')settings.mgmtCustom=null;
    settings[b.dataset.setting]=Number(b.dataset.value);syncSettings();
  }
  if(b.dataset.remove){
    lines=lines.filter(l=>keyOf(l.id,l.mode)!==b.dataset.remove);
    renderQuote();
    const next=$('quote-lines').querySelector('button');
    if(next)next.focus({preventScroll:true});else $('add').focus({preventScroll:true});
  }
});
filter();updateEditor();renderQuote();

export function clientLines(){
  if(lines.some(l=>l.invalidValue!=null))throw Error('請更正工程數量');
  return lines.filter(l=>l.qty>0).map(l=>{const i=itemMap.get(l.id);return {name:i[2],unit:i[3],qty:l.qty,price:cost(i,l.mode),tier:l.mode>>1?'三判':'二判',note:(l.mode%2?'淨安裝':'連工包料')+(night.on?'；凌晨夜工':'')+(i[4]?'；'+i[4]:'')};});
}
