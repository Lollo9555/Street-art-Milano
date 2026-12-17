const $=s=>document.querySelector(s);
let D={art:[],pag:[],usc:[]},db,tab='home',q='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=s=>{s=String(s??'').replace(/[€\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return s===''?0:Number(s)};
const r2=n=>Math.round(n*100)/100;
const eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n);
const oggi=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const dit=d=>d?d.split('-').reverse().join('/'):'';
const sum=(a,f)=>r2(a.reduce((t,x)=>t+f(x),0));
const tot=a=>r2(a.qta*a.prezzo);
const atteso=a=>a.atteso===''||a.atteso==null?tot(a):a.atteso;
const ric=a=>sum(D.pag.filter(p=>p.art===a.id),p=>p.importo);
const res=a=>r2(atteso(a)-ric(a));
const nome=a=>[dit(a.data),a.cliente,a.tipo,a.marca,a.taglia].filter(Boolean).join(' ');

const F={
art:['articolo',[['data','Data','date'],['cliente','Cliente / reseller','cli'],['tipo','Tipo abito'],['marca','Marca'],['taglia','Taglia'],['colore','Colore'],['qta','Quantità','int'],['prezzo','Prezzo unitario (€)','money'],['atteso','Bonifico da ricevere (€), vuoto = totale vendita','opt'],['acconto','Bonifico già ricevuto ora (€)','opt'],['note','Note','area']]],
pag:['pagamento',[['data','Data pagamento','date'],['art','Riferimento vendita','art'],['cliente','Cliente','cli'],['importo','Importo ricevuto (€)','money'],['metodo','Metodo di pagamento','met'],['note','Note','area']]],
usc:['uscita',[['data','Data','date'],['descr','Descrizione (es. acquisto stock)'],['importo','Importo (€)','money'],['note','Note','area']]]};

