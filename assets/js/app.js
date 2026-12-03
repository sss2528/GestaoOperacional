import { initNavigation } from "./navigation.js";
import { renderDashboard } from "./dashboard.js";
import { renderIdeias } from "./ideias.js";
import { renderProjetos } from "./projetos.js";
import { renderAtividades } from "./atividades.js";
import { renderProcessos } from "./processos.js";
import { renderDocumentos } from "./documentos.js";
import { supabaseEnabled, supabaseClient } from "./supabase.js";

export const TYPES = {
  ideias:{label:"Ideias",fields:[["titulo","Título da ideia","text",true],["descricao","Descrição","textarea"],["problema","Problema identificado","textarea"],["setor","Setor relacionado","text"],["solucao","Solução proposta","textarea"],["beneficio","Benefício esperado","textarea"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["complexidade","Complexidade","select",false,["Baixa","Média","Alta"]],["responsavel","Responsável","text"],["status","Status","select",true,["Nova","Em análise","Aprovada","Em desenvolvimento","Implementada","Descartada"]]]},
  projetos:{label:"Projetos",fields:[["nome","Nome do projeto","text",true],["descricao","Descrição","textarea"],["objetivo","Objetivo","textarea"],["responsavel","Responsável","text"],["setor","Setor","text"],["data_inicio","Data de início","date"],["prazo","Prazo de conclusão","date"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["status","Status","select",true,["Planejamento","Em andamento","Em revisão","Concluído","Pausado"]],["etapas","Etapas","textarea"],["observacoes","Observações","textarea"]]},
  atividades:{label:"Atividades",fields:[["titulo","Atividade","text",true],["descricao","Descrição","textarea"],["responsavel","Responsável","text"],["prazo","Prazo","date"],["prioridade","Prioridade","select",true,["Baixa","Média","Alta","Crítica"]],["status","Status","select",true,["Pendente","Em andamento","Concluída","Bloqueada"]],["projeto","Projeto relacionado","text"],["observacoes","Observações","textarea"]]},
  processos:{label:"Processos",fields:[["nome","Nome do processo","text",true],["setor","Setor","text"],["objetivo","Objetivo","textarea"],["responsavel","Responsável","text"],["descricao","Descrição do funcionamento","textarea"],["etapas","Etapas","textarea"],["entradas","Entradas necessárias","textarea"],["saidas","Saídas esperadas","textarea"],["atencao","Pontos de atenção","textarea"],["problemas","Problemas identificados","textarea"],["melhorias","Oportunidades de melhoria","textarea"]]},
  documentos:{label:"Documentos",fields:[["titulo","Título do documento","text",true],["categoria","Categoria","select",true,["Procedimento operacional","Manual interno","Instrução de trabalho","Política","Documento de projeto","Registro de melhoria","Outro"]],["descricao","Descrição","textarea"],["responsavel","Responsável","text"],["referencia","Link ou caminho do arquivo","url"],["data","Data do documento","date"]]}
};

const EMPTY=()=>({ideias:[],projetos:[],atividades:[],processos:[],documentos:[]});
const KEY="cgo_records_v1";
export const state={data:EMPTY(),page:"dashboard",view:{projetos:"cards",atividades:"lista"},editing:null,deleteTarget:null,user:null};
let realtimeChannel=null;
const localData=()=>{try{return JSON.parse(localStorage.getItem(KEY))||EMPTY()}catch{return EMPTY()}};
export function persist(){ if(!supabaseEnabled) localStorage.setItem(KEY,JSON.stringify(state.data)); }
export function uid(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
export function esc(v=""){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
export function toast(message,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;document.querySelector("#toast-region").append(el);setTimeout(()=>el.remove(),3200)}
export function fmtDate(v){if(!v)return "—";const d=new Date(v+"T12:00:00");return Number.isNaN(+d)?"—":d.toLocaleDateString("pt-BR")}
export function isLate(item){return item.prazo&&item.status!=="Concluída"&&item.status!=="Concluído"&&new Date(item.prazo+"T23:59:59")<new Date()}

function showAuth(message=""){
 document.querySelector("#app-shell").hidden=true;
 document.querySelector("#auth-screen").hidden=false;
 document.querySelector("#auth-message").textContent=message;
}
function showApp(){document.querySelector("#auth-screen").hidden=true;document.querySelector("#app-shell").hidden=false;const email=state.user?.email||"Usuário";document.querySelector("#user-name").textContent=email;document.querySelector("#user-email").textContent="Conta conectada";document.querySelector("#user-avatar").textContent=email.slice(0,2).toUpperCase();document.querySelector("#connection-label").textContent="Banco compartilhado · Supabase";}
async function loadCloudData(){
 const names=Object.keys(EMPTY());
 const results=await Promise.all(names.map(async table=>{const {data,error}=await supabaseClient.from(table).select("*").order("created_at",{ascending:false});if(error)throw new Error(`${table}: ${error.message}`);return [table,data||[]]}));
 state.data=Object.fromEntries(results);
}
async function refreshCloudData(){try{await loadCloudData();render()}catch(e){toast("Não foi possível sincronizar: "+e.message,true)}}
function subscribeRealtime(){
 if(realtimeChannel)supabaseClient.removeChannel(realtimeChannel);
 realtimeChannel=supabaseClient.channel("cgo-shared-data");
 for(const table of Object.keys(EMPTY())) realtimeChannel=realtimeChannel.on("postgres_changes",{event:"*",schema:"public",table},()=>refreshCloudData());
 realtimeChannel.subscribe();
}
function offerLocalMigration(){
 const local=localData(), localCount=Object.values(local).reduce((n,rows)=>n+(Array.isArray(rows)?rows.length:0),0);
 const cloudCount=Object.values(state.data).reduce((n,rows)=>n+rows.length,0);
 if(!localCount||cloudCount||document.querySelector("#migration-banner"))return;
 const banner=document.createElement("div");banner.id="migration-banner";banner.className="migration-banner";
 banner.innerHTML=`<div><strong>Encontramos ${localCount} registro(s) salvos neste navegador.</strong><span>Se esses são os dados que você deseja levar para o banco compartilhado, importe-os agora.</span></div><button class="btn btn-primary" id="migrate-local">Importar dados locais</button><button class="migration-dismiss" id="dismiss-migration" aria-label="Fechar">×</button>`;
 document.querySelector(".page-content").prepend(banner);
 document.querySelector("#dismiss-migration").onclick=()=>banner.remove();
 document.querySelector("#migrate-local").onclick=async()=>{
  const button=document.querySelector("#migrate-local");button.disabled=true;button.textContent="Importando...";
  try{
   for(const table of Object.keys(EMPTY())){
    const rows=Array.isArray(local[table])?local[table]:[];
    if(!rows.length)continue;
    const payload=rows.map(({id,created_at,...fields})=>({...fields,user_id:state.user.id,...(created_at?{created_at}:{})}));
    const {error}=await supabaseClient.from(table).insert(payload);if(error)throw new Error(`${table}: ${error.message}`);
   }
   await loadCloudData();banner.remove();render();toast("Dados locais importados para o banco compartilhado.");
  }catch(err){toast("A importação não foi concluída: "+err.message,true);button.disabled=false;button.textContent="Tentar novamente"}
  };
 }
async function enterApp(){
 if(!supabaseEnabled || !supabaseClient){showAuth("Não foi possível iniciar a conexão com o Supabase. Verifique sua conexão com a internet e a configuração do projeto.");return}
 try{
  const {data:{session},error}=await supabaseClient.auth.getSession();
  if(error)throw error;
  if(!session){showAuth();return}
  state.user=session.user;
  await loadCloudData();showApp();subscribeRealtime();render();offerLocalMigration();
 }catch(e){showAuth("Falha ao conectar/carregar o banco: "+(e.message||"erro desconhecido"))}
}

export function render(){
 const page=document.querySelector("#page-content");
 const map={dashboard:renderDashboard,ideias:renderIdeias,projetos:renderProjetos,atividades:renderAtividades,processos:renderProcessos,documentos:renderDocumentos,indicadores:renderIndicators};
 page.innerHTML=(map[state.page]||renderDashboard)();
 document.querySelector("#page-breadcrumb").textContent=({dashboard:"Painel principal",ideias:"Banco de ideias",projetos:"Gestão de projetos",atividades:"Gestão de atividades",processos:"Mapeamento de processos",documentos:"Documentação",indicadores:"Indicadores"})[state.page];
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===state.page));
}
function renderIndicators(){const d=state.data,count=(k,fn)=>d[k].filter(fn).length;const cards=[["Projetos em andamento",count("projetos",x=>x.status==="Em andamento")],["Projetos concluídos",count("projetos",x=>x.status==="Concluído")],["Ideias implementadas",count("ideias",x=>x.status==="Implementada")],["Atividades pendentes",count("atividades",x=>x.status==="Pendente"||x.status==="Em andamento")],["Atividades atrasadas",count("atividades",isLate)],["Processos documentados",d.processos.length],["Melhorias realizadas",count("ideias",x=>x.status==="Implementada")]];return `<div class="page-heading"><div><span class="eyebrow">ANÁLISE GERENCIAL</span><h1>Indicadores</h1><p>Indicadores calculados a partir dos registros compartilhados da central.</p></div></div><div class="indicator-grid">${cards.map(([l,n])=>`<article class="panel indicator-card"><span>${l}</span><strong>${n}</strong><small>Registros atuais</small></article>`).join("")}</div>`}
export function pageHeading(eyebrow,title,desc,action=""){return `<div class="page-heading"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${desc}</p></div><div class="heading-actions">${action}</div></div>`}
export function addButton(type,label="Novo registro"){return `<button class="btn btn-primary" data-add="${type}">＋ ${label}</button>`}
export function openForm(type,id=null){const config=TYPES[type];if(!config)return;document.querySelector("#record-modal").classList.remove("detail-mode");const record=id?state.data[type].find(x=>x.id===id):null;state.editing={type,id};document.querySelector("#modal-eyebrow").textContent=record?"EDITAR REGISTRO":"NOVO REGISTRO";document.querySelector("#modal-title").textContent=record?`Editar ${config.label.toLowerCase()}`:`Cadastrar ${config.label.toLowerCase().slice(0,-1)||config.label}`;document.querySelector("#record-message").textContent="";document.querySelector("#modal-fields").innerHTML=config.fields.map(([key,label,kind,required,opts])=>{const value=record?.[key]??"";let input=kind==="textarea"?`<textarea id="f-${key}" name="${key}" ${required?"required":""}>${esc(value)}</textarea>`:kind==="select"?`<select id="f-${key}" name="${key}" ${required?"required":""}><option value="">Selecione...</option>${opts.map(o=>`<option ${value===o?"selected":""}>${o}</option>`).join("")}</select>`:`<input id="f-${key}" name="${key}" type="${kind}" value="${esc(value)}" ${required?"required":""}>`;return `<div class="field ${kind==="textarea"?"full":""}"><label for="f-${key}">${label}${required?" *":""}</label>${input}</div>`}).join("");const actions=document.querySelector(".modal-actions");actions.innerHTML='<button type="button" class="btn btn-ghost" id="modal-cancel">Cancelar</button><button type="submit" class="btn btn-primary">Salvar registro</button>';document.querySelector("#modal-cancel").addEventListener("click",closeModal);actions.style.display="flex";document.querySelector("#record-modal").showModal()}
function closeModal(){document.querySelector("#record-modal").close();state.editing=null}
async function saveForm(e){
 e.preventDefault();
 if(!state.editing)return;
 const form=e.currentTarget;
 const {type,id}=state.editing;
 const fd=new FormData(form);
 const record={};
 for(const [key,,kind] of TYPES[type].fields){
  const value=String(fd.get(key)||"").trim();
  // Campos de data vazios devem ser enviados como NULL, nunca como string vazia.
  record[key]=kind==="date"?(value||null):value;
 }
 if(!record[TYPES[type].fields[0][0]]){toast("Preencha o campo obrigatório.",true);return}
 const submit=form.querySelector('[type="submit"]');
 const originalLabel=submit.textContent;
 const message=document.querySelector("#record-message");
 submit.disabled=true;submit.textContent="Salvando...";message.textContent="";
 try{
  if(!supabaseEnabled || !supabaseClient)throw new Error("A conexão com o Supabase não está disponível. O registro não foi salvo.");
  if(!state.user)throw new Error("Sua sessão expirou. Entre novamente para salvar.");
  {
   let result;
   if(id) result=await supabaseClient.from(type).update(record).eq("id",id).select("*").single();
   else result=await supabaseClient.from(type).insert({...record,user_id:state.user.id}).select("*").single();
   if(result.error)throw result.error;
   if(!result.data)throw new Error("O banco não confirmou a gravação. Verifique as permissões da tabela.");
   await loadCloudData();
  }
  closeModal();render();toast(id?"Registro atualizado e sincronizado.":"Registro salvo e sincronizado com sucesso.");
 }catch(err){
  const detail=err?.message||err?.details||"Verifique sua conexão e as permissões do banco.";
  message.textContent="Não foi possível salvar: "+detail;
  toast("Erro ao salvar: "+detail,true);
 }finally{submit.disabled=false;submit.textContent=originalLabel}
}
export function askDelete(type,id){state.deleteTarget={type,id};document.querySelector("#confirm-modal").showModal()}
async function doDelete(){const {type,id}=state.deleteTarget||{};if(!type)return;const btn=document.querySelector("#confirm-delete");btn.disabled=true;try{if(supabaseEnabled){const {error}=await supabaseClient.from(type).delete().eq("id",id);if(error)throw error;await loadCloudData()}else{state.data[type]=state.data[type].filter(x=>x.id!==id);persist()}document.querySelector("#confirm-modal").close();state.deleteTarget=null;render();toast("Registro excluído.")}catch(err){toast("Erro ao excluir: "+(err.message||"verifique suas permissões"),true)}finally{btn.disabled=false}}
function globalSearch(){const input=document.querySelector("#global-search");let box;input.addEventListener("input",()=>{box?.remove();const q=input.value.trim().toLowerCase();if(!q)return;const matches=Object.entries(state.data).flatMap(([type,arr])=>arr.filter(x=>Object.values(x).some(v=>String(v).toLowerCase().includes(q))).slice(0,5).map(x=>({type,x}))).slice(0,10);box=document.createElement("div");box.className="global-results";box.innerHTML=matches.length?matches.map(({type,x})=>`<button class="global-result" data-result="${type}" data-id="${x.id}"><strong>${esc(x.titulo||x.nome||"Sem título")}</strong><span>${TYPES[type].label} · ${esc(x.status||x.setor||x.categoria||"Registro")}</span></button>`).join(""):`<div class="empty-inline">Nenhum resultado encontrado.</div>`;document.querySelector(".topbar").append(box);box.querySelectorAll("[data-result]").forEach(b=>b.addEventListener("click",()=>{state.page=b.dataset.result;render();box.remove();input.value="";showRecordDetail(b.dataset.result,b.dataset.id)}))});document.addEventListener("click",e=>{if(!e.target.closest(".global-search")&&!e.target.closest(".global-results"))box?.remove()});document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();input.focus()}})}
export function showRecordDetail(type,id){
 document.querySelector("#record-modal").classList.add("detail-mode");
 const config=TYPES[type],record=state.data[type]?.find(item=>item.id===id);if(!config||!record)return;
 const title=record.titulo||record.nome||record.categoria||config.label;
 document.querySelector("#modal-eyebrow").textContent=`CONSULTA · ${config.label.toUpperCase()}`;
 document.querySelector("#modal-title").textContent=title;
 document.querySelector("#record-message").textContent="";
 document.querySelector("#modal-fields").innerHTML=config.fields.map(([key,label,kind])=>{
  const value=record[key];const shown=kind==="date"?fmtDate(value):String(value??"").trim();
  return `<div class="field ${kind==="textarea"||shown.length>75?"full":""}"><label>${esc(label)}</label><div class="detail-text">${esc(shown||"Não informado")}</div></div>`;
 }).join("");
 const actions=document.querySelector(".modal-actions");actions.style.display="flex";
 actions.innerHTML=`<button type="button" class="btn btn-ghost" id="detail-close">Fechar</button><button type="button" class="btn btn-primary" id="detail-edit" data-type="${type}" data-id="${esc(id)}">Editar registro</button>`;
 document.querySelector("#record-modal").showModal();
}

