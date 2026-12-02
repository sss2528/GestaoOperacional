import { initNavigation } from "./navigation.js";
import { renderDashboard } from "./dashboard.js";
import { renderIdeias } from "./ideias.js";
import { renderProjetos } from "./projetos.js";
import { renderAtividades } from "./atividades.js";
import { renderProcessos } from "./processos.js";
import { renderDocumentos } from "./documentos.js";
import { supabaseEnabled } from "./supabase.js";

export const TYPES = {
  ideias: {label:"Ideias", fields:[
    ["titulo","Título da ideia","text",true],["descricao","Descrição","textarea"],["problema","Problema identificado","textarea"],["setor","Setor relacionado","text"],["solucao","Solução proposta","textarea"],["beneficio","Benefício esperado","textarea"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["complexidade","Complexidade","select",false,["Baixa","Média","Alta"]],["responsavel","Responsável","text"],["status","Status","select",true,["Nova","Em análise","Aprovada","Em desenvolvimento","Implementada","Descartada"]]
  ]},
  projetos:{label:"Projetos",fields:[
    ["nome","Nome do projeto","text",true],["descricao","Descrição","textarea"],["objetivo","Objetivo","textarea"],["responsavel","Responsável","text"],["setor","Setor","text"],["data_inicio","Data de início","date"],["prazo","Prazo de conclusão","date"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["status","Status","select",true,["Planejamento","Em andamento","Em revisão","Concluído","Pausado"]],["etapas","Etapas","textarea"],["observacoes","Observações","textarea"]
  ]},
  atividades:{label:"Atividades",fields:[
    ["titulo","Atividade","text",true],["descricao","Descrição","textarea"],["responsavel","Responsável","text"],["prazo","Prazo","date"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["status","Status","select",true,["Pendente","Em andamento","Concluída","Bloqueada"]],["projeto","Projeto relacionado","text"],["observacoes","Observações","textarea"]
  ]},
  processos:{label:"Processos",fields:[
    ["nome","Nome do processo","text",true],["setor","Setor","text"],["objetivo","Objetivo","textarea"],["responsavel","Responsável","text"],["descricao","Descrição do funcionamento","textarea"],["etapas","Etapas","textarea"],["entradas","Entradas necessárias","textarea"],["saidas","Saídas esperadas","textarea"],["atencao","Pontos de atenção","textarea"],["problemas","Problemas identificados","textarea"],["melhorias","Oportunidades de melhoria","textarea"]
  ]},
  documentos:{label:"Documentos",fields:[
    ["titulo","Título do documento","text",true],["categoria","Categoria","select",true,["Procedimento operacional","Manual interno","Instrução de trabalho","Política","Documento de projeto","Registro de melhoria","Outro"]],["descricao","Descrição","textarea"],["responsavel","Responsável","text"],["referencia","Link ou caminho do arquivo","url"],["data","Data do documento","date"]
  ]}
};

const KEY="cgo_records_v1";
export const state={data:loadData(),page:"dashboard",view:{projetos:"cards",atividades:"lista"},editing:null,deleteTarget:null};
function loadData(){try{return JSON.parse(localStorage.getItem(KEY))||{ideias:[],projetos:[],atividades:[],processos:[],documentos:[]}}catch{return {ideias:[],projetos:[],atividades:[],processos:[],documentos:[]}}}
export function persist(){localStorage.setItem(KEY,JSON.stringify(state.data))}
export function uid(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
export function esc(v=""){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
export function toast(message,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;document.querySelector("#toast-region").append(el);setTimeout(()=>el.remove(),3200)}
export function fmtDate(v){if(!v)return "—";const d=new Date(v+"T12:00:00");return Number.isNaN(+d)?"—":d.toLocaleDateString("pt-BR")}
export function isLate(item){return item.prazo&&item.status!=="Concluída"&&item.status!=="Concluído"&&new Date(item.prazo+"T23:59:59")<new Date()}
export function render(){
 const page=document.querySelector("#page-content");
 const map={dashboard:renderDashboard,ideias:renderIdeias,projetos:renderProjetos,atividades:renderAtividades,processos:renderProcessos,documentos:renderDocumentos,indicadores:renderIndicators};
 page.innerHTML=(map[state.page]||renderDashboard)();
 document.querySelector("#page-breadcrumb").textContent=({dashboard:"Painel principal",ideias:"Banco de ideias",projetos:"Gestão de projetos",atividades:"Gestão de atividades",processos:"Mapeamento de processos",documentos:"Documentação",indicadores:"Indicadores"})[state.page];
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===state.page));
}
function renderIndicators(){
 const d=state.data, count=(k,fn)=>d[k].filter(fn).length;
 const cards=[
 ["Projetos em andamento",count("projetos",x=>x.status==="Em andamento")],
 ["Projetos concluídos",count("projetos",x=>x.status==="Concluído")],
 ["Ideias implementadas",count("ideias",x=>x.status==="Implementada")],
 ["Atividades pendentes",count("atividades",x=>x.status==="Pendente"||x.status==="Em andamento")],
 ["Atividades atrasadas",count("atividades",isLate)],
 ["Processos documentados",d.processos.length],
 ["Melhorias realizadas",count("ideias",x=>x.status==="Implementada")]
 ];
 return `<div class="page-heading"><div><span class="eyebrow">ANÁLISE GERENCIAL</span><h1>Indicadores</h1><p>Indicadores calculados a partir dos registros cadastrados nesta central.</p></div></div><div class="indicator-grid">${cards.map(([l,n])=>`<article class="panel indicator-card"><span>${l}</span><strong>${n}</strong><small>Registros atuais</small></article>`).join("")}</div>`;
}
export function pageHeading(eyebrow,title,desc,action=""){return `<div class="page-heading"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${desc}</p></div><div class="heading-actions">${action}</div></div>`}
export function addButton(type,label="Novo registro"){return `<button class="btn btn-primary" data-add="${type}">＋ ${label}</button>`}
export function openForm(type,id=null){
 const config=TYPES[type];if(!config)return;
 const record=id?state.data[type].find(x=>x.id===id):null;
 state.editing={type,id};
 document.querySelector("#modal-eyebrow").textContent=record?"EDITAR REGISTRO":"NOVO REGISTRO";
 document.querySelector("#modal-title").textContent=record?`Editar ${config.label.toLowerCase()}`:`Cadastrar ${config.label.toLowerCase().slice(0,-1)||config.label}`;
 document.querySelector("#modal-fields").innerHTML=config.fields.map(([key,label,kind,required,opts])=>{
 const value=record?.[key]??"";
 let input=kind==="textarea"?`<textarea id="f-${key}" name="${key}" ${required?"required":""}>${esc(value)}</textarea>`:kind==="select"?`<select id="f-${key}" name="${key}" ${required?"required":""}><option value="">Selecione...</option>${opts.map(o=>`<option ${value===o?"selected":""}>${o}</option>`).join("")}</select>`:`<input id="f-${key}" name="${key}" type="${kind}" value="${esc(value)}" ${required?"required":""}>`;
 return `<div class="field ${kind==="textarea"?"full":""}"><label for="f-${key}">${label}${required?" *":""}</label>${input}</div>`;
 }).join("");
 document.querySelector("#record-modal").showModal();
}
function closeModal(){document.querySelector("#record-modal").close();state.editing=null}
function saveForm(e){
 e.preventDefault();if(!state.editing)return;
 const {type,id}=state.editing,form=e.currentTarget,fd=new FormData(form),record={};
 for(const [key] of TYPES[type].fields)record[key]=String(fd.get(key)||"").trim();
 if(!record[TYPES[type].fields[0][0]]){toast("Preencha o campo obrigatório.",true);return}
 if(id){const i=state.data[type].findIndex(x=>x.id===id);state.data[type][i]={...state.data[type][i],...record,updated_at:new Date().toISOString()};}
 else state.data[type].unshift({id:uid(),...record,created_at:new Date().toISOString()});
 persist();closeModal();render();toast(id?"Registro atualizado.":"Registro cadastrado.");
}
export function askDelete(type,id){state.deleteTarget={type,id};document.querySelector("#confirm-modal").showModal()}
function doDelete(){const {type,id}=state.deleteTarget||{};if(!type)return;state.data[type]=state.data[type].filter(x=>x.id!==id);persist();document.querySelector("#confirm-modal").close();state.deleteTarget=null;render();toast("Registro excluído.");}
export function bindCrud(root=document){
 root.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>openForm(b.dataset.add)));
 root.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>openForm(b.dataset.type,b.dataset.edit)));
 root.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>askDelete(b.dataset.type,b.dataset.delete)));
}
function globalSearch(){
 const input=document.querySelector("#global-search");let box;
 input.addEventListener("input",()=>{
  box?.remove();const q=input.value.trim().toLowerCase();if(!q)return;
  const matches=Object.entries(state.data).flatMap(([type,arr])=>arr.filter(x=>Object.values(x).some(v=>String(v).toLowerCase().includes(q))).slice(0,5).map(x=>({type,x}))).slice(0,10);
  box=document.createElement("div");box.className="global-results";box.innerHTML=matches.length?matches.map(({type,x})=>`<button class="global-result" data-result="${type}" data-id="${x.id}"><strong>${esc(x.titulo||x.nome||"Sem título")}</strong><span>${TYPES[type].label} · ${esc(x.status||x.setor||x.categoria||"Registro")}</span></button>`).join(""):`<div class="empty-inline">Nenhum resultado encontrado.</div>`;
  document.querySelector(".topbar").append(box);
  box.querySelectorAll("[data-result]").forEach(b=>b.addEventListener("click",()=>{state.page=b.dataset.result;render();box.remove();input.value="";}));
 });
 document.addEventListener("click",e=>{if(!e.target.closest(".global-search")&&!e.target.closest(".global-results"))box?.remove()});
 document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();input.focus()}});
}
document.addEventListener("click",e=>{
 const edit=e.target.closest("[data-edit]"); if(edit){openForm(edit.dataset.type,edit.dataset.edit);return}
 const del=e.target.closest("[data-delete]"); if(del){askDelete(del.dataset.type,del.dataset.delete);return}
 const add=e.target.closest("[data-add]"); if(add){openForm(add.dataset.add);return}
 const detail=e.target.closest("[data-detail]"); if(detail){const x=state.data.processos.find(p=>p.id===detail.dataset.detail);if(x)showProcessDetail(x);}
});
function showProcessDetail(x){const modal=document.querySelector("#record-modal");document.querySelector("#modal-eyebrow").textContent="CONSULTA DE PROCESSO";document.querySelector("#modal-title").textContent=x.nome;document.querySelector("#modal-fields").innerHTML=[["Setor",x.setor],["Objetivo",x.objetivo],["Responsável",x.responsavel],["Funcionamento",x.descricao],["Etapas",x.etapas],["Entradas",x.entradas],["Saídas",x.saidas],["Pontos de atenção",x.atencao],["Problemas identificados",x.problemas],["Oportunidades de melhoria",x.melhorias]].map(([k,v])=>`<div class="field full"><label>${k}</label><div class="detail-text">${esc(v||"Não informado")}</div></div>`).join("");document.querySelector(".modal-actions").style.display="none";modal.showModal();document.querySelector("#modal-close").onclick=()=>{modal.close();document.querySelector(".modal-actions").style.display="flex";document.querySelector("#modal-close").onclick=closeModal};}
document.querySelector("#record-form").addEventListener("submit",saveForm);
document.querySelector("#modal-close").addEventListener("click",closeModal);
document.querySelector("#modal-cancel").addEventListener("click",closeModal);
document.querySelector("#confirm-cancel").addEventListener("click",()=>document.querySelector("#confirm-modal").close());
document.querySelector("#confirm-delete").addEventListener("click",doDelete);
document.querySelector("#quick-add").addEventListener("click",()=>openForm(state.page==="dashboard"?"ideias":state.page==="indicadores"?"projetos":state.page));
document.querySelector("#connection-label").textContent=supabaseEnabled?"Supabase configurado":"Armazenamento local";
initNavigation(render);globalSearch();render();
