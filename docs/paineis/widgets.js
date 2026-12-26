(() => {
if(window.self!==window.top)document.documentElement.classList.add("embedded");
"use strict";
const section = document.documentElement.dataset.widget;
const key = "dobra-de-casa:estudo:simulador:v1:" + section;
const choices = {
  widgetState: null,
  async setWidgetState(value) {
    this.widgetState = value;
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Sem armazenamento local, as escolhas continuam válidas na tela.
    }
  }
};
try {
  const stored = sessionStorage.getItem(key);
  if (stored) choices.widgetState = JSON.parse(stored);
} catch {
  choices.widgetState = null;
}

if (section === "caixa") {
(() => {
  const host=document.getElementById("dc-receita-anual");
  const get=s=>host.querySelector(s);
  const scenario=get("#dc-opcao"), metric=get("#dc-serie"), month=get("#dc-mes"), svg=get("svg");
  const cases={"Base":[50,.05,22,20],"Adverso":[23,.09,34,35],"Tração":[75,.03,18,17],"Sem vendas":[0,0,22,20]};
  const money=x=>x.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const num=x=>x.toLocaleString("pt-BR");
  function model(name){
    const [added,churn,print,post]=cases[name], price=99.9, fixed=18150;
    const unit=(print+post+2)*1.03+1.5+price*.10, net=price*(1-.0469)-.39, margin=net-unit;
    const extra=Math.max(0,Math.ceil((fixed-600*margin)/(600*margin-3800)));
    const balance=Math.ceil((fixed+3800*extra)/margin);
    let active=0,cash=-49000,receipt=0,annual=0;
    const rows=[];
    for(let m=1;m<=12;m++){
      active+=added-Math.round(active*churn);
      const fixedNow=fixed+3800*Math.max(0,Math.ceil(active/600)-1);
      const expenses=fixedNow+active*unit;
      const need=expenses-cash;
      const income=active*margin-fixedNow;
      cash=receipt-need;
      receipt=active*net;
      annual+=income;
      rows.push({m,ativas:active,caixa:need,income});
    }
    const peak=Math.max(...rows.map(r=>r.caixa));
    return {rows,balance,annual,peak,capital:peak*1.15};
  }
  let width=0,left=0,right=0;
  function draw(){
    const data=model(scenario.value), key=metric.value, isCash=key==="caixa", selected=Number(month.value)-1;
    const row=data.rows[selected];
    const result=get("#dc-ano");
    result.textContent=money(data.annual);
    result.style.color=data.annual<0?"var(--red)":"var(--green)";
    get("#dc-capital").textContent=money(data.capital);
    const mark=isCash?data.peak:data.balance;
    const vals=data.rows.map(d=>d[key]);
    const show=isCash||mark<=Math.max(500,Math.max(...vals)*1.25);
    const maxVal=Math.max(1,...vals,show?mark:0);
    const step=[20,25,50,100,125,150,200,250,500,1000,10000,20000,25000,50000,75000,100000].find(v=>v*5>=maxVal)||100000;
    const topValue=step*Math.ceil(maxVal/step);
    const legend=isCash?"Antes do repasse · R$ mil":"Famílias pagantes";
    const target=isCash?"Pico em M"+data.rows.find(r=>r.caixa===mark).m+" · "+money(mark):"Equilíbrio em "+num(mark)+(show?"":" · fora da escala");
    get("#dc-leg").textContent=legend;
    get("#dc-alvo").textContent=target;
    get("#dc-marca").hidden=!show;
    width=Math.max(170,Math.floor(svg.getBoundingClientRect().width));
    left=41;right=width-18;
    const x=i=>left+(right-left)*i/11, y=v=>186-166*v/topValue;
    const color="var(--viz-series-1)", ink="var(--foreground)";
    const value=v=>isCash?money(v):num(v);
    const parts=[];
    const add=(name,attrs,txt)=>{
      const el=document.createElementNS("http://www.w3.org/2000/svg",name);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      if(txt!==undefined)el.textContent=txt;
      parts.push(el);
    };
    const label=(a,b,t,anchor="middle",heavy=false)=>add("text",{x:a,y:b,"font-size":12,"text-anchor":anchor,fill:ink,"font-weight":heavy?650:400},t);
    for(let tick=0;tick<=topValue;tick+=step){
      add("line",{x1:left,x2:right,y1:y(tick),y2:y(tick),stroke:ink,opacity:tick===0?.25:.12});
      label(left-8,y(tick)+4,num(isCash?tick/1000:tick),"end");
    }
    const ticks=width<460?[0,2,5,8,11]:vals.map((_,i)=>i);
    for(const i of ticks) label(x(i),207,"M"+(i+1),"middle",selected===i);
    if(show)add("line",{x1:left,x2:right,y1:y(mark),y2:y(mark),stroke:ink,"stroke-dasharray":"5 5","stroke-width":1.25,opacity:.75});
    const path=vals.map((v,i)=>(i===0?"M":"L")+x(i)+" "+y(v)).join(" ");
    add("path",{d:path+" L"+right+" 186 L"+left+" 186 Z",fill:color,opacity:.09});
    add("path",{d:path,fill:"none",stroke:color,"stroke-width":2.6,"stroke-linejoin":"round","stroke-linecap":"round"});
    add("line",{x1:x(selected),x2:x(selected),y1:y(vals[selected]),y2:186,stroke:color,"stroke-width":1.3,"stroke-dasharray":"3 3"});
    vals.forEach((v,i)=>add("circle",{cx:x(i),cy:y(v),r:i===selected?5:2.6,fill:color}));
    const a=x(selected),b=y(vals[selected]), txt=isCash?num(Math.round(row.caixa/100)/10):num(row.ativas);
    const off=show&&y(mark)<b&&b-y(mark)<27?20:-10;
    label(a,b+off,txt,selected<2?"start":selected>9?"end":"middle",true);
    svg.setAttribute("aria-label",scenario.value+". "+(isCash?"Caixa antes do repasse":"Assinaturas ativas")+". "+target+". "+vals.map((v,i)=>"Mês "+(i+1)+", "+value(v)).join(". "));
    svg.replaceChildren(...parts);
    const info=["Mês "+row.m, isCash?money(row.caixa)+" antes do repasse":num(row.ativas)+" ativas","Resultado "+money(row.income)];
    get("#dc-detalhe").replaceChildren(...info.map((t,i)=>{const s=document.createElement(i===0?"strong":"span");s.textContent=t;return s;}));
    month.setAttribute("aria-valuetext",info.join(", "));
  }
  function restore(state){
    const s=state?.modelContent;
    scenario.value=Object.prototype.hasOwnProperty.call(cases,s?.cenario)?s.cenario:"Base";
    metric.value=s?.indicador==="caixa"?"caixa":"ativas";
    month.value=Number.isInteger(s?.mes)&&s.mes>=1&&s.mes<=12?s.mes:12;
    draw();
  }
  function save(){
    choices?.setWidgetState?.({modelContent:{cenario:scenario.value,indicador:metric.value,mes:Number(month.value)},privateContent:null})?.catch(()=>{});
  }
  scenario.onchange=metric.onchange=()=>{draw();save();};
  month.oninput=draw;
  month.onchange=save;
  svg.addEventListener("click",e=>{
    month.value=1+Math.max(0,Math.min(11,Math.round((e.clientX-svg.getBoundingClientRect().left-left)*11/(right-left))));
    draw();save();
  });
  restore(choices?.widgetState);
  new ResizeObserver(()=>{if(Math.floor(svg.getBoundingClientRect().width)!==width)draw();}).observe(svg);
})();
}

if (section === "mercado") {
(() => {
 const quadro = document.getElementById("dc-ofertas");
 const limite = Number(quadro.querySelector(".dc-eixo span:last-child").textContent);
 quadro.querySelectorAll("li").forEach(linha => {
  const reais = Number(linha.querySelector(".dc-custo").textContent.slice(2).trim().replace(",", "."));
  linha.querySelector(".dc-trilho span").style.width = (100 * reais / limite) + "%";
 });
})();
}

if (section === "jornada") {
(() => {
 const root = document.getElementById("dc-jornada");
 const steps = Array.from(root.querySelectorAll(".dc-step"));
 const buttons = Array.from(root.querySelectorAll("button"));
 const side = root.querySelector(".dc-side");
 const detail = root.querySelector(".dc-detail");
 const heading = detail.querySelector("h3");
 const lines = detail.querySelectorAll("dd");
 const data = [
  ["Escolher o primeiro fechamento","Vê a amostra, indica o destinatário e aceita a recorrência.","Confere o CEP, informa o preço entregue e cadastra o pagamento sem cobrar a edição.","Se faltarem menos de 14 dias para a coleta, oferecer o fechamento seguinte."],
  ["Reunir de 6 a 11 histórias","Convida até oito adultos. Cada relato tem uma foto e até 220 caracteres.","Verifica resolução e permissões. Lembra a família nos dias 8 e 12 se faltar material.","Com menos de seis histórias, reagendar ou pausar sem cobrança."],
  ["Revisar as 16 páginas","Recebe uma prévia privada e pode pedir uma rodada de ajustes.","Confere nomes, cortes de fotos, páginas vazias e ordem. Identifica a versão da prova.","Retirar imagens sem autorização e corrigir os cortes antes de liberar o aceite."],
  ["Aprovar e pagar uma vez","Confirma capa, textos, endereço, preço e prazo.","Cobra a edição aprovada e vincula a transação à versão final.","Sem resposta em 48 horas, suspender o ciclo. Só produzir após o pagamento."],
  ["Produzir um exemplar por pedido","Acompanha o início da produção da edição paga.","Envia só o PDF final à gráfica. Confere as quatro folhas, os dois grampos e o código da edição.","Se houver folhas de famílias diferentes, bloquear o lote e conferir todos os exemplares."],
  ["Conferir antes de lacrar","Recebe a confirmação da postagem e o código de consulta disponível.","Compara a revista com a etiqueta. Protege, pesa e lacra o envelope. Guarda o comprovante.","Não postar se os códigos divergirem ou se o endereço precisar de confirmação."],
  ["Confirmar a chegada","Recebe a revista e informa se houve dano ou atraso.","Compara a data prevista para o CEP com a entrega real. Registra a satisfação separada da recompra.","Abrir ocorrência no primeiro dia útil de atraso. Se precisar repor a revista, usar o pedido original."]
 ];
 let selected = 3;
 function position() {
   const target = root.clientWidth <= 625 ? steps[selected] : side;
   if (detail.parentElement !== target) target.appendChild(detail);
 }
 function select(index) {
   selected = index;
   buttons.forEach((b,i) => {
    b.setAttribute("aria-pressed", String(i === index));
    steps[i].classList.toggle("dc-current",i === index);
   });
   position();
   heading.textContent = (index + 1) + " · " + data[index][0];
   lines.forEach((node,i) => { node.textContent = data[index][i+1] });
 }
 function restore(snapshot) {
   const etapa = snapshot?.modelContent?.etapa;
   select(Number.isInteger(etapa) && etapa >= 1 && etapa <= data.length ? etapa - 1 : 3);
 }
 buttons.forEach((button,i) => button.addEventListener("click",() => {
   select(i);
   choices?.setWidgetState?.({modelContent:{etapa:i+1, nome:data[i][0]},privateContent:null})?.catch(()=>{});
 }));
 restore(choices?.widgetState);
 if (typeof ResizeObserver !== "undefined") new ResizeObserver(position).observe(root);
 else window.addEventListener("resize",position);
})();
}

if (section === "margem") {
(() => {
  const root=document.getElementById("dc-margem-por-edicao");
  const get=s=>root.querySelector(s);
  const print=get("#dm-preco"), post=get("#dm-envio"), plot=get(".dm-plot");
  const options=[[19.2,"Carta se aceita"],[20,"Orçamento"],[25.8,"Retirada no Recife"],[35,"Estresse"],[45.5,"São Paulo"],[65,"Estresse"]];
  const price=99.90;
  const decimal=x=>x.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
  const currency=x=>x.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const amount=(g,f)=>price*(1-.1469)-.39-1.5-(g+f+2)*1.03;
  function thresholds(mc){
    const capacity=600*mc;
    if(capacity<=3800)return null;
    const k=capacity>=18150?0:Math.ceil((18150-capacity)/(capacity-3800));
    return {k,q:Math.ceil((18150+k*3800)/mc)};
  }
  const el=(tag,name,content)=>{
    const e=document.createElement(tag);
    e.className=name;
    if(content!==undefined)e.textContent=content;
    return e;
  };
  const rows=options.map(([cost,name])=>{
    const label=el("span","dm-name"),caption=el("span",""),bar=el("i",""),track=el("div","dm-scale"),value=el("span","");
    label.append(caption,el("span","dm-note",name));
    track.setAttribute("aria-hidden","true");
    track.append(bar);
    plot.append(label,track,value);
    return {cost,caption,bar,value};
  });
  function draw(){
    const g=Number(print.value),f=Number(post.value);
    const mc=amount(g,f),target=thresholds(mc);
    get("#dm-margem").textContent=currency(mc);
    get("#dm-margem").style.color=mc<0?"var(--red)":"var(--foreground)";
    get("#dm-taxa").textContent=decimal(100*mc/price)+"% de "+currency(price);
    get("#dm-ponto").textContent=target?target.q.toLocaleString("pt-BR")+" famílias":"Inviável";
    get("#dm-reforco").textContent=!target?(mc<0?"Perda por edição":"Reforço não coberto"):target.k===0?"Equipe inicial":target.k===1?"1 reforço de equipe":target.k+" reforços de equipe";
    rows.forEach(({cost,caption,bar,value})=>{
      const v=amount(g,cost),picked=f===cost;
      caption.textContent=(picked?"✓ ":"")+decimal(cost);
      caption.style.fontWeight=value.style.fontWeight=picked?"650":"400";
      value.textContent=decimal(v);
      value.style.color=v<0?"var(--red)":"var(--foreground)";
      bar.className=picked?"dm-picked":"";
      bar.style.left=(25+Math.min(0,v))*100/75+"%";
      bar.style.width=Math.abs(v)*100/75+"%";
      bar.style.background=v<0?"var(--red)":"var(--viz-series-1)";
      bar.style.opacity=picked?"1":".53";
    });
  }
  function restore(state){
    const s=state?.modelContent;
    print.value=String([18,22,34].includes(s?.grafica)?s.grafica:22);
    post.value=String(options.some(r=>r[0]===s?.frete)?s.frete:20);
    draw();
  }
  print.onchange=post.onchange=()=>{
    draw();
    choices?.setWidgetState?.({modelContent:{grafica:Number(print.value),frete:Number(post.value)},privateContent:null})?.catch(()=>{});
  };
  restore(choices?.widgetState);
})();
}

if (section === "orcamento") {
(()=>{
 const root=document.getElementById("dobra-orcamento");
 const get=id=>root.querySelector("#do-"+id);
 const all=q=>Array.from(root.querySelectorAll(q));
 const areas=all("[data-area]"),base=get("base"),extra=get("extra"),detail=get("itens");
 const bars=all(".do-barra span"),amounts=all("[data-valor]"),shares=all("[data-parte]");
 const brl=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
 const pct=new Intl.NumberFormat("pt-BR",{style:"percent",minimumFractionDigits:1,maximumFractionDigits:1});
 const money=c=>brl.format(c/100);
 const prices={revisado:[793647,5099,57705],inicial:[686583,4780,39421],alternativo:[838850,5099,57705]};
 const shipping=[["POS-9260 com etiquetas",53832,0],["Leitor Elgin EL250",59800,0],["Balança de encomendas",3497,0],["Refil de etiquetas",4100,1]];
 const production=([printer,stapler,ink])=>[["Epson L15150",printer,0],["Grampeador de braço longo",stapler,0],["Vincadora",12400,0],["Balança de precisão",6405,0],["Papel",6200,1],["Grampos",890,1],["Kit de tintas",ink,1],["Caixa de manutenção",26877,1]];
 let area="expedicao",lastKey="",saved="";
 const limit=Number.MAX_SAFE_INTEGER-1075655;
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
 function cents(){
   if(extra.validity.badInput||!extra.validity.valid)return null;
   if(extra.value==="")return 0;
   const v=extra.valueAsNumber,n=Math.round(v*100);
   return valid(n)&&n/100===v?n:null;
 }
 function detailRow(label,value,group){
   const row=document.createElement("tr");
   const left=document.createElement(group?"th":"td"),right=document.createElement(group?"th":"td");
   if(group)left.scope="row";
   left.textContent=label;
   right.className="text-end text-nowrap";
   right.textContent=money(value);
   row.append(left,right);
   return row;
 }
 function draw(){
   const send=area!=="producao"?shipping:[];
   const make=area!=="expedicao"?production(prices[base.value]):[];
   const key=area+"-"+base.value;
   if(lastKey!==key){
     const rows=[];
     for(const [name,items] of [["Expedição",send],["Produção",make]]){
       if(!items.length)continue;
       rows.push(detailRow(name,items.reduce((s,row)=>s+row[1],0),true));
       items.forEach(([label,price])=>rows.push(detailRow(label,price,false)));
     }
     get("lista").replaceChildren(...rows);
     get("contagem").textContent="("+(send.length+make.length)+")";
     areas.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.area===area)));
     get("precos").hidden=area==="expedicao";
     lastKey=key;
   }
   const fee=cents(),bad=fee===null;
   extra.setAttribute("aria-invalid",String(bad));
   get("erro").hidden=!bad;
   get("erro").textContent=bad?"Use um valor a partir de zero, com até duas casas decimais.":"";
   get("grafico").hidden=bad;
   if(bad){get("total").textContent="—";return}
   const values=[0,0,fee];
   for(const [,value,kind] of [...send,...make])values[kind]+=value;
   const total=values[0]+values[1]+fee;
   get("total").textContent=money(total);
   values.forEach((v,i)=>{
     bars[i].style.width=100*v/total+"%";
     amounts[i].textContent=money(v);
     shares[i].textContent=v>0&&v/total<0.0005?"< 0,1%":pct.format(v/total);
   });
 }
 function state(){
   const freteInstalacaoCentavos=cents();
   return {modelContent:{area,precoProducao:base.value,freteInstalacaoCentavos},privateContent:{itensAbertos:detail.open}};
 }
 function restore(snapshot){
   const m=snapshot?.modelContent;
   area=areas.some(b=>b.dataset.area===m?.area)?m.area:"expedicao";
   base.value=Object.keys(prices).includes(m?.precoProducao)?m.precoProducao:"revisado";
   const amount=valid(m?.freteInstalacaoCentavos)?m.freteInstalacaoCentavos/100:0;
   if(extra.valueAsNumber!==amount)extra.value=String(amount);
   detail.open=snapshot?.privateContent?.itensAbertos===true;
   draw();
   saved=JSON.stringify(state());
 }
 function update(){
   draw();
   if(cents()===null)return;
   const next=state(),key=JSON.stringify(next);
   if(key===saved)return;
   saved=key;
   choices?.setWidgetState?.(next).catch(()=>{});
 }
 restore(choices?.widgetState);
 areas.forEach(b=>b.addEventListener("click",()=>{area=b.dataset.area;update()}));
 base.addEventListener("change",update);
 extra.addEventListener("input",update);
 detail.addEventListener("toggle",update);
})();
}

