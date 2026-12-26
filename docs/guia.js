(()=>{
'use strict';
const $$=(s,b=document)=>Array.from(b.querySelectorAll(s)), $=s=>document.querySelector(s);
const pages=$$('article'),drawer=$('#rail'),openMenu=$('#menu'),shade=$('#shade'),mobile=matchMedia('(max-width:940px)'),dlg=$('#search'),query=$('#query'),hits=$('#hits'),hint=$('#hint'),root=$('#leitura');
let page=pages[0],ticket=0,printing=[],lastHit=null;
function menu(on){
  on=on&&mobile.matches;
  drawer.classList.toggle('open',on);shade.hidden=!on;
  openMenu.setAttribute('aria-expanded',String(on));
  for(let el of [root,$('header'),$('#back')])el.inert=on;
  if(on)$('#close-nav').focus();else if(mobile.matches)openMenu.focus({preventScroll:true});
}
openMenu.onclick=()=>menu(true);$('#close-nav').onclick=shade.onclick=()=>menu(false);
mobile.addEventListener('change',()=>{if(drawer.classList.contains('open'))menu(false);});
function widths(){
  for(const pane of $$('.frame',page)){
    const scroll=pane.firstElementChild;
    pane.classList.toggle('wide',scroll.scrollWidth>scroll.clientWidth+2);
    scroll.tabIndex=scroll.scrollWidth>scroll.clientWidth+2?0:-1;
    pane.removeAttribute('tabindex');
  }
}
function reading(){
  if(ticket)return;
  ticket=requestAnimationFrame(()=>{
    ticket=0;
    $('#back').hidden=(scrollY<480);
    const whole=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    $('#progress').style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/whole))+')';
  });
}
function state(){
  const b=page.querySelector('.toggle');
  b.textContent=page.querySelector('details[open]')?'Recolher seções':'Expandir seções';
  widths();reading();
}
function route(fromClick=false){
  const dest=document.getElementById(location.hash.slice(1))||pages[0];
  const next=dest.closest('article')||pages[0];
  page=next;
  pages.forEach(a=>a.hidden=a!==page);
  for(const a of $$('nav a',drawer)){
    if(a.hash==='#'+page.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  }

  document.title='Dobra de Casa | '+page.dataset.name;
  let d=dest;
  while(d&&d!==page){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}
  if(lastHit)lastHit.classList.remove('focused');
  state();
  if(dest!==page){
    if(dest.classList.contains('block')||dest.tagName==='TR'){
      lastHit=dest;dest.classList.add('focused');
    }
    if(fromClick){dest.tabIndex=-1;dest.focus({preventScroll:true})}
    dest.scrollIntoView({block:'start'});
  }else{
    if(fromClick)page.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  if(!mobile.matches){
    const active=drawer.querySelector('[aria-current="page"]');
    const r=active.getBoundingClientRect(),bounds=drawer.getBoundingClientRect();
    if(r.bottom>bounds.bottom||r.top<bounds.top)drawer.scrollTop+=r.top-bounds.top-100;
  }
}
function go(hash){
  if(drawer.classList.contains('open'))menu(false);
  if(dlg.open)dlg.close();
  if($('#dashboard').open)$('#dashboard').close();
  if(hash==='#leitura')hash='#'+page.id;
  if(location.hash===hash)route(true);else location.hash=hash;
}
document.addEventListener('click',ev=>{
  const link=ev.target.closest('a[href^="#"]');
  if(!link||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button)return;
  ev.preventDefault();go(link.hash)
});
window.addEventListener('hashchange',()=>route(true));
window.addEventListener('resize',()=>{widths();reading()});
window.addEventListener('scroll',reading,{passive:true});
for(const a of pages){
  const select=a.querySelector('select');
  select.onchange=()=>{if(select.value)go(select.value);select.selectedIndex=0};
  a.querySelector('.toggle').onclick=()=>{
    const on=!a.querySelector('details[open]');
    for(const el of $$('details',a))el.open=on;
    state()
  };
  a.addEventListener('toggle',()=>{if(a===page)state()},{capture:true});
}
$('#back').onclick=()=>{go('#'+page.id)};
$('#print').onclick=()=>print();
addEventListener('beforeprint',()=>{printing=$$('details:not([open])',page);printing.forEach(el=>el.open=true)});
addEventListener('afterprint',()=>{printing.forEach(el=>el.open=false);printing=[]});
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
function row(el){return [...el.cells].map(c=>c.textContent.trim()).join('   ')}
const entries=[];
for(const a of pages){
  const name=a.dataset.name;
  function add(id,s,score){
    const text=s.trim().replace(/\s+/g,' ');
    if(text)entries.push({name,id,text,full:plain(text),score})
  }
  add(a.id,name,5);
  for(const b of $$('.block,details.section',a)){
    if(b.classList.contains('section')){add(b.id,b.querySelector('h2,h3').textContent,3);continue}
    if(b.querySelector('table')){for(const tr of $$('tr',b))add(tr.id,row(tr),2);continue}
    if(!b.querySelector('.cards'))add(b.id,b.textContent,1)
  }
}
function display(){
  const q=plain(query.value.trim()).replace(/\s+/g,' '),words=q.split(' ').filter(Boolean);
  hits.replaceChildren();
  if(!q){
    hint.textContent='Escolha um capítulo ou digite uma palavra.';
    pages.forEach((p,i)=>{const a=document.createElement('a');a.href='#'+p.id;a.textContent=(i?String(i).padStart(2,'0')+'  ': '')+p.dataset.name;hits.append(a)});
    return;
  }
  const match=entries.filter(x=>words.every(w=>x.full.includes(w))).sort((a,b)=>b.score-a.score);
  hint.textContent=match.length?(match.length+(match.length===1?' resultado':' resultados')+(match.length>70?' — exibindo os 70 primeiros':'')):'Nenhum resultado. Tente outro termo.';
  for(const item of match.slice(0,70)){
    const a=document.createElement('a'),b=document.createElement('b'),p=document.createElement('p');
    b.textContent=item.name;a.href='#'+item.id;
    const w=item.full.includes(q)?q:words[0],pos=item.full.indexOf(w),start=Math.max(0,pos-58),end=pos+w.length;
    const mark=document.createElement('mark');mark.textContent=item.text.slice(pos,end);
    p.append((start?'…':'')+item.text.slice(start,pos),mark,item.text.slice(end,end+95)+(end+95<item.text.length?'…':''));
    a.append(b,p);hits.append(a);
  }
  hits.scrollTop=0
}
function show(){
  if(drawer.classList.contains('open'))menu(false);
  dlg.showModal();query.focus();query.select();display()
}
$('#find').onclick=show;$('#close-search').onclick=()=>dlg.close();query.oninput=display;
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)dlg.close()}});
dlg.addEventListener('keydown',e=>{
  const items=$$('a',hits),i=items.indexOf(document.activeElement);
  if(e.key==='Enter'&&e.target===query&&items.length){e.preventDefault();go(items[0].hash)}
  if(e.key==='ArrowDown'&&items.length){e.preventDefault();items[Math.min(i+1,items.length-1)].focus()}
  if(e.key==='ArrowUp'&&i>=0){e.preventDefault();(items[i-1]||query).focus()}
});
document.addEventListener('keydown',e=>{
 if(closeView||dlg.open||$('#dashboard').open||e.target.matches('textarea,input,select'))return;
 if(e.key==='Escape'&&drawer.classList.contains('open'))menu(false);
 if((e.key==='/'&&!e.ctrlKey&&!e.metaKey)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();show()}
});
if('scrollRestoration' in history)history.scrollRestoration='manual';

