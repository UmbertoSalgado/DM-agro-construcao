'use strict';
const $ = s => document.querySelector(s);
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const currency = cents => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const categories = [ ['all','Todos','grid'], ['base','Materiais básicos','brick'],['tools','Ferramentas','tool'],['paint','Tintas e pintura','paint'],['pipes','Hidráulica','pipe'] ];
const products = [
  {id:'cimento',c:'base',name:'Cimento CP II 50 kg',info:'Portland para uso geral',s:'saco',price:4090,alt:'Saco de cimento com faixa verde',keywords:'obra estrutura concreto cal material básico',badge:'MATERIAL BÁSICO'},
  {id:'tijolo',c:'base',name:'Tijolo cerâmico 6 furos',info:'Bloco para alvenaria de vedação',s:'un.',price:149,alt:'Tijolo cerâmico alaranjado com seis furos',keywords:'bloco alvenaria vedação material básico'},
  {id:'argamassa',c:'base',name:'Argamassa ACII 20 kg',info:'Cinza, para assentar revestimentos',s:'saco',price:2990,alt:'Saco de argamassa com faixa vinho',keywords:'cimento revestimento piso assentamento material básico'},
  {id:'furadeira',c:'tools',name:'Furadeira a bateria 12 V',info:'Modelo compacto, sem fio',s:'un.',price:24990,alt:'Furadeira verde e preta a bateria',keywords:'furadeira parafusadeira ferramentas elétrica ferramenta'},
  {id:'tinta',c:'paint',name:'Tinta acrílica fosca 18 L',info:'Branca, para paredes internas',s:'balde',price:21990,alt:'Balde branco de tinta com faixa verde',keywords:'pintura tintas parede acabamento tinta branca'},
  {id:'joelho',c:'pipes',name:'Joelho PVC 90° 25 mm',info:'Conexão soldável',s:'un.',price:299,alt:'Conexão cinza de PVC em formato de cotovelo',keywords:'cano hidráulica tubo conexão cotovelo água encanamento'}
];
const byId = Object.fromEntries(products.map(p=>[p.id,p]));
const categoryName = Object.fromEntries(categories.map(([id,name])=>[id,name]));
const state={cat:'all', query:'', sort:'featured', cart:{}};
const storeKey='dm-varejo-v1-lista';
try { const stored=JSON.parse(localStorage.getItem(storeKey)||'{}'); for(const p of products){const n=stored?.[p.id];if(Number.isInteger(n)&&n>0&&n<=999)state.cart[p.id]=n;} } catch (_) {}
const carousel=$('#products'), dialog=$('#quote');
const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
let noticeTimer, lastTrigger;
function announce(text){ const el=$('#notice'); el.textContent=text; el.classList.add('on'); clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>el.classList.remove('on'),2700); }
function goToCatalog(){ $('#catalogo').focus({preventScroll:true}); $('#catalogo').scrollIntoView({behavior:motion()}); }
function scrollSize(){return (carousel.querySelector('.product')?.getBoundingClientRect().width||0)+8;}
function arrows(){const left=carousel.scrollLeft; $('#prev').disabled=left<2; $('#next').disabled=left+carousel.clientWidth>=carousel.scrollWidth-2;}
function render(){
  let list = products.filter(p=>(state.cat==='all'||p.c===state.cat) && normalize(state.query).split(/\s+/).every(word=>normalize(`${p.name} ${p.info} ${p.keywords}`).includes(word)));
  if(state.sort==='low') list.sort((a,b)=>a.price-b.price);
  if(state.sort==='high') list.sort((a,b)=>b.price-a.price);
  if(state.sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  $('#catalog-title').textContent=state.query?'Resultados da busca':state.cat==='all'?'Materiais de construção':categoryName[state.cat];
  $('#results').textContent=`${list.length} ${list.length===1?'produto':'produtos'}${state.query?` para “${state.query}”`:''}`;
  $('#empty').hidden = !!list.length;
  carousel.innerHTML=list.map((p,i)=>`<article class="product photo-enter" style="animation-delay:${Math.min(i,5)*22}ms"><figure class="product-media"><picture><source srcset="assets/${p.id}-wide.webp"><img src="assets/${p.id}.webp" alt="${p.alt}" width="726" height="433"></picture>${p.badge?`<span class="badge">${p.badge}</span>`:''}</figure><div class="product-body"><small>${categoryName[p.c]}</small><h3>${p.name}</h3><p>${p.info}</p><div class="price"><strong>${currency(p.price)}</strong><span>/ ${p.s}</span></div><button type="button" class="add" data-add="${p.id}" aria-label="Adicionar ${p.name} ao orçamento">${icon('plus')} Orçar</button></div></article>`).join('');
  carousel.scrollTo({left:0,behavior:'instant'}); requestAnimationFrame(arrows);
  document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===state.cat)));
}
function reset(shouldScroll=true){state.cat='all';state.query='';state.sort='featured';$('#query').value='';$('#sort').value='featured';render();if(shouldScroll)goToCatalog();}
function showQuote(button){lastTrigger=button;updateCart();if(!dialog.open)dialog.showModal();}
function setPreview(open){$('#preview').hidden=!open;$('#show-preview').setAttribute('aria-expanded',String(open));$('#copy-note').textContent='';}
function updateCart(){
  try{localStorage.setItem(storeKey,JSON.stringify(state.cart));}catch(_){}
  const lines=products.filter(p=>state.cart[p.id]);
  const count=lines.reduce((sum,p)=>sum+state.cart[p.id],0);
  const total=lines.reduce((sum,p)=>sum+p.price*state.cart[p.id],0);
  document.querySelectorAll('[data-count]').forEach(el=>el.textContent=count);
  document.querySelectorAll('[data-open]').forEach(el=>el.setAttribute('aria-label',`Meu orçamento, ${count} ${count===1?'item':'itens'}`));
  $('#quote-content').innerHTML=lines.length?lines.map(p=>`<div class="line"><img src="assets/${p.id}.webp" alt="" width="64" height="64"><div><strong>${p.name}</strong><p>${currency(p.price)} / ${p.s}</p><div class="line-bottom"><div class="quantity"><button type="button" data-qty="${p.id}" data-delta="-1" aria-label="Diminuir ${p.name}">${icon('minus')}</button><output aria-label="Quantidade de ${p.name}">${state.cart[p.id]}</output><button type="button" data-qty="${p.id}" data-delta="1" aria-label="Aumentar ${p.name}" ${state.cart[p.id]>=999?'disabled':''}>${icon('plus')}</button></div><strong>${currency(p.price*state.cart[p.id])}</strong></div></div></div>`).join(''):'<p>Sua lista está vazia. Use o botão Orçar nos materiais que você quer incluir.</p>';
  $('#quote-total').hidden=!count; $('#subtotal').textContent=currency(total);
  $('#message').value=`Olá! Gostaria de um orçamento para estes materiais:\n${lines.map(p=>`• ${state.cart[p.id]} × ${p.name}`).join('\n')}\n\nMensagem de exemplo, site de amostra.`;
  if(!count)setPreview(false);
}
$('#dept-row').innerHTML=categories.map(([id,name,img])=>`<button class="dept" data-cat="${id}" type="button" aria-pressed="false"><span class="dept-icon">${icon(img)}</span><span>${name}</span></button>`).join('');
$('#dept-row').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;state.cat=b.dataset.cat;state.query='';$('#query').value='';render();goToCatalog();});
$('#search').addEventListener('submit',e=>{e.preventDefault();state.query=$('#query').value.trim();state.cat='all';render();goToCatalog();});
$('#sort').addEventListener('change',()=>{state.sort=$('#sort').value;render();});
$('#prev').addEventListener('click',()=>carousel.scrollBy({left:-scrollSize(),behavior:motion()}));
$('#next').addEventListener('click',()=>carousel.scrollBy({left:scrollSize(),behavior:motion()}));
carousel.addEventListener('scroll',arrows,{passive:true});
window.addEventListener('resize',arrows);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-reset],[data-open],[data-add],[data-qty]');if(!b)return;
  if(b.matches('[data-reset]')){e.preventDefault();reset();return;}
  if(b.matches('[data-open]')){showQuote(b);return;}
  if(b.dataset.add){const id=b.dataset.add;if((state.cart[id]||0)>=999){announce('Limite de 999 unidades por produto nesta amostra.');return;}state.cart[id]=(state.cart[id]||0)+1;updateCart();b.classList.add('added');b.innerHTML=`${icon('check')} Adicionado`;clearTimeout(b.feedbackTimer);b.feedbackTimer=setTimeout(()=>{b.classList.remove('added');b.innerHTML=`${icon('plus')} Orçar`;},1200);announce(`${byId[id].name} adicionado ao orçamento.`);return;}
  const id=b.dataset.qty, delta=b.dataset.delta;
  const next=(state.cart[id]||0)+Number(delta); if(next>999)return;if(next<=0) delete state.cart[id]; else state.cart[id]=next;
  updateCart();(dialog.querySelector(`[data-qty="${id}"][data-delta="${delta}"]:not(:disabled)`)||dialog.querySelector(`[data-qty="${id}"]:not(:disabled)`)||$('#close')).focus({preventScroll:true});
});
$('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{setPreview(false);lastTrigger?.focus({preventScroll:true});});
$('#show-preview').addEventListener('click',()=>setPreview($('#preview').hidden));
$('#copy').addEventListener('click',async()=>{
  const field=$('#message'); let copied=false;
  try{await navigator.clipboard.writeText(field.value);copied=true;}catch(_){field.select();try{copied=document.execCommand('copy');}catch(_){}}
  $('#copy-note').textContent=copied?'Mensagem copiada.':'Selecione o texto e copie manualmente.';
});
render();updateCart();