if (section === "fluxo") {
(() => {
  const root = document.getElementById("dobra-fluxo");
  const paths = root.querySelectorAll("details");
  paths.forEach(item => item.addEventListener("toggle", () => {
    if (item.open) paths.forEach(other => { if (other !== item && other.open) other.open = false; });
  }));
})();
}

if (section === "ativos") {
(() => {
  const root=document.getElementById("dc-ativos");
  const panel=root.querySelector(".map");
  const buttons=root.querySelectorAll("[data-asset]");
  const sets={
    arquivos:{
      label:"Fotos e PDFs privados",
      gates:[
        ["Convite e uso autorizados?","Atendimento · Conferir convite individual revogável e permissão por imagem.","Restringir o acesso","Retirar a foto sem autorização e solicitar substituição."],
        ["Versão aprovada e paga?","Produção · Conferir código, versão da prova e confirmação da transação.","Bloquear o arquivo","Corrigir e renovar o aceite ou resolver a cobrança pendente."],
        ["Lote conferido na chegada?","Operação · Enviar só o PDF final à gráfica por código. Registrar a conferência local.","Isolar o lote","Bloquear a expedição. Registrar a divergência e acionar privacidade se houver troca."]
      ],
      last:["Exclusão por etapa","Gráfica · Apagar os arquivos em até 48 h após a conferência local.","Equipe · Excluir originais sem reúso. Manter o PDF interno para reposição por até 30 dias após a entrega. Expirar a cópia de segurança no ciclo seguinte de 30 dias."],
      note:"Prazos propostos para teste com dados fictícios. Registrar exclusões por código e data. Separar registros fiscais e evidências de incidentes."
    },
    maquinas:{
      label:"Máquinas e ferramentas",
      gates:[
        ["Recebimento aprovado?","Patrimônio · Testar o item, etiquetar e vincular código, série, local, garantia e função responsável.","Segregar o item","Registrar o defeito e solicitar correção ou troca ao fornecedor."],
        ["Pronta para o turno?","Operação · Conferir teste, manutenção prevista no manual e contador inicial, se houver.","Suspender o uso","Abrir ordem de serviço e encaminhar a produção para a alternativa aprovada."],
        ["Terminou sem falha?","Operação · Registrar início, fim, contador final, paradas, perdas e código do lote.","Manutenção ou baixa","Registrar causa, custo e tempo parado. Retestar após reparo. Se inviável, autorizar e documentar a baixa."]
      ],
      last:["Liberar para o próximo turno","Patrimônio · Atualizar localização, horas acumuladas e próxima revisão pela referência do fabricante."],
      note:"Na baixa, apagar dados armazenados antes da saída. Guardar o comprovante de destinação vinculado à etiqueta."
    },
    insumos:{
      label:"Insumos por lote",
      gates:[
        ["Lote recebido em conformidade?","Estoque · Conferir material, lote, quantidade, unidade, validade aplicável e posição na prateleira.","Separar a divergência","Excluir do saldo disponível e pedir crédito ou troca."],
        ["Há saldo livre para a ordem?","Produção · Deduzir reservas anteriores. Separar primeiro o lote com vencimento mais próximo.","Ajustar a programação","Bloquear a saída sem saldo, conferir reservas e acionar compras."],
        ["Saldo livre acima do ponto de reposição?","Estoque · Baixar o consumo e as perdas por lote. Devolver a sobra utilizável ao saldo.","Iniciar reposição","Conferir pedidos em trânsito e prazo do fornecedor antes de solicitar a compra."]
      ],
      last:["Manter a cobertura","Estoque · Conciliar a contagem física com o saldo e registrar a causa de diferenças."],
      note:"Definir o ponto de reposição pelo consumo esperado durante o prazo de entrega, acrescido do estoque de segurança."
    }
  };
  function element(tag,cls,txt){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(txt)n.textContent=txt;
    return n;
  }
  function show(value){
    const key=Object.prototype.hasOwnProperty.call(sets,value)?value:"arquivos";
    const data=sets[key];
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.asset===key)));
    const nodes=data.gates.map(([question,context,title,detail])=>{
      const row=element("div","step"),gate=element("div","gate"),action=element("div","action");
      gate.append(element("h3","",question),element("span","",context));
      action.append(element("b","",title),element("span","",detail));
      row.append(gate,element("div","fork","Não"),action,element("div","next","Sim"));
      return row;
    });
    const end=element("div","exit");
    data.last.forEach((txt,i)=>end.append(element(i?"span":"h3","",txt)));
    panel.setAttribute("aria-label",data.label);
    panel.replaceChildren(...nodes,end,element("div","note",data.note));
  }
  buttons.forEach(b=>b.addEventListener("click",()=>{
    const ativo=b.dataset.asset;
    show(ativo);
    choices?.setWidgetState?.({modelContent:{ativo},privateContent:null})?.catch(()=>{});
  }));
  show(choices?.widgetState?.modelContent?.ativo);
})();
}