function apri(){return new Promise((ok,ko)=>{const r=indexedDB.open('magazzino',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>{db=r.result;const g=db.transaction('s').objectStore('s').get('dati');g.onsuccess=()=>{if(g.result)D=g.result;ok()};g.onerror=ko};r.onerror=ko})}
function salva(){const t=db.transaction('s','readwrite');t.objectStore('s').put(D,'dati');t.onerror=t.onabort=()=>alert('ATTENZIONE: salvataggio non riuscito. Libera spazio sul telefono.');render()}

const riga=(l,v,c='')=>`<div class="r"><span>${l}</span><b class="${c}">${v}</b></div>`;
const btn=(t,f,c='')=>`<button class="${c}" onclick="${f}">${t}</button>`;
const azioni=(k,id,extra='')=>`<div class="act">${extra}${btn('Modifica',`apriForm('${k}','${id}')`,'s')}${btn('Elimina',`elimina('${k}','${id}')`,'d')}</div>`;
const perData=a=>[...a].sort((x,y)=>y.data.localeCompare(x.data));

function totali(){const v=sum(D.art,tot),i=sum(D.pag,p=>p.importo),u=sum(D.usc,x=>x.importo);return{v,i,u,da:sum(D.art,a=>Math.max(0,res(a))),capi:sum(D.art,a=>a.qta)}}

function schedaArt(a){const r=res(a);return `<div class="c"><div class="r"><b style="text-align:left">${esc([a.tipo,a.marca].filter(Boolean).join(' ')||'Articolo')}</b><b>${eur(tot(a))}</b></div>
<div class="m">${dit(a.data)}, ${esc(a.cliente||'senza cliente')}<br>Taglia ${esc(a.taglia||'-')}, ${esc(a.colore||'colore non indicato')}, ${a.qta} pz × ${eur(a.prezzo)}</div>
${riga('Da ricevere',eur(atteso(a)))}${riga('Ricevuto',eur(ric(a)),'ok')}${riga('Residuo',eur(r),r>0?'no':'ok')}
${a.note?`<div class="m">${esc(a.note)}</div>`:''}${azioni('art',a.id,r>0?btn('Incassa',`apriForm('pag',null,'${a.id}')`):'')}</div>`}

function lista(){const t=q.toLowerCase();const l=perData(D.art).filter(a=>[nome(a),a.colore,a.note].join(' ').toLowerCase().includes(t));$('#l').innerHTML=l.map(schedaArt).join('')||'<div class="c">Nessun articolo trovato.</div>'}

function render(){const t=totali(),v=$('#v');
$('#h').textContent={home:'Home',art:'Magazzino',pag:'Bonifici',rie:'Riepilogo'}[tab];
$('#n').innerHTML=[['home','🏠<br>Home'],['art','👕<br>Magazzino'],['pag','💶<br>Bonifici'],['rie','📊<br>Riepilogo']].map(([k,l])=>btn(l,`vai('${k}')`,k===tab?'on':'')).join('');
if(tab==='home')v.innerHTML=`<div class="c tag"><div>Bonifici da ricevere</div><div class="big no">${eur(t.da)}</div></div><div class="c">${riga('Totale vendite',eur(t.v))}${riga('Bonifici ricevuti',eur(t.i),'ok')}${riga('Guadagno totale (incassi − uscite)',eur(r2(t.i-t.u)))}${riga('Capi registrati',t.capi)}</div>${btn('➕ Nuovo articolo',"apriForm('art')",'w')}${btn('➕ Registra bonifico',"apriForm('pag')",'w')}${btn('➕ Aggiungi uscita',"apriForm('usc')",'w s')}`;
if(tab==='art'){v.innerHTML=`${btn('➕ Nuovo articolo',"apriForm('art')",'w')}<label><input type="search" placeholder="Cerca cliente, marca, taglia…" value="${esc(q)}" oninput="q=this.value;lista()"></label><div id="l"></div>`;lista()}
if(tab==='pag')v.innerHTML=btn('➕ Registra bonifico',"apriForm('pag')",'w')+(perData(D.pag).map(p=>{const a=D.art.find(x=>x.id===p.art);return `<div class="c">${riga(esc(p.cliente||'Senza cliente'),eur(p.importo),'ok')}<div class="m">${dit(p.data)}, ${esc(p.metodo)}<br>${a?'Vendita: '+esc(nome(a)):'Non collegato a una vendita'}<br>${esc(p.note)}</div>${azioni('pag',p.id)}</div>`}).join('')||'<div class="c">Nessun bonifico registrato.</div>');
if(tab==='rie')v.innerHTML=`<div class="c">${riga('Totale vendite',eur(t.v))}${riga('Totale incassato',eur(t.i))}${riga('Totale da incassare',eur(t.da),'no')}${riga('Entrate',eur(t.i),'ok')}${riga('Uscite',eur(t.u),'no')}${riga('Guadagno netto',eur(r2(t.i-t.u)))}${riga('Previsto a saldo completo',eur(r2(t.i+t.da-t.u)))}</div>${btn('📤 Esporta in Excel','excel()','w')}${btn('💾 Salva copia di sicurezza','backup()','w s')}<label class="btn w s" style="text-align:center">♻️ Ripristina copia<input type="file" accept=".json,application/json" hidden onchange="ripristina(this)"></label>${btn('➕ Aggiungi uscita',"apriForm('usc')",'w')}${perData(D.usc).map(u=>`<div class="c">${riga(esc(u.descr||'Uscita'),eur(u.importo),'no')}<div class="m">${dit(u.data)} ${esc(u.note)}</div>${azioni('usc',u.id)}</div>`).join('')}`}
function vai(k){tab=k;render();scrollTo(0,0)}

function campo([k,l,t],o){const v=o[k]??'',a=`name="${k}"`;let c;
if(t==='area')c=`<textarea ${a} rows="3">${esc(v)}</textarea>`;
else if(t==='art')c=`<select ${a} onchange="scegli(this.value)"><option value="">Nessuna vendita</option>${perData(D.art).map(x=>`<option value="${x.id}" ${x.id===v?'selected':''}>${esc(nome(x))} (residuo ${eur(res(x))})</option>`).join('')}</select>`;
else if(t==='met')c=`<select ${a}>${[...new Set(['Bonifico','Contanti','PayPal','Satispay','Carta','Altro',v||'Bonifico'])].map(m=>`<option ${m===v?'selected':''}>${esc(m)}</option>`).join('')}</select>`;
else c=`<input ${a} value="${esc(typeof v==='number'&&t!=='int'?String(v).replace('.',','):v)}" ${t==='date'?'type="date" required':t==='int'?'inputmode="numeric"':t==='money'||t==='opt'?'inputmode="decimal"':t==='cli'?'list="cl"':''}>`;
return `<label>${l}${c}</label>`}

function apriForm(k,id,rif){const o=id?{...D[k].find(x=>x.id===id)}:{data:oggi(),qta:1,metodo:'Bonifico'};
if(rif){const a=D.art.find(x=>x.id===rif);Object.assign(o,{art:rif,cliente:a.cliente,importo:res(a)})}
const campi=F[k][1].filter(c=>!(id&&c[0]==='acconto'));
$('#f').innerHTML=`<h2>${id?'Modifica':'Nuovo'} ${F[k][0]}</h2><form novalidate>${campi.map(c=>campo(c,o)).join('')}<datalist id="cl">${[...new Set(D.art.map(a=>a.cliente))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>${k==='art'?'<div class="c tag" id="tt"></div>':''}<button class="w">Salva</button>${btn('Annulla','history.back()','w s').replace('<button','<button type="button"')}</form>`;
$('#f').hidden=false;$('#f').scrollTop=0;history.pushState(1,'');
const f=$('#f form');
if(k==='art'){f.oninput=()=>$('#tt').innerHTML=riga('Totale vendita',eur(r2(num(f.qta.value)*num(f.prezzo.value))||0))+(id?riga('Già ricevuto (si modifica in Bonifici)',eur(ric(o))):'');f.oninput()}
f.onsubmit=e=>{e.preventDefault();const n={id:id||Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
for(const [c,l,t] of campi){let v=f[c].value.trim();if(t==='money'||t==='int'||(t==='opt'&&v!=='')){v=num(v);if(!Number.isFinite(v)||v<0||(t==='int'&&!Number.isInteger(v)))return alert('Controlla il campo: '+l);v=r2(v)}n[c]=v}
if(!n.data)return alert('Inserisci la data');
if(k==='pag'){if(!n.importo)return alert('Inserisci l’importo');const a=D.art.find(x=>x.id===n.art);if(a){const max=r2(res(a)+(id&&o.art===a.id?o.importo:0));if(n.importo>max&&!confirm('L’importo supera il residuo ('+eur(max)+'). Salvare comunque?'))return}}
const acc=n.acconto;delete n.acconto;
if(id)D[k][D[k].findIndex(x=>x.id===id)]=n;else D[k].push(n);
if(acc>0)D.pag.push({id:n.id+'p',art:n.id,data:n.data,cliente:n.cliente,importo:acc,metodo:'Bonifico',note:''});
salva();history.back()}}
function scegli(id){const a=D.art.find(x=>x.id===id),f=$('#f form');if(a){f.cliente.value=a.cliente;f.importo.value=String(Math.max(0,res(a))).replace('.',',')}}
onpopstate=()=>{$('#f').hidden=true};

function elimina(k,id){if(!confirm(k==='art'?'Eliminare l’articolo e i bonifici collegati?':'Eliminare definitivamente?'))return;D[k]=D[k].filter(x=>x.id!==id);if(k==='art')D.pag=D.pag.filter(p=>p.art!==id);salva()}

function excel(){if(!window.XLSX)return alert('Serve internet al primo utilizzo per l’esportazione.');const t=totali(),w=XLSX.utils.book_new();
const add=(n,r)=>XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(r),n);
add('Magazzino',D.art.map(a=>({Data:dit(a.data),Cliente:a.cliente,'Tipo abito':a.tipo,Marca:a.marca,Taglia:a.taglia,Colore:a.colore,'Quantità':a.qta,'Prezzo unitario':a.prezzo,'Totale vendita':tot(a),'Da ricevere':atteso(a),Ricevuto:ric(a),Residuo:res(a),Note:a.note})));
add('Bonifici',D.pag.map(p=>{const a=D.art.find(x=>x.id===p.art);return{Data:dit(p.data),Cliente:p.cliente,Importo:p.importo,Riferimento:a?nome(a):'',Metodo:p.metodo,Note:p.note}}));
add('Uscite',D.usc.map(u=>({Data:dit(u.data),Descrizione:u.descr,Importo:u.importo,Note:u.note})));
add('Riepilogo',[{'Totale vendite':t.v,'Totale incassato':t.i,'Da incassare':t.da,Entrate:t.i,Uscite:t.u,'Guadagno netto':r2(t.i-t.u)}]);
XLSX.writeFile(w,`magazzino-${oggi()}.xlsx`)}
function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download=`backup-magazzino-${oggi()}.json`;a.click()}
async function ripristina(i){try{const n=JSON.parse(await i.files[0].text());if(![n.art,n.pag,n.usc].every(Array.isArray))throw 0;if([...n.art,...n.pag,...n.usc].some(x=>!/^\w+$/.test(x.id)||typeof x.data!=='string'))throw 0;if(confirm('Sostituire tutti i dati attuali con questa copia?')){D=n;salva()}}catch{alert('File di copia non valido.')}}

apri().then(()=>{render();navigator.storage?.persist?.()}).catch(()=>alert('Impossibile aprire il database. Non usare la modalità in incognito.'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