document.addEventListener("click",e=>{
 const detailEdit=e.target.closest("#detail-edit");if(detailEdit){closeModal();openForm(detailEdit.dataset.type,detailEdit.dataset.id);return}
 if(e.target.closest("#detail-close")){closeModal();return}
 const edit=e.target.closest("[data-edit]");if(edit){openForm(edit.dataset.type,edit.dataset.edit);return}
 const del=e.target.closest("[data-delete]");if(del){askDelete(del.dataset.type,del.dataset.delete);return}
 const add=e.target.closest("[data-add]");if(add){openForm(add.dataset.add);return}
 const detail=e.target.closest("[data-detail-type][data-detail-id]");if(detail){showRecordDetail(detail.dataset.detailType,detail.dataset.detailId)}
});
document.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const target=e.target.closest("[data-detail-type][data-detail-id]");if(!target||e.target.closest("button,a,input,select,textarea"))return;e.preventDefault();showRecordDetail(target.dataset.detailType,target.dataset.detailId)});
document.querySelector("#record-form").addEventListener("submit",saveForm);
document.querySelector("#modal-close").addEventListener("click",closeModal);
document.querySelector("#modal-cancel").addEventListener("click",closeModal);
document.querySelector("#confirm-cancel").addEventListener("click",()=>document.querySelector("#confirm-modal").close());
document.querySelector("#confirm-delete").addEventListener("click",doDelete);
document.querySelector("#quick-add").addEventListener("click",()=>openForm(["dashboard","indicadores"].includes(state.page)?"ideias":state.page));
document.querySelector("#logout-button").addEventListener("click",()=>document.querySelector("#logout-confirm-modal").showModal());
document.querySelector("#logout-cancel").addEventListener("click",()=>document.querySelector("#logout-confirm-modal").close());
document.querySelector("#logout-confirm").addEventListener("click",async()=>{
 const button=document.querySelector("#logout-confirm");button.disabled=true;button.textContent="Saindo...";
 try{
  if(!supabaseEnabled)throw new Error("A autenticação do Supabase não está configurada neste site.");
  const {error}=await supabaseClient.auth.signOut();if(error)throw error;
  state.user=null;state.data=EMPTY();
  if(realtimeChannel){await supabaseClient.removeChannel(realtimeChannel);realtimeChannel=null}
  document.querySelector("#logout-confirm-modal").close();showAuth("Você saiu da Central com segurança.");
 }catch(err){toast("Não foi possível sair: "+(err.message||"tente novamente"),true)}
 finally{button.disabled=false;button.textContent="Sim, sair"}
});
document.querySelector("#auth-form").addEventListener("submit",async e=>{e.preventDefault();const email=document.querySelector("#auth-email").value.trim(),password=document.querySelector("#auth-password").value,button=document.querySelector("#auth-submit");button.disabled=true;document.querySelector("#auth-message").textContent="Conectando...";try{if(!supabaseEnabled||!supabaseClient)throw new Error("A biblioteca/conexão do Supabase não carregou. Verifique o acesso à internet ou bloqueios de CDN.");const {error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;await enterApp()}catch(err){document.querySelector("#auth-message").textContent=err.message||"Não foi possível entrar."}finally{button.disabled=false}});
document.querySelector("#connection-label").textContent="Conectando ao banco...";
initNavigation(render);globalSearch();
if(supabaseEnabled && supabaseClient){supabaseClient.auth.onAuthStateChange((_event,session)=>{if(!session){state.user=null;state.data=EMPTY();showAuth()} });enterApp()}else{showAuth("A conexão com o Supabase não foi carregada. Confira sua internet e se o CDN não está bloqueado.")}