if (section === "maquinas") {
(() => {
  const root=document.getElementById("dobra-capacidade-l15150");
  const q=s=>root.querySelector(s);
  const fields=[
    ["revistas",q("#dc-quantity"),100,"Use de 0 a 10.000 revistas, em unidades inteiras."],
    ["descarte",q("#dc-loss"),5,"Use um descarte de 0 a 99%, com até uma casa decimal."],
    ["velocidade",q("#dc-speed"),3,"Use de 0,1 a 9 faces por minuto, com até uma casa decimal."],
    ["extras",q("#dc-proofs"),0,"Use de 0 a 10.000 faces extras, em unidades inteiras."]
  ];
  const fmt=(v,d=0)=>v.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
  const h=v=>fmt(v,2)+" h";
  const each=(n,one,many)=>fmt(n)+" "+(n===1?one:many);
  const pct=v=>Math.max(0,Math.min(100,v*100))+"%";
  const put=(id,t)=>{q(id).textContent=t;};
  const reach=1300;
  function model(n,p,v,e){
    const yieldRate=1-p/100;
    const attempts=n/yieldRate;
    const faces=attempts*8+e;
    const press=faces/(60*v),work=attempts*5/60;
    const open=Math.max(0,reach-e);
    const nominal=Math.floor(open*yieldRate/8+1e-9);
    const safe=Math.floor(Math.floor(open/8)*yieldRate+1e-9);
    const inside=Math.min(n,nominal),outside=n-inside;
    const runs=Math.ceil(inside/yieldRate-1e-9);
    const batches=Math.ceil(runs/12);
    return {faces,press,work,nominal,safe,inside,outside,batches,internalPress:(8*inside/yieldRate+e)/(60*v),internalWork:inside*5/(60*yieldRate)};
  }
  function draw(){
    const err=q("#dc-error"),panel=q(".dc-output");
    const bad=fields.find(([,f])=>!Number.isFinite(f.valueAsNumber)||!f.validity.valid);
    err.hidden=!bad;panel.hidden=!!bad;
    if(bad){err.textContent=bad[3];return false;}
    const [n,p,v,e]=fields.map(([,f])=>f.valueAsNumber);
    const {faces,press,work,nominal,safe,inside,outside,batches,internalPress,internalWork}=model(n,p,v,e);
    const scale=Math.max(reach,faces),maxH=Math.max(8,press,work);
    const overload=faces>reach+1e-8;
    put("#dc-use",fmt(faces/reach*100,1)+"% da referência");
    put("#dc-demand",fmt(faces,1)+" faces estimadas");
    q("#dc-under").style.width=pct(Math.min(reach,faces)/scale);
    q("#dc-excess").style.left=q("#dc-limit").style.left=pct(reach/scale);
    q("#dc-excess").style.width=pct((faces-reach)/scale);
    put("#dc-remaining",fmt(Math.abs(reach-faces),1)+(overload?" faces acima":" faces livres"));
    q("#dc-remaining").style.color=overload?"var(--red)":"var(--foreground)";
    put("#dc-press",h(press));put("#dc-work",h(work));
    q("#dc-pressbar").style.width=pct(press/maxH);
    q("#dc-workbar").style.width=pct(work/maxH);
    q(".dc-routing").dataset.excess=String(overload||inside>safe);
    put("#dc-plan",outside?"Cotar "+each(outside,"revista","revistas")+" na gráfica · "+fmt(inside)+" em produção própria":e>reach?"As provas já excedem a referência mensal":"Dentro da referência · até "+each(nominal,"revista aprovada","revistas aprovadas")+" em média");
    const workload=inside?each(batches,"carga estimada","cargas estimadas")+" de até 12 exemplares na gaveta 1, incluindo reimpressões.":"Sem cargas de revistas na impressora.";
    put("#dc-batch",workload);
    const notes=[];
    if(e>reach)notes.push("Reduzir as provas em pelo menos "+each(e-reach,"face","faces")+".");
    if(outside>0)notes.push("Carga interna após a divisão · impressora "+h(internalPress)+" e operador "+h(internalWork)+".");
    if(inside>safe)notes.push("Para reservar tentativas inteiras, limitar a produção interna a "+fmt(safe)+" e cotar mais uma na gráfica.");
    if(!notes.length)notes.push("Capacidade média sujeita a perdas, secagem e filas. Confirmar no teste de produção.");
    put("#dc-split",notes.join(" "));
    return true;
  }
  function restore(state){
    for(const [k,f,d] of fields){
      const x=state?.modelContent?.[k];
      const step=Number(f.step);
      const valid=Number.isFinite(x)&&x>=Number(f.min)&&x<=Number(f.max)&&Math.abs(x/step-Math.round(x/step))<1e-7;
      const value=valid?x:d;
      if(f.valueAsNumber!==value)f.valueAsNumber=value;
    }
    draw();
  }
  for(const [,f] of fields){
    f.oninput=draw;
    f.onchange=()=>{
      if(!draw())return;
      const modelContent=Object.fromEntries(fields.map(([k,input])=>[k,input.valueAsNumber]));
      choices?.setWidgetState?.({modelContent,privateContent:null})?.catch(()=>{});
    };
  }
  restore(choices?.widgetState);
})();
}