const panels=$('#dashboard');
$('#panels').onclick=()=>panels.showModal();
$('#close-panels').onclick=()=>panels.close();
panels.addEventListener('click',e=>{
 if(e.target!==panels)return;
 const r=panels.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panels.close()
});
for(const frame of $$('.visor iframe')){
 let observer;
 function watch(){
   if(!frame.contentDocument)return;
   const inner=frame.contentDocument.querySelector('main.widget');
   if(!inner)return;
   const fit=()=>{
    if(!frame.offsetWidth)return;
    const h=Math.ceil(inner.getBoundingClientRect().height)+4;
    if(h>20&&h!==parseInt(frame.height)){frame.height=h;reading()}
   };
   if(observer)observer.disconnect();
   observer=new ResizeObserver(fit);
   observer.observe(inner);
   fit()
 }
 frame.addEventListener('load',watch);
 watch()
}
$('#copyquote').onclick=async function(){
 const source=$('#capitulo-04-b37 blockquote');
 try{
  await navigator.clipboard.writeText(source.innerText.trim());
  this.textContent='Texto copiado';
 }catch{
  const r=document.createRange();
  r.selectNodeContents(source);
  window.getSelection().removeAllRanges();window.getSelection().addRange(r);
  this.textContent='Texto selecionado para copiar';
 }
 setTimeout(()=>this.textContent='Copiar pedido de cotação',2700)
};
function recall(key){
 try{return JSON.parse(localStorage.getItem('dobra-de-casa:estudo:v1:'+key))}catch{return null}
}
function save(key,value){
 try{localStorage.setItem('dobra-de-casa:estudo:v1:'+key,JSON.stringify(value));return true}catch{return false}
}
for(const check of $$('.task input')){
 const val=recall(check.id);
 if(typeof val==='boolean')check.checked=val;
 check.onchange=()=>{
 if(!save(check.id,check.checked))$('.check-note').textContent='O navegador bloqueou o armazenamento. Imprima o capítulo para preservar as marcas.'
 }
}
for(const book of $$('[data-book]')){
 const id=book.dataset.book,measured=book.dataset.mode==='medir';
 const table=book.querySelector('table'),body=table.tBodies[0];
 const fields=[...table.tHead.rows[0].cells].map(x=>x.innerText||x.textContent);
 const actions=book.querySelector('.bar-links'),out=book.querySelector('output');
 const prev=recall(id),saved=Array.isArray(prev)?prev:[];
 function status(msg,warn=false){out.classList.toggle('warn',warn);out.textContent=msg}
 function action(caption,run,where=actions){
  const btn=document.createElement('button');
  btn.type='button';btn.textContent=caption;btn.onclick=run;where.append(btn);return btn
 }
 function items(){return $$('tr.entry',body).map(tr=>$$('textarea',tr).map(el=>el.value))}
 function persist(){
  if(save(id,items()))status('Salvo neste navegador.');
  else status('Não foi possível salvar neste navegador. Exporte o CSV antes de sair.',true)
 }
 function editor(cell,label,value){
  cell.replaceChildren();
  const inp=document.createElement('textarea'),printed=document.createElement('span');
  printed.className='visually-printed';
  inp.rows=2;inp.placeholder=measured?'A medir':label;inp.setAttribute('aria-label',label);inp.maxLength=1400;
  inp.value=typeof value==='string'?value:'';
  printed.textContent=inp.value||'—';
  inp.oninput=()=>{printed.textContent=inp.value||'—';persist()};
  cell.append(inp,printed)
 }
 function addRow(record=[],focus=false){
  const r=body.insertRow();
  r.className='entry';
  fields.forEach((n,i)=>editor(r.insertCell(),n,record[i]));
  const del=action('Remover linha',()=>{
    if($$('textarea',r).some(el=>el.value.trim())&&del.textContent!=='Confirmar remoção'){
      del.textContent='Confirmar remoção';
      setTimeout(()=>del.textContent='Remover linha',4500);return
    }
    r.remove();persist();widths()
  },r.cells[0]);del.dataset.delete='';
  if(focus){r.cells[0].querySelector('textarea').focus();widths()}
 }
 if(measured){
  [...body.rows].forEach((r,i)=>{
   r.classList.add('entry');
   editor(r.cells[r.cells.length-1],r.cells[0].textContent+' · '+fields[fields.length-1],saved[i]?.[0]);
  })
 }else{
   saved.filter(Array.isArray).forEach(x=>addRow(x));
   action(id==='cotacoes'?'Adicionar cotação':'Adicionar registro',()=>addRow([],true))
 }
 action('Exportar CSV',()=>{
  const csv=v=>{
   let x=String(v).trim();
   if(/^[=+\-@\t\r]/.test(x))x="'"+x;
   return '"'+x.replace(/"/g,'""')+'"'
  };
  const rows=[...table.rows].map(r=>[...r.cells].map(c=>{
    const area=c.querySelector('textarea');
    return csv(area?(area.value||(measured?'A medir':'')):c.textContent);
  }).join(';'));
  const file=new Blob(['\uFEFF'+rows.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  const url=URL.createObjectURL(file);
  a.href=url;a.download='Dobra-de-Casa_'+id+'_'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),20000)
 });
}


const scrollTopButton=document.createElement('button');
scrollTopButton.className='navtop';
scrollTopButton.textContent='Topo do capítulo';
scrollTopButton.onclick=()=>go('#'+page.id);
drawer.querySelector('.rail-title').after(scrollTopButton);
let closeView=null;
for(const view of $$('.visor')){
 const anchor=view.querySelector('a');
 const big=document.createElement('button');
 big.textContent='Ampliar';
 const label=view.querySelector('h3').textContent;
 big.setAttribute('aria-label','Ampliar painel · '+label);
 anchor.replaceWith(big);
 const frame=view.querySelector('iframe');
 function exitView(){
    if(!view.classList.contains('enlarged'))return;
    view.classList.remove('enlarged');
    $$('[data-under-panel]').forEach(el=>{el.inert=false;delete el.dataset.underPanel});
    big.textContent='Ampliar';
    big.setAttribute('aria-label','Ampliar painel · '+label);
    big.setAttribute('aria-expanded','false');
    closeView=null;
    big.focus({preventScroll:true});
    if(!view.closest('[hidden]'))view.scrollIntoView({block:'start'})
 }
 big.setAttribute('aria-controls',frame.id);
 big.setAttribute('aria-expanded','false');
 big.onclick=()=>{
    if(view.classList.contains('enlarged')){exitView();return}
    closeView=exitView;
    for(let el=view;el!==document.body;el=el.parentElement){
      for(const sib of el.parentElement.children){
        if(sib!==el&&!sib.inert){sib.inert=true;sib.dataset.underPanel=''}
      }
    }
    big.textContent='Voltar ao guia';
    big.setAttribute('aria-label','Voltar ao guia');
    big.setAttribute('aria-expanded','true');
    view.classList.add('enlarged');view.scrollTop=0;
 };
 function onEscape(e){if(e.key==='Escape')exitView()}
 document.addEventListener('keydown',onEscape);
 const bind=()=>frame.contentDocument?.addEventListener('keydown',onEscape);
 frame.addEventListener('load',bind);
 bind()
}
window.addEventListener('hashchange',()=>{if(closeView)closeView()},{capture:true});

route();
})();