if (section === "turno") {
(() => {
 const root = document.getElementById("dobra-turno");
 const part = key => root.querySelector("#dt-"+key);
 const keys = ["janela","rodando","preparo","falha"];
 const fields = keys.map(part);
 const sample = fields.map(field => Number(field.defaultValue));
 const chart = part("resultado");
 const alert = part("problema");
 const bars = root.querySelectorAll(".dt-bar span");
 const captions = root.querySelectorAll(".dt-legend b");
 const min = n => n.toLocaleString("pt-BR")+" min";
 const pct = new Intl.NumberFormat("pt-BR",{style:"percent",minimumFractionDigits:2,maximumFractionDigits:2});
 function issue(values) {
   if (!values.every(Number.isSafeInteger)) return "Preencha os quatro campos com minutos inteiros.";
   if (values[0] <= 0) return "O turno sem intervalos precisa ter pelo menos 1 minuto.";
   if (values.some(x => x < 0)) return "O tempo de cada atividade deve ser zero ou maior.";
   const excess = values[1]+values[2]+values[3]-values[0];
   return excess > 0 ? "As atividades ultrapassam o turno em "+min(excess)+". Ajuste os tempos." : "";
 }
 function render(values) {
   const [total,running,setup,fault] = values;
   const problem = issue(values);
   alert.hidden = !problem;
   alert.textContent = problem;
   chart.hidden = Boolean(problem);
   fields.forEach((field,i) => {
     const invalid = !Number.isSafeInteger(values[i]) || values[i] < (i === 0 ? 1 : 0);
     field.setAttribute("aria-invalid",String(invalid));
   });
   part("total").textContent = problem ? "" : "Turno líquido de "+min(total);
   if (problem) return false;
   [running,setup,fault,total-running-setup-fault].forEach((minutes,i) => {
     bars[i].style.width = (minutes/total*100)+"%";
     captions[i].textContent = min(minutes);
   });
   part("util").textContent = pct.format(running/total);
   part("disp").textContent = pct.format((total-fault)/total);
   return true;
 }
 function populate(values) {
   fields.forEach((field,index) => {
     if (field.valueAsNumber !== values[index]) field.value = String(values[index]);
   });
 }
 function restore(state) {
   const saved = keys.map(key => state?.modelContent?.turno?.[key]);
   const values = issue(saved) ? sample : saved;
   populate(values);
   render(values);
 }
 function change() {
   const values = fields.map(field => field.valueAsNumber);
   if (!render(values)) return;
   const previous = choices?.widgetState;
   const turno = Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
   choices?.setWidgetState?.({
     modelContent:{...previous?.modelContent,turno},
     privateContent:previous?.privateContent ?? null
   })?.catch?.(() => {});
 }
 restore(choices?.widgetState);
 fields.forEach(field => field.addEventListener("input",change));
 part("restaurar").addEventListener("click",()=>{populate(sample);change()});
})();
}

})();
