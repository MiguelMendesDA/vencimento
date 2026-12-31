import './AppUpdates.js';
import {monthlyCashback} from './Cashback.js';
import {scanInvoiceCrops} from './InvoicePhoto.js';
import { youngWithholding } from './IRSJovem.js';
import {activityEstimate,activityUI,activitySettings,editActivity,privatePaymentFields,readPrivatePayment,syncPrivatePayment} from './MainActivity.js';
import {RemunerationTable} from './VencimentoModels.js';
document.addEventListener('click',event=>{const b=event.target.closest('[data-act^="activity:"]');if(!b)return;event.preventDefault();event.stopImmediatePropagation();editActivity(state,b.dataset.act,{edit,field,uid});},true);
import { analyticsView } from './ShiftAnalytics.js';
'use strict';
import {editPrevention} from './PreventionSettings.js';
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-prevention]');
  if(button)editPrevention(state,button.dataset.prevention,{edit,field});
});
import {cycle as siadapCycle, reviewPoints} from './SiadapRules.js';
import { settingsView, saveSettings, editConfiguration } from './SettingsView.js';
import { ShiftType, ShiftEntry, SalarySettings } from './VencimentoModels.js';
import { MunicipalHoliday } from './SupportModels.js';
import { PayslipMonthlyEstimator } from './PayslipMonthlyEstimate.js';
import { SupplementCalculator } from './SupplementCalculator.js';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), money=v=>Number(v||0).toLocaleString('pt-PT',{style:'currency',currency:'EUR'}), n=v=>Number(v)||0, dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, today=dateKey(new Date()), uid=()=>crypto.randomUUID?.()||String(Date.now()+Math.random());
const defaultFinanceCategories=['Casa','Alimentação','Transportes','Saúde','Família','Lazer','Telecomunicações','Subscrições','Poupança','Outros'];
const defaults=()=>({version:1,shifts:[{code:'F',name:'Folga',color:'#27AE60',start:'00:00',end:'00:00'},{code:'FER',name:'Férias',color:'#7F8C8D',start:'00:00',end:'00:00'},{code:'FAL',name:'Falta',color:'#C0392B',start:'00:00',end:'00:00'}],entries:{},finance:[],financeCategories:defaultFinanceCategories,financeMerchants:[],financeBudgets:{},goals:[],reviews:[],usage:[],holidays:[],settings:{name:'',profession:'Enfermagem',base:0,meal:0,irs:0,extraIrs:0,ss:0,other:0,vac:'não',christmas:'não',vacMonth:6,christmasMonth:11,onboardingSeen:false},adjustments:{}});
let state=defaults();try{const raw=localStorage.getItem('vencimento-v1') ?? localStorage.getItem('shiftly-v1');if(raw)state=JSON.parse(raw)}catch(e){alert('Não foi possível ler os dados locais.')}const initialState=defaults();state={...initialState,...(state&&typeof state==='object'?state:{}),settings:{...initialState.settings,...(state?.settings&&typeof state.settings==='object'?state.settings:{})}};for(const key of ['shifts','finance','goals','reviews','usage','holidays'])if(!Array.isArray(state[key]))state[key]=initialState[key];if(!state.entries||typeof state.entries!=='object'||Array.isArray(state.entries))state.entries={};if(!state.adjustments||typeof state.adjustments!=='object'||Array.isArray(state.adjustments))state.adjustments={};let tab=0,month=new Date(),onboardingDismissed=false;month.setDate(1);const save=(message = 'Alterações guardadas')=>{let saved = false;
  try {
    localStorage.setItem('vencimento-v1', JSON.stringify(state));
    saved = true;
  } catch {
    alert('Não foi possível guardar. Exporta uma cópia de segurança.');
  }
  render();
  if (saved) {
    const status = $('status');
    status.textContent = message;
    clearTimeout(save.statusTimer);
    save.statusTimer = setTimeout(() => { status.textContent = ''; }, 2500);
  }};const mk=()=>dateKey(month).slice(0,7),prev=()=>dateKey(new Date(month.getFullYear(),month.getMonth()-1,1)).slice(0,7), rows=(key)=>Object.entries(state.entries).filter(([d])=>d.startsWith(key)), shift=c=>state.shifts.find(s=>s.code===c), hours=s=>{if(!s||['F','FER','FAL'].includes(s.code))return 0;let a=s.start.split(':').map(Number),b=s.end.split(':').map(Number);return ((b[0]*60+b[1]-a[0]*60-a[1]+1440)%1440)/60}, entryHours=e=>hours(shift(e.code))+hours(shift(e.second)), totalHours=r=>r.reduce((a,[d,e])=>a+entryHours(e),0);
const tabs=['Horário','Finanças','Recibo','SIADAP','Definições'],icons=['▦','▤','€','☑','⚙'];
const buttonIcons={'Hoje':'📍','Alterar próximo recebimento':'📅','Editar rendimento':'✏️','Remover rendimento':'🗑️','Adicionar rendimento':'➕','Definir orçamento':'🎯','Categorias':'🏷️','Ajustes manuais':'🛠️','Exportar cópia JSON':'📤','Importar cópia JSON':'📥','Apagar dados':'🗑️','Gerir turnos':'🕒','Feriados municipais':'📅','Exportar calendário':'📤','Autorizar notificações':'🔔','Exportar turnos com lembretes':'📤','Autorizar notificações':'🔔','+ Movimento':'➕','+ Objetivo':'🎯','+ Avaliação':'📝','+ Registar progressão':'📈','+ Registar turno':'➕'};
const monthYearLabel=date=>{const value=date.toLocaleDateString('pt-PT',{month:'long',year:'numeric'});return value.charAt(0).toUpperCase()+value.slice(1).replace(/\bde\b/gi,'de');}, row=(a,b)=>`<div class="row"><span>${a}</span><strong>${b}</strong></div>`, card=(title,body)=>`<section><h2>${title}</h2>${body}</section>`, metric=(a,b)=>`<section><small>${a}</small><strong>${b}</strong></section>`, btn=(a,act,cls='')=>{const icon=buttonIcons[a]||(/^\+ /.test(a)?'➕':'');return `<button class="${cls}${icon?' emoji-action':''}" data-act="${esc(act)}"${icon?` aria-label="${esc(a)}" title="${esc(a)}"`:''}>${icon?`<span aria-hidden="true">${icon}</span><span class="sr-only">${a}</span>`:a}</button>`}, monthBar=()=>`<section class="month">${'<button data-act="prev" aria-label="Mês anterior" title="Mês anterior">‹</button>'}<strong aria-live="polite">${monthYearLabel(month)}</strong>${btn('Hoje','today')}${'<button data-act="next" aria-label="Mês seguinte" title="Mês seguinte">›</button>'}</section>`;
function field(name,label,type='text',value='',opts=[]){return {name,label,type,value,opts}}
async function shareApp(copyOnly=false){
  const status=$('share-app-status');
  if(!status)return;
  const url=new URL('./',window.location.href).href;
  const message='Organiza os teus turnos, recibos e finanças com a app Vencimento.\n\n📲 Para instalar no iPhone ou Android, abre o link e vai a Definições → Instalação. Aí encontras as instruções passo a passo.';
  const shareText=message+'\n\n'+url;
  status.textContent='';
  try{
    if(!copyOnly&&typeof navigator.share==='function'){
      await navigator.share({title:'Vencimento',text:message,url});
      status.textContent='Obrigado por partilhares a app! 💙';
    }else{
      await navigator.clipboard.writeText(copyOnly?url:shareText);
      status.textContent=(copyOnly?'Link copiado!':'Mensagem e link copiados!')+' Obrigado por ajudares a divulgar a app. 💙';
    }
  }catch(error){
    if(error.name==='AbortError')return;
    status.textContent='Não foi possível concluir. Podes copiar abaixo: ';
    const link=document.createElement('textarea');
    link.readOnly=true;link.value=copyOnly?url:shareText;link.setAttribute('aria-label','Conteúdo para partilhar');
    status.append(link);link.focus();link.select();
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act="share-app"], [data-act="copy-app-link"]');
  if(button)void shareApp(button.dataset.act==='copy-app-link');
});
function editSiadapReview(id){
  const old=state.reviews.find(r=>r.id===id)||{};
  edit('Avaliação SIADAP',[
    field('year','Ano da avaliação','number',old.year||new Date().getFullYear()),
    field('years','Anos contabilizados','select',old.years??'2',['1','2']),
    field('classification','Menção homologada','select',old.classification||'',[]),
    field('score','Nota quantitativa (0–5)','number',old.score??0),
    field('objectives','Objetivos','text',old.objectives||''),
    field('action','Ação','select','Guardar',['Guardar',...(old.id?['Apagar']:[])])
  ],v=>{
    if(v.action==='Apagar'){state.reviews=state.reviews.filter(r=>r.id!==id);return;}
    const rule=siadapCycle(v.year);
    if(!Number.isInteger(Number(v.year))||Number(v.year)<1900||Number(v.score)<0||Number(v.score)>5){alert('Indica um ano válido e uma nota entre 0 e 5.');return false;}
    if(state.reviews.some(r=>r.id!==id&&siadapCycle(r.year).start===rule.start)){alert('Já existe uma avaliação neste ciclo. Edita o registo existente.');return false;}
    delete v.action;
    state.reviews=state.reviews.filter(r=>r.id!==id);
    state.reviews.push({...old,...v,year:rule.start,years:rule.biennial?v.years:'1',id:old.id||uid()});
  });
  const form=$('form'),note=document.createElement('p');note.className='notice';note.setAttribute('role','status');$('fields').prepend(note);
  const sync=()=>{
    const rule=siadapCycle(form.elements.year.value),select=form.elements.classification,selected=select.value||old.classification;
    select.innerHTML=Object.entries(rule.mentions).map(([label,points])=>`<option value="${esc(label)}">${esc(label)} · ${points} pts</option>`).join('');
    select.value=selected in rule.mentions?selected:Object.keys(rule.mentions)[2];
    form.elements.years.closest('label').style.display=rule.biennial?'':'none';
    note.textContent='Ciclo '+rule.label+' · '+(rule.biennial?'Bienal. Um ano contabiliza metade dos pontos.':'Anual.')+' Pontos: '+reviewPoints({year:rule.start,classification:select.value,years:form.elements.years.value});
  };
  $('fields').oninput=sync;$('fields').onchange=sync;sync();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act^="review:"]');
  if(!button)return;
  event.preventDefault();event.stopImmediatePropagation();editSiadapReview(button.dataset.act.split(':')[1]);
},true);

const gettingStartedPages=[
  ['Conhece a app','Usa as cinco áreas na barra inferior para navegar.',[
    ['▦ Horário','Regista os dias de trabalho, folgas e atividades.'],
    ['▤ Finanças','Organiza movimentos, orçamentos e objetivos de poupança.'],
    ['€ Recibo','Consulta a estimativa e abre as linhas expansíveis para perceber os valores.'],
    ['☑ SIADAP','Regista avaliações e acompanha os pontos e a progressão.'],
    ['⚙ Definições','Configura o perfil, remuneração, taxas, empregos adicionais e avisos.']]],
  ['Cria turnos e preenche o horário','Criar um tipo de turno e atribuí-lo a um dia são dois passos diferentes.',[
    ['1 · Cria os teus tipos de turno','Em Horário → 🕒 Gerir turnos → ➕, adiciona Manhã, Tarde, Noite ou outros horários. Repete para cada turno. Também encontras Gerir turnos em Definições → Horário.'],
    ['2 · Regista os dias','Toca num dia do calendário e escolhe o turno principal. Podes indicar um segundo turno, horas extra e atividades pagas.'],
    ['3 · Preenche vários dias','Usa 👆 Selecionar vários dias, marca os dias e toca em ✅ Aplicar turno.'],
    ['Altera um turno','Abre 🕒 Gerir turnos e toca no turno que queres editar. Folga, Férias e Falta já existem.']]],
  ['Percebe os ícones','Cada ícone corresponde a uma ação. Nos formulários, confirma as alterações antes de sair.',[
    ['➕ Adicionar · ✏️ Editar','Cria um registo ou altera um existente.'],
    ['💾 Guardar · 🗑️ Apagar','Guarda o formulário ou remove o registo selecionado.'],
    ['‹ / › Mudar mês · 📍 Hoje','Navega entre meses ou regressa ao mês atual.'],
    ['📅 Calendário · 📤 Exportar · 📥 Importar','O significado depende da secção: por exemplo, feriados municipais no Horário, exportação de calendário ou cópias de segurança nas Definições.']]],
  ['Configura os valores do recibo','Em ⚙ Definições, guarda cada secção com 💾 depois de editar.',[
    ['Remuneração e IRS e taxas','Revê o tipo de emprego, salário, horários diurnos e noturnos e taxas utilizadas na estimativa.'],
    ['Alimentação e subsídios','Configura a alimentação e a forma de pagamento dos subsídios de férias e de Natal.'],
    ['Empregos adicionais','Configura os empregos e os respetivos turnos e regras antes de registar trabalho em acumulação.'],
    ['€ Recibo','Depois de preencher o Horário, consulta o recibo e o detalhe dos suplementos. É uma estimativa baseada nos teus registos e configurações.']]],
  ['Explora as outras ferramentas','Podes voltar a este guia pelo botão ? no topo da app sempre que precisares.',[
    ['▤ Finanças','Adiciona movimentos, organiza categorias e define orçamentos e objetivos.'],
    ['☑ SIADAP','Adiciona avaliações e regista os pontos utilizados nas progressões.'],
    ['🔔 Avisos e calendários','Configura os lembretes nas Definições. Para avisos com a app fechada, exporta os turnos com lembretes e importa-os no teu calendário.'],
    ['Instalação e cópias de segurança','Consulta as instruções de instalação nas Definições. Exporta uma cópia JSON para guardar os teus dados e usa Importar cópia JSON para os recuperar.']]],
  ['Analytics · Análise dos turnos','Toca em 📊 no topo da app para conhecer o teu ritmo de trabalho no emprego principal.',[
    ['O teu mês em perspetiva','Usa as setas para mudar de mês. Consulta as horas registadas, a distribuição dos turnos, as noites e os fins de semana.'],
    ['Explora os gráficos','O mapa de intensidade mostra os dias mais preenchidos: toca num dia para consultar o horário. Vê também em que dias da semana trabalhas mais e a duração dos turnos.'],
    ['Compara com o teu histórico','Escolhe uma janela de 3, 6 ou 12 meses anteriores. Confirma os meses completos para os incluir nas médias; marca um mês como completo apenas depois de conferir todos os dias.'],
    ['Lê as comparações com contexto','Um horário parcial pode incluir turnos planeados. Os comentários são calculados na app a partir dos teus registos, sem IA generativa. Para começar, regista turnos e confirma pelo menos um mês anterior completo.']]],
  ['Finanças · Os primeiros passos','Abre 💶 Finanças na barra inferior. Começa por confirmar os rendimentos e registar uma despesa.',[
    ['1 · Confirma o período','Os totais vão de um recebimento até à véspera do seguinte. Em Entre recebimentos, usa 📅 Alterar próximo recebimento para ajustar a data. Sem datas definidas, a app usa o dia 23.'],
    ['2 · Confirma quanto recebeste','Em Rendimentos do agregado → ✏️ Editar rendimento, indica o valor e a data reais. Deixa o valor vazio para usar a estimativa do recibo. Se necessário, adiciona também o rendimento do companheiro.'],
    ['3 · Adiciona um movimento','Em Movimentos do período → ➕, escolhe Despesa, Rendimento, Poupança ou Investimento. Preenche a data e o valor; numa despesa, indica também a descrição e a categoria. Toca em 💾 para guardar.'],
    ['4 · Usa uma fatura ou edita depois','Ao criar um movimento, toca em 📷 para ler o QR Code da fatura. Confirma os dados antes de guardar. Para corrigir um movimento existente, toca na respetiva linha.']]],
  ['Finanças · Organiza e acompanha','Depois dos primeiros movimentos, configura as despesas habituais e acompanha o que tens disponível.',[
    ['Despesas recorrentes e pagamentos','Ao registar uma despesa habitual, marca Despesa fixa e escolhe a periodicidade mensal ou semanal. Indica se é paga por débito direto ou cartão de crédito. As despesas fixas previstas também entram nos totais.'],
    ['Categorias e orçamento','Usa 🏷️ Categorias em Movimentos do período para organizar as despesas. Em Orçamento do período → 🎯 Definir orçamento, indica o limite de despesas e acompanha quanto resta ou quanto o ultrapassaste.'],
    ['Saldo e evolução','O saldo previsto desconta despesas, poupança e investimentos aos rendimentos. Consulta o calendário de despesas, os valores por pagar, o total do cartão de crédito e as estatísticas para perceber a evolução.'],
    ['Objetivos de poupança','Em Objetivos de poupança → 🎯, cria uma meta com nome, valor pretendido e valor já acumulado. Toca no objetivo para atualizar o progresso; registar um movimento de poupança não atualiza automaticamente esse valor.']]]
];
function showGettingStarted(page=0){
  const [title,intro,items]=gettingStartedPages[page];
  const form=$('form'),actions=form.querySelector('.actions');
  $('modal').classList.add('guide-modal');
  const alignIcons=text=>text.replace(/[▦▤€☑⚙]\uFE0F? (Horário|Finanças|Recibo|SIADAP|Definições)/g,(_,label)=>`${icons[tabs.indexOf(label)]} ${label}`);
  const displayItems=page===0?tabs.map(label=>items.find(([heading])=>heading.endsWith(label))):items;
  $('dialogTitle').textContent=title;
  let closeButton=form.querySelector('[data-guide-close]');
  if(!closeButton){
    closeButton=document.createElement('button');
    closeButton.type='button';
    closeButton.className='guide-close';
    closeButton.dataset.guide='close';
    closeButton.dataset.guideClose='true';
    closeButton.setAttribute('aria-label','Fechar guia');
    closeButton.title='Fechar guia';
    closeButton.textContent='×';
    closeButton.onclick=()=>$('modal').close();
    form.insertBefore(closeButton,$('fields'));
  }
  $('fields').innerHTML=`<div class="guide-progress"><span>GUIA DA APP</span><span>${page+1} / ${gettingStartedPages.length}</span></div><div class="guide-track" aria-hidden="true">${gettingStartedPages.map((_,index)=>`<i class="${index<=page?'reached':''}"></i>`).join('')}</div><p class="guide-intro">${alignIcons(intro)}</p>${page===0?`<div class="guide-toolbar" aria-label="Áreas da barra de navegação">${tabs.map((label,index)=>`<div><span aria-hidden="true">${icons[index]}</span><small>${label}</small></div>`).join('')}</div>`:''}<div class="getting-started">${displayItems.map(([heading,body],index)=>{const label=tabs.find(label=>heading.endsWith(label));const icon=label?icons[tabs.indexOf(label)]:page===1?String(index+1):['','', '✦','⚙️','✦','📊','💶','💶'][page];return `<section class="guide-card"><span class="guide-card-icon" aria-hidden="true">${icon}</span><div><h3>${label||alignIcons(heading).replace(/^\d · /,'')}</h3><p>${alignIcons(body)}</p></div></section>`;}).join('')}</div>`;
  actions.querySelectorAll('[data-act],[data-onboarding],[data-guide]').forEach(button=>button.remove());
  const submit=form.querySelector('[type="submit"]');
  submit.hidden=false;submit.textContent=page===gettingStartedPages.length-1?'✓':'→';submit.setAttribute('aria-label',page===gettingStartedPages.length-1?'Concluir guia':'Próximo passo');submit.title=submit.getAttribute('aria-label');
  $('cancel').hidden=true;
  if(page>0){const back=document.createElement('button');back.type='button';back.dataset.guide='back';back.className='guide-back';back.textContent='←';back.setAttribute('aria-label','Passo anterior');back.title='Passo anterior';back.onclick=()=>showGettingStarted(page-1);actions.prepend(back);}
  form.onsubmit=event=>{event.preventDefault();if(page<gettingStartedPages.length-1)showGettingStarted(page+1);else $('modal').close();};
  $('modal').onclose=()=>{$('modal').classList.remove('guide-modal');form.querySelectorAll('[data-guide]').forEach(button=>button.remove());submit.textContent='💾';submit.setAttribute('aria-label','Guardar');submit.title='Guardar';$('cancel').hidden=false;$('cancel').textContent='Cancelar';$('modal').onclose=null;};
  if(!$('modal').open)$('modal').showModal();
  $('dialogTitle').tabIndex=-1;$('dialogTitle').focus();$('modal').scrollTop=0;
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-act="getting-started"]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();showGettingStarted();},true);
function onboardingNeeded(){const s=state.settings||{};return !s.onboardingComplete&&!s.name&&!n(s.base)&&!Object.keys(state.entries||{}).length;}
document.addEventListener('change',e=>{if(e.target.name?.startsWith('activity_'))syncPrivatePayment(e.target.form);});
function showOnboarding(step=0,draft={}){
  if(!state.settings.onboardingSeen){state.settings.onboardingSeen=true;try{localStorage.setItem('vencimento-v1',JSON.stringify(state))}catch{}}
  const form=$('form'),actions=form.querySelector('.actions'),fields=$('fields');
  $('modal').classList.add('onboarding-modal');
  fields.oninput=null;fields.onchange=null;
  $('modal').onclose=()=>{
    $('modal').classList.remove('onboarding-modal');
    actions.querySelectorAll('[data-onboarding]').forEach(button=>button.remove());
    const submit=form.querySelector('[type="submit"]');
    submit.textContent='💾';submit.setAttribute('aria-label','Guardar');submit.title='Guardar';
    $('cancel').hidden=false;
    $('modal').onclose=null;
  };
  const steps=[
    {title:'Vamos configurar a app',intro:'Em três passos deixamos o Vencimento pronto para estimar o teu recibo.',fields:[['name','Como te chamas?','text',state.settings.name||''],['profession','Profissão','select','Enfermagem',['Enfermagem']]],button:'Continuar'},
    {title:'Remuneração e descontos',intro:'Indica valores aproximados. Podes alterá-los mais tarde em Definições.',fields:[['base','Salário base mensal (€)','number',state.settings.base||''],['weeklyHours','Horas semanais','number',state.settings.weeklyHours||35],['baseRValue','Valor hora (€)','number',state.settings.baseRValue||''],['meal','Subsídio de alimentação por dia (€)','number',state.settings.meal||''],['irs','IRS principal (%)','number',state.settings.irs||''],['ss','Segurança Social (%)','number',state.settings.ss||11]],button:'Continuar'},
    {title:'O teu primeiro turno',intro:'Dá um nome ao teu turno habitual. Os restantes podem ser adicionados mais tarde.',fields:[['code','Código do turno','text','M'],['shiftName','Nome do turno','text','Manhã'],['start','Hora de início','time','08:00'],['end','Hora de fim','time','16:00']],button:'Rever configuração'},
    {title:'Tudo pronto para começar',intro:'Confirma os valores. Ao guardar, vamos mostrar-te onde adicionar mais turnos, o significado dos ícones e as outras ferramentas.',fields:[],button:'Guardar e conhecer a app'}
  ][step];
  $('dialogTitle').textContent=steps.title;
  fields.innerHTML=`<p class="onboarding-intro">${steps.intro}</p><p class="onboarding-progress">Passo ${step+1} de 3</p>`+steps.fields.map(([name,label,type,value,opts])=>`<label>${esc(label)}${type==='select'?`<select name="${name}">${opts.map(o=>`<option value="${esc(o)}" ${String(o)===String(draft[name]??value)?'selected':''}>${esc(o)}</option>`).join('')}</select>`:`<input name="${name}" type="${type}" value="${esc(draft[name]??value)}" ${type==='number'?'step="any"':''}>`}</label>`).join('');
  fields.querySelector('.onboarding-progress').outerHTML=`<ol class="onboarding-steps" aria-label="Progresso">${['Perfil','Valores','Turno','Resumo'].map((label,index)=>`<li ${index===step?'aria-current="step"':''} class="${index<=step?'reached':''}"><span>${index<step?'✓':index+1}</span>${label}</li>`).join('')}</ol>`;
  if(step===3)fields.insertAdjacentHTML('beforeend',`<div class="onboarding-review">${row('Nome',esc(draft.name))}${row('Profissão',esc(draft.profession))}${row('Salário base',money(draft.base))}${row('Horas semanais',esc(draft.weeklyHours))}${row('Alimentação por dia',money(draft.meal))}${row('IRS / Segurança Social',esc(draft.irs||0)+'% / '+esc(draft.ss||0)+'%')}${row('Turno',esc(draft.code)+' · '+esc(draft.shiftName))}${row('Horário',esc(draft.start)+' – '+esc(draft.end))}</div><p class="notice">Podes ajustar estes dados nas Definições. Depois, seleciona os dias no Horário para registar os teus turnos.</p>`);
  for(const input of fields.querySelectorAll('input')){
    input.required=['name','base','weeklyHours','code','shiftName','start','end'].includes(input.name);
    if(input.type==='number'){input.min=['base','weeklyHours'].includes(input.name)?'0.01':'0';if(['irs','ss'].includes(input.name))input.max='100';}
  }
  if(step===1)fields.insertAdjacentHTML('beforeend','<p class="notice">Usa as taxas do teu recibo. Se deixares o valor hora vazio, será usada a regra atual da app: salário base ÷ 140.</p>');
  if(step===2)fields.insertAdjacentHTML('afterbegin','<p class="notice">Aqui crias um tipo de turno, por exemplo Manhã. Para criar os restantes: Horário → 🕒 Gerir turnos → ➕ Adicionar turno. Depois, toca nos dias do calendário para lhes atribuir os turnos.</p>');
  fields.insertAdjacentHTML('beforeend','<p id="onboarding-error" role="alert"></p>');
  if(step===1){
    const sector=draft.remunerationMode||state.settings.remunerationMode||'publicSector';
    fields.insertAdjacentHTML('afterbegin',`<label>Tipo de emprego<select name="remunerationMode"><option value="publicSector" ${sector==='publicSector'?'selected':''}>Público</option><option value="privateSector" ${sector==='privateSector'?'selected':''}>Privado</option></select></label><label data-onboarding-index>Índice remuneratório<select name="remunerationIndex">${RemunerationTable.map(r=>`<option value="${r.index}" ${Number(draft.remunerationIndex??state.settings.remunerationIndex??19)===r.index?'selected':''}>${r.index} · ${money(r.baseMonthlySalary)}</option>`).join('')}</select></label><div data-private-payment>${privatePaymentFields('activity_enabled' in draft?readPrivatePayment(draft):state.settings.mainActivity,esc)}</div>`);
    const sync=()=>{
      const privateMode=form.elements.remunerationMode.value==='privateSector',activity=privateMode&&form.elements.activity_enabled.value==='true';
      fields.querySelector('[data-private-payment]').hidden=!privateMode;
      const indexed=!privateMode&&(draft.profession||state.settings.profession)==='Enfermagem';
      fields.querySelector('[data-onboarding-index]').hidden=!indexed;
      for(const name of ['base','weeklyHours','baseRValue','meal','irs','ss']){const input=form.elements[name];input.disabled=activity;input.closest('label').hidden=activity;}
      form.elements.base.readOnly=indexed;form.elements.baseRValue.readOnly=indexed;
      if(indexed){const r=RemunerationTable.find(r=>r.index===Number(form.elements.remunerationIndex.value));form.elements.base.value=r.baseMonthlySalary;form.elements.baseRValue.value=r.rValue;}
      syncPrivatePayment(form);
    };
    fields.onchange=sync;sync();
  }
  if(step===3)fields.insertAdjacentHTML('beforeend',row('Tipo de emprego',draft.remunerationMode==='privateSector'?'Privado':'Público')+(draft.remunerationMode==='privateSector'&&draft.activity_enabled==='true'?row('Pagamento',esc({hourly:'À hora',unit:'Por consulta / ato',mixed:'Misto',monthly:'Mensal'}[draft.activity_mode]))+row('Preço habitual',money(draft.activity_rate))+row('Componente mensal',money(draft.activity_fixed)):'')+'<p class="notice">Escalões de horas e majorações podem ser configurados em Definições → Remuneração.</p>');
  if(step===3&&draft.remunerationMode==='privateSector'&&draft.activity_enabled==='true')fields.querySelector('.onboarding-review').innerHTML=row('Nome',esc(draft.name))+row('Profissão',esc(draft.profession))+row('Vínculo',draft.activity_relationship==='services'?'Prestação de serviços':'Conta de outrem')+row('Retenção configurada',esc(draft.activity_withholding||0)+'%')+row('Contribuição mensal indicada',money(draft.activity_contribution));
  actions.querySelectorAll('[data-act],#onboarding-skip,[data-onboarding]').forEach(button=>button.remove());
  form.querySelector('[type="submit"]').hidden=false;
  const submit=form.querySelector('[type="submit"]');submit.textContent=steps.button;submit.setAttribute('aria-label',steps.button);submit.title=steps.button;
  $('cancel').hidden=true;
  if(step>0){const back=document.createElement('button');back.type='button';back.dataset.onboarding='back';back.textContent='Voltar';back.onclick=()=>showOnboarding(step-1,{...draft,...Object.fromEntries(new FormData(form))});actions.prepend(back);}
  const skip=document.createElement('button');skip.type='button';skip.id='onboarding-skip';skip.textContent='Configurar depois';skip.onclick=()=>{onboardingDismissed=true;$('modal').close();render()};actions.prepend(skip);
  skip.dataset.onboarding='skip';
  form.onsubmit=event=>{event.preventDefault();const data=Object.fromEntries(new FormData(form));const next={...draft,...data};
    if(step===0&&!String(next.name||'').trim()){alert('Indica o teu nome para personalizar a app.');return;}
    if(step===1&&!(next.remunerationMode==='privateSector'&&next.activity_enabled==='true')&&!n(next.base)){alert('Indica o salário base mensal para estimar o recibo.');return;}
    if(step===2&&state.shifts.some(s=>s.code===String(next.code).trim().toUpperCase())){$('onboarding-error').textContent='Este código já existe. Escolhe outro para criar o turno.';return;}
    if(step<3){showOnboarding(step+1,next);return;}
    if(!String(next.code||'').trim()||!String(next.shiftName||'').trim()){alert('Indica o código e o nome do turno.');return;}
    const settings={...state.settings,name:String(next.name||'').trim(),profession:next.profession,base:n(next.base),weeklyHours:n(next.weeklyHours),baseRValue:String(next.baseRValue||'').trim()?n(next.baseRValue):n(next.base)/140,meal:n(next.meal),irs:n(next.irs),ss:n(next.ss),onboardingComplete:true};
    state.settings=settings;
    settings.remunerationMode=next.remunerationMode||'publicSector';settings.remunerationIndex=Number(next.remunerationIndex||19);
    settings.mainActivity=readPrivatePayment(next);if(settings.remunerationMode!=='privateSector')settings.mainActivity.enabled=false;
    const code=String(next.code).trim().toUpperCase();
    if(!state.shifts.some(s=>s.code===code))state.shifts.push({code,name:String(next.shiftName).trim(),color:'#007aff',start:next.start||'08:00',end:next.end||'16:00'});
    onboardingDismissed=true;$('modal').close();save('Configuração inicial guardada');
    setTimeout(()=>showGettingStarted(),0);
  };
  $('cancel').onclick=()=>{onboardingDismissed=true;$('modal').close();render()};
  if(!$('modal').open)$('modal').showModal();
  $('dialogTitle').tabIndex=-1;$('dialogTitle').focus();$('modal').scrollTop=0;
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-act="onboarding"]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();showOnboarding();},true);

function showMunicipalHolidayEditor(selectedDate=''){
  const selected=(state.holidays||[]).find(item=>item.date===selectedDate)||{};
  const editing=Boolean(selected.date);
  edit(editing?'Editar feriado municipal':'Feriados municipais',[
    field('date','Dia (MM-DD)','text',selected.date||''),
    field('title','Nome do feriado','text',selected.title||''),
    field('action','Ação','select',editing?'Guardar':'Adicionar',[editing?'Guardar':'Adicionar',...(editing?['Remover']:[])])
  ],value=>{
    if(!/^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(value.date)){alert('Formato MM-DD.');return false;}
    if(value.action==='Remover'){
      state.holidays=state.holidays.filter(item=>item.date!==selectedDate);
      return 'Feriado municipal removido';
    }
    state.holidays=state.holidays.filter(item=>item.date!==selectedDate&&item.date!==value.date);
    state.holidays.push({date:value.date,title:String(value.title||'').trim()});
    return 'Feriado municipal atualizado';
  });
  const rows=(state.holidays||[]).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(item=>{const [month,day]=String(item.date||'').split('-');return `<button type="button" class="settings-record municipal-holiday-row" data-act="holiday-edit:${esc(item.date)}"><span>📍 ${esc(day||'—')}-${esc(month||'—')}${item.title?` · ${esc(item.title)}`:''}</span><span aria-hidden="true">✎</span></button>`;}).join('');
  const list=document.createElement('div');
  list.className='settings-subsection municipal-holiday-list';
  list.innerHTML=`<h3>Feriados inseridos <small>(${(state.holidays||[]).length})</small></h3>${rows||'<p class="settings-empty">Ainda não adicionaste feriados municipais.</p>'}`;
  $('fields').append(list);
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act="holidays"], [data-act^="holiday-edit:"]');
  if(!button)return;
  event.preventDefault();event.stopImmediatePropagation();
  showMunicipalHolidayEditor(button.dataset.act.startsWith('holiday-edit:')?button.dataset.act.slice('holiday-edit:'.length):'');
},true);

// The receipt amounts are calculated from the analysis month (the previous month).
// Keep the hour labels on the same scope so older entries cannot inflate the display.
function receiptDisplayHours(receiptMonth){
  const analysisMonth=new Date(receiptMonth.getFullYear(),receiptMonth.getMonth()-1,1);
  const analysisKey=dateKey(analysisMonth).slice(0,7);
  const shifts=state.shifts.map(x=>{const [sh,sm]=(x.start||'00:00').split(':').map(Number),[eh,em]=(x.end||'00:00').split(':').map(Number);return new ShiftType({code:x.code,name:x.name,startHour:sh,startMinute:sm,endHour:eh,endMinute:em,colorHex:x.color,isDayOff:['F','FER','FAL'].includes(x.code),isPaid:!['FER','FAL'].includes(x.code),absenceKind:x.code==='FAL'?'absence':x.code==='FER'?'vacation':''})});
  const entries=Object.entries(state.entries).filter(([date])=>date.startsWith(analysisKey+'-')).map(([date,e])=>new ShiftEntry({date:new Date(date+'T00:00:00'),extraShiftSlot:e.extraShiftSlot||'',shiftTypeCode:e.code||'',secondShiftTypeCode:e.second||'',overtimeWeeklyRest:e.weeklyRest===true||e.weeklyRest==='Sim'}));
  const s=state.settings;
  const salary=new SalarySettings({...s,dayPeriodStartHour:Number((s.dayStart||'07:00').split(':')[0]),dayPeriodStartMinute:Number((s.dayStart||'07:00').split(':')[1]),dayPeriodEndHour:Number((s.dayEnd||'20:00').split(':')[0]),dayPeriodEndMinute:Number((s.dayEnd||'20:00').split(':')[1]),privateSupplementRulesData:state.privateRules?JSON.stringify(state.privateRules.filter(r=>!r.workplaceID)):''});
  const municipal=state.holidays.map(x=>{const [m,d]=x.date.split('-');return new MunicipalHoliday({month:+m,day:+d})});
  return {supplementHours:SupplementCalculator.supplementHoursBreakdown(entries,shifts,salary,municipal),overtimeHours:SupplementCalculator.overtimeHoursBreakdown(entries,shifts,salary,municipal)};
}
function extraShiftAmount(date,entry){
  const shifts=state.shifts.map(x=>{const [sh,sm]=(x.start||'00:00').split(':').map(Number),[eh,em]=(x.end||'00:00').split(':').map(Number);return new ShiftType({code:x.code,name:x.name,startHour:sh,startMinute:sm,endHour:eh,endMinute:em,colorHex:x.color,isDayOff:['F','FER','FAL'].includes(x.code),isPaid:!['FER','FAL'].includes(x.code),absenceKind:x.code==='FAL'?'absence':x.code==='FER'?'vacation':''})});
  const s=state.settings;
  const salary=new SalarySettings({...s,dayPeriodStartHour:Number((s.dayStart||'07:00').split(':')[0]),dayPeriodStartMinute:Number((s.dayStart||'07:00').split(':')[1]),dayPeriodEndHour:Number((s.dayEnd||'20:00').split(':')[0]),dayPeriodEndMinute:Number((s.dayEnd||'20:00').split(':')[1]),baseMonthlySalary:n(s.base),baseRValue:s.baseRValue==null?n(s.base)/140:n(s.baseRValue),privateSupplementRulesData:state.privateRules?JSON.stringify(state.privateRules.filter(r=>!r.workplaceID)):''});
  const municipal=state.holidays.map(x=>{const [m,d]=x.date.split('-');return new MunicipalHoliday({month:+m,day:+d})});
  const shiftEntry=new ShiftEntry({date:new Date(date+'T00:00:00'),extraShiftSlot:entry.extraShiftSlot||'',shiftTypeCode:entry.code||'',secondShiftTypeCode:entry.second||'',overtimeWeeklyRest:entry.weeklyRest===true||entry.weeklyRest==='Sim'});
  return SupplementCalculator.overtimeDetailedBreakdown([shiftEntry],shifts,salary,municipal).total;
}
function shiftSupplementAmount(date,entry){
  const shifts=state.shifts.map(x=>{const [sh,sm]=(x.start||'00:00').split(':').map(Number),[eh,em]=(x.end||'00:00').split(':').map(Number);return new ShiftType({code:x.code,name:x.name,startHour:sh,startMinute:sm,endHour:eh,endMinute:em,colorHex:x.color,isDayOff:['F','FER','FAL'].includes(x.code),isPaid:!['F','FER','FAL'].includes(x.code),absenceKind:x.code==='FAL'?'absence':x.code==='FER'?'vacation':''})});
  const s=state.settings;
  const salary=new SalarySettings({...s,dayPeriodStartHour:Number((s.dayStart||'07:00').split(':')[0]),dayPeriodStartMinute:Number((s.dayStart||'07:00').split(':')[1]),dayPeriodEndHour:Number((s.dayEnd||'20:00').split(':')[0]),dayPeriodEndMinute:Number((s.dayEnd||'20:00').split(':')[1]),baseMonthlySalary:n(s.base),baseRValue:s.baseRValue==null?n(s.base)/140:n(s.baseRValue),privateSupplementRulesData:state.privateRules?JSON.stringify(state.privateRules.filter(r=>!r.workplaceID)):''});
  const municipal=state.holidays.map(x=>{const [m,d]=x.date.split('-');return new MunicipalHoliday({month:+m,day:+d})});
  const shiftEntry=new ShiftEntry({date:new Date(date+'T00:00:00'),extraShiftSlot:entry.extraShiftSlot||'',shiftTypeCode:entry.code||'',secondShiftTypeCode:entry.second||'',overtimeWeeklyRest:entry.weeklyRest===true||entry.weeklyRest==='Sim'});
  return SupplementCalculator.supplementPayBreakdown([shiftEntry],shifts,salary,municipal).total;
}
const estimateBeforeReceiptHoursFix=estimate;
estimate=function(receiptMonth=month){const result=estimateBeforeReceiptHoursFix(receiptMonth);if(state.settings.mainActivity?.enabled){const period=dateKey(new Date(receiptMonth.getFullYear(),receiptMonth.getMonth()-1,1)).slice(0,7),activity=activityEstimate(state,period),c=state.settings.mainActivity;const gross=activity.gross+result.second,irs=activity.gross*n(c.withholding)/100+result.irsSecond,ss=n(c.contribution);return {...result,activity,gross,irs,ss,other:0,net:Math.max(0,gross-irs-ss)};}return {...result,...receiptDisplayHours(new Date(receiptMonth))};};
function edit(title,fields,callback){
  $('fields').oninput=null;$('fields').onchange=null;
  const form=$('form'),actions=form.querySelector('.actions');
  $('cancel').onclick=()=>$('modal').close();
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  const submit=form.querySelector('[type="submit"]');
  submit.hidden=false;
  const action=fields.find(f=>f.name==='action');
  $('dialogTitle').textContent=title;
  $('fields').innerHTML=fields.filter(f=>f.name!=='action').map(f=>`<label>${esc(f.label)}${f.type==='select'?`<select name="${f.name}">${f.opts.map(o=>`<option value="${esc(o.value??o)}" ${String(o.value??o)===String(f.value)?'selected':''}>${esc(o.label??o??'—')}</option>`).join('')}</select>`:`<input name="${f.name}" type="${f.type}" value="${esc(f.value)}" ${f.type==='number'?'step="any"':''}>`}</label>`).join('');
  const finish=data=>{
    const result=callback(data);
    if(result===false)return;
    $('modal').close();
    save(typeof result==='string'?result:undefined);
  };
  const activityAmount=form.elements.income;
  if(activityAmount){
    activityAmount.min='0';activityAmount.step='0.01';
    const help=document.createElement('small');
    help.id='activity-income-help';
    help.textContent='Ex.: formação paga pelo hospital. Indica o valor bruto desta atividade, que será incluído no recibo. O valor pode variar em cada dia e não depende da sigla do turno.';
    activityAmount.setAttribute('aria-describedby',help.id);
    activityAmount.after(help);
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form));
    if(action)data.action=action.value;
    finish(data);
  };
  if(action){
    for(const option of action.opts){
      const value=option.value??option;
      if(!['Apagar','Remover'].includes(value))continue;
      const remove=document.createElement('button');
      remove.type='button';
      remove.className='danger emoji-action';
      remove.dataset.act='dialog-remove';
      remove.title=value;
      remove.setAttribute('aria-label',value);
      remove.innerHTML='<span aria-hidden="true">🗑️</span>';
      remove.onclick=()=>{
        if(!confirm(value+' este registo?'))return;
        finish({...Object.fromEntries(new FormData(form)),action:value});
      };
      submit.before(remove);
    }
  }
  $('modal').showModal();
}
const selectedDays = new Set();
tabs.splice(0, tabs.length, 'Horário', 'Recibo', 'SIADAP', 'Finanças', 'Definições');
icons.splice(0, icons.length, '📅', '🧾', '🎯', '💶', '⚙️');
let selectingDays = false;
const iconBtn=(icon,label,act,cls='')=>`<button class="icon-action ${cls}" data-act="${esc(act)}" aria-label="${esc(label)}" title="${esc(label)}"><span aria-hidden="true">${icon}</span><span class="sr-only">${esc(label)}</span></button>`;

function selectionBar() {
  if (!selectingDays) {
    return `<div class="selection-bar"><div class="selection-tools">${iconBtn('👆','Selecionar vários dias','select-start','secondary')}${iconBtn('🕒','Gerir turnos','shifts')}${iconBtn('📅','Feriados municipais','holidays')}${iconBtn('📤','Exportar calendário','ics')}</div></div>`;
  }
  return `<div class="selection-bar">
    <span id="selection-count" role="status">${dayCount(selectedDays.size)}</span>
    <div>
      ${iconBtn('✖️','Cancelar seleção','select-cancel')}
      <button id="apply-selected" class="icon-action primary" data-act="select-apply" aria-label="Aplicar turno" title="Aplicar turno" ${selectedDays.size ? '' : 'disabled'}>✅</button>
    </div>
  </div>`;
}

function dayCount(count) {
  return `${count} ${count === 1 ? 'dia selecionado' : 'dias selecionados'}`;
}

function handleDaySelection(action, button) {
  if (action === 'select-start' || action === 'select-cancel') {
    selectingDays = action === 'select-start';
    selectedDays.clear();
    render();
    const target = selectingDays ? '.calendar .day.today, .calendar .day' : '[data-act="select-start"]';
    document.querySelector(target)?.focus({preventScroll:true});
  } else if (action === 'select-apply' && selectedDays.size) {
    applySelectedShift();
  } else if (selectingDays && action.startsWith('select-day:')) {
    const date = action.slice('select-day:'.length);
    if (selectedDays.has(date)) selectedDays.delete(date);
    else selectedDays.add(date);
    button.setAttribute('aria-pressed', String(selectedDays.has(date)));
    $('selection-count').textContent = dayCount(selectedDays.size);
    $('apply-selected').disabled = selectedDays.size === 0;
  }
}

function applySelectedShift() {
  const count = selectedDays.size;
  const shiftOptions = state.shifts.map(({code, name}) => ({value:code, label:`${code} · ${name}`}));
  edit(`Aplicar turno a ${count} ${count === 1 ? 'dia' : 'dias'}`, [
    field('code', 'Turno', 'select', '', [{value:'', label:'Seleciona um turno'}, ...shiftOptions]),
    field('slot', 'Aplicar como', 'select', 'code', [
      {value:'code', label:'Primeiro turno'},
      {value:'second', label:'Segundo turno'}
    ]),
    field('existing', 'Se esse turno já estiver preenchido', 'select', 'keep', [
      {value:'keep', label:'Manter o turno existente'},
      {value:'replace', label:'Substituir pelo turno escolhido'}
    ])
  ], ({code, slot, existing}) => {
    if (!shift(code)) {
      alert('Seleciona um turno.');
      return false;
    }

    let updated = 0;
    for (const date of selectedDays) {
      const entry = state.entries[date] || {};
      if (entry[slot] === code || (entry[slot] && existing !== 'replace')) continue;
      state.entries[date] = {...entry, [slot]:code};
      updated++;
    }
    if (!updated) {
      alert('Nenhum dia foi alterado. Verifica os turnos existentes ou escolhe a opção de substituir.');
      return false;
    }

    selectedDays.clear();
    selectingDays = false;
    return `Turno aplicado a ${updated} ${updated === 1 ? 'dia' : 'dias'}`;
  });
}

function calendar(){
  const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const first = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const holidaysInYear = holidays(month.getFullYear());
  let cells = weekdays.map(day => `<small class="weekday">${day}</small>`).join('')
    + '<span aria-hidden="true"></span>'.repeat(first);
  for (let day = 1; day <= days; day++) {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    const key = dateKey(date);
    const entry = state.entries[key] || {};
    const codes = [entry.code, entry.second].filter(Boolean);
    const extraCodes = new Set(entry.extraShiftSlot === 'both' ? codes : entry.extraShiftSlot === 'primary' ? [entry.code] : entry.extraShiftSlot === 'second' ? [entry.second] : []);
    const holiday = holidaysInYear.has(key);
    const isToday = key === today;
    const weekend = [0, 6].includes(date.getDay());
    const names = codes.map(code => shift(code)?.name || code);
    const label = [date.toLocaleDateString('pt-PT', {dateStyle:'full'}), holiday ? 'Feriado' : '', ...names].filter(Boolean).join(' · ');
    const chips = codes.map(code => {
      const color = shift(code)?.color;
      const isExtra = extraCodes.has(code);
      const accent = /^#[0-9a-f]{6}$/i.test(color) ? color : '#777777';
      return `<span class="chip${isExtra ? ' extra-chip' : ''}" style="--shift-color:${accent}"${isExtra ? ' title="Turno extra"' : ''}>${esc(code)}</span>`;
    }).join('');
    cells += `<button class="day${isToday?' today':''}${weekend?' weekend':''}${extraCodes.size?' has-extra':''}" data-act="${selectingDays ? 'select-day' : 'day'}:${key}" aria-label="${esc(label)}" ${selectingDays ? `aria-pressed="${selectedDays.has(key)}"` : ''} ${isToday?'aria-current="date"':''}><span class="day-number">${day}${holiday?'<i class="holiday-dot"></i>':''}</span>${chips}</button>`;
  }
  return `<section class="calendar" aria-label="Calendário de turnos">${cells}</section>`;
}
function mealAllowanceDetail(p){
  const payMonth=new Date(month.getFullYear(),month.getMonth(),1),year=payMonth.getFullYear(),monthDays=new Date(year,payMonth.getMonth()+1,0).getDate(),holidaySet=holidays(year),previousHolidaySet=holidays(Number(prev().slice(0,4))),rate=n(state.settings.meal),business=[];
  for(let day=1;day<=monthDays;day++){const key=dateKey(new Date(year,payMonth.getMonth(),day));if(![0,6].includes(new Date(key+'T00:00:00').getDay()))business.push(key)}
  let vacations=0,absences=0;
  for(const [date,entry] of rows(prev())){const d=new Date(date+'T00:00:00');if([0,6].includes(d.getDay())||previousHolidaySet.has(date))continue;const codes=[entry.code,entry.second];if(codes.some(code=>code==='FER'))vacations++;if(codes.some(code=>code==='FAL'))absences++;}
  const holidayCount=business.filter(key=>holidaySet.has(key)).length,value=amount=>money(amount*rate);
  return detailCard('Subsídio de alimentação',p.meal,row('Dias úteis do mês',business.length+' dias · '+value(business.length))+row('Feriados',holidayCount+' dias · -'+value(holidayCount))+row('Férias do mês anterior',vacations+' dias · -'+value(vacations))+row('Faltas do mês anterior',absences+' dias · -'+value(absences))+row('Dias pagos',p.eligible+' dias · '+money(p.meal)));
}
function payslip(){
  if(state.settings.mainActivity?.enabled){const p=estimate();return `<div class="receipt-view">${monthBar()}${card('Rendimentos estimados',row('Bruto realizado',money(p.gross))+row('Retenção configurada',money(p.irs))+row('Contribuição mensal indicada',money(p.ss))+row('Líquido estimado',money(p.net)))}${activityUI(state,prev(),{esc,money,row,card,btn})}${card('Acumulação',row('Bruto',money(p.second)))}<p class="notice">Atividade realizada no mês anterior. Faturado e recebido são estados de acompanhamento; o total inclui todos os registos realizados. Os valores de retenção e contribuição são os que configuraste; confirma-os para o teu vínculo. Alimentação, subsídios e IRS Jovem não são adicionados automaticamente neste modo.</p></div>`;}
  const analysisMonth=new Date(month.getFullYear(),month.getMonth()-1,1);
  const content=payslipBase();
  const explanation=`<section class="receipt-guide"><h2>Como ler o teu recibo</h2><p>O líquido resulta dos abonos menos os descontos. Toca nas linhas com o símbolo de expansão para ver a composição de cada valor.</p><p class="notice">Os turnos e atividades considerados são de ${esc(monthYearLabel(analysisMonth))}. A alimentação usa os dias úteis do mês do recibo e os ajustes de férias e faltas do mês anterior.</p><small>Estimativa baseada nos registos e nas taxas configuradas.</small></section>`;
  return `<div class="receipt-view">${content}${explanation}</div>`;
}
function monthlyShiftRow(date, entry) {
  const label = new Date(date+'T00:00:00').toLocaleDateString('pt-PT',{day:'numeric',month:'short'});
  const codes = [entry.code, entry.second].filter(Boolean).join(' + ') || 'Atividade extra';
  const isExtra=Boolean(entry.extraShiftSlot);
  const extraValue=isExtra?extraShiftAmount(date,entry):0;
  const supplementValue=shiftSupplementAmount(date,entry);
  const hoursLabel=`${entryHours(entry)} h${isExtra?`<small class="extra-earnings">+${money(extraValue)}</small>`:''}${supplementValue>0?`<small class="supplement-earnings">+${money(supplementValue)}</small>`:''}`;
  return `<div class="swipe-row${isExtra?' is-extra':''}" data-swipe-row><div class="swipe-delete">${btn('<svg class="trash-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h8l1-13M10 11v5m4-5v5"/></svg><span class="sr-only">Apagar</span>','delete-month-shift:'+date,'danger')}</div><div class="swipe-content">${row(btn(esc(label)+' · '+esc(codes)+(isExtra?'<span class="extra-badge">EXTRA</span>':''),'day:'+date),hoursLabel)}</div></div>`;
}
function schedule(){let r=rows(mk());return monthBar()+`<div class="metrics">${metric('Dias com turno',r.filter(([d,e])=>entryHours(e)>0).length)}${metric('Horas',totalHours(r).toFixed(1)+' h')}${metric('Folgas',r.filter(([d,e])=>e.code==='F').length)}</div>${selectionBar()}${calendar()}${secondJobList()}${card('Turnos do mês',r.length?r.sort().map(([d,e])=>monthlyShiftRow(d,e)).join(''):'<p class="muted">Sem turnos registados. Seleciona um dia.</p>')}`}
function holidays(y){let a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),v=h+l-7*m+114, easter=new Date(y,Math.floor(v/31)-1,v%31+1);return new Set(['01-01','04-25','05-01','06-10','08-15','10-05','11-01','12-01','12-08','12-25',...state.holidays.map(x=>x.date)].map(x=>y+'-'+x).concat([-2,0,60].map(x=>{let t=new Date(easter);t.setDate(t.getDate()+x);return dateKey(t)})))}
function estimate(receiptMonth=month){const s=state.settings,a=state.adjustments[dateKey(receiptMonth).slice(0,7)]||{};const shifts=state.shifts.map(x=>{const [sh,sm]=(x.start||'00:00').split(':').map(Number),[eh,em]=(x.end||'00:00').split(':').map(Number);return new ShiftType({code:x.code,name:x.name,startHour:sh,startMinute:sm,endHour:eh,endMinute:em,colorHex:x.color,isDayOff:['F','FER','FAL'].includes(x.code),isPaid:!['FER','FAL'].includes(x.code),absenceKind:x.code==='FAL'?'absence':x.code==='FER'?'vacation':''})});const entries=Object.entries(state.entries).map(([date,e])=>new ShiftEntry({date:new Date(date+'T00:00:00'),extraShiftSlot:e.extraShiftSlot||'',shiftTypeCode:e.code||'',secondShiftTypeCode:e.second||'',additionalIncomeAmount:e.income||0,overtimeWeeklyRest:e.weeklyRest===true||e.weeklyRest==='Sim'}));const salary=new SalarySettings({...s,dayPeriodStartHour:Number((s.dayStart||'07:00').split(':')[0]),dayPeriodStartMinute:Number((s.dayStart||'07:00').split(':')[1]),dayPeriodEndHour:Number((s.dayEnd||'20:00').split(':')[0]),dayPeriodEndMinute:Number((s.dayEnd||'20:00').split(':')[1]),privateSupplementRulesData:state.privateRules?JSON.stringify(state.privateRules.filter(r=>!r.workplaceID)):'',baseMonthlySalary:n(s.base),baseRValue:s.baseRValue==null?n(s.base)/140:n(s.baseRValue),mealAllowancePerWorkday:n(s.meal),irsRatePercent:n(s.irs),overtimeIrsRatePercent:n(s.extraIrs),secondJobIrsRatePercent:n(s.secondIrs),socialSecurityRatePercent:n(s.ss),otherMonthlyDeductions:n(s.other),vacationPaymentMode:s.vac==='integral'?'integral':'duodecimos',christmasPaymentMode:s.christmas==='integral'?'integral':'duodecimos',includeVacationSubsidy:s.vac!=='não',includeChristmasSubsidy:s.christmas!=='não',subsidyPaymentMode:s.vac==='integral'||s.christmas==='integral'?'integral':'duodecimos',vacationSubsidyMonth:n(s.vacMonth)||6,christmasSubsidyMonth:n(s.christmasMonth)||11});const municipalHolidays=state.holidays.map(x=>{const [m,d]=x.date.split('-');return new MunicipalHoliday({month:+m,day:+d})});const p=PayslipMonthlyEstimator.estimate({payslipMonth:new Date(receiptMonth),shiftTypes:shifts,entries,salary,municipalHolidays,otherDeductions:state.otherDeductions||[],monthlyIRSRates:state.monthlyIRSRates||[],secondJobEntries:state.secondJobEntries||[],secondJobRateRules:state.rateRules||[],secondJobPremiums:state.premiums||[],secondJobMajorations:state.privateRules||[],secondJobIrsRates:(state.workplaces||[]).filter(w=>w.secondIrs!=null).map(w=>({workplaceID:w.id,ratePercent:Number(w.secondIrs)}))});const supplementHours=SupplementCalculator.supplementHoursBreakdown(entries,shifts,salary,municipalHolidays),overtimeHours=SupplementCalculator.overtimeHoursBreakdown(entries,shifts,salary,municipalHolidays),sup=p.supplementsTotal+n(a.sup),ot=p.overtimeTotal+n(a.ot),second=p.secondJobGrossPay+n(a.second),gross=p.grossPay+n(a.sup)+n(a.ot)+n(a.second),irsYoung=youngWithholding({salary,fiscalYear:receiptMonth.getFullYear(),base:p.taxableBasePay,supplemental:p.supplementalIrsBase+n(a.sup)+n(a.ot),vacation:p.vacationSubsidyPay,christmas:p.christmasSubsidyPay,mainRate:p.effectiveIrsRatePercent,supplementalRate:p.effectiveSupplementalIrsRatePercent}),irsMain=irsYoung?.main??p.irsDeduction,irsSupplemental=irsYoung?.supplemental??(p.supplementalIrsDeduction+(n(a.sup)+n(a.ot))*p.effectiveSupplementalIrsRatePercent/100),irsSecond=p.secondJobIrsDeduction+n(a.second)*p.effectiveSecondJobIrsRatePercent/100,irs=irsMain+irsSupplemental+irsSecond,ssMain=p.socialSecurityDeduction,ssSupplemental=(n(a.sup)+n(a.ot))*n(s.ss)/100,ss=ssMain+ssSupplemental;return {irsYoung,supplementBreakdown:p.supplementPayBreakdown,overtimeBreakdown:p.overtimePayBreakdown,supplementHours,overtimeHours,base:p.taxableBasePay,basePay:p.basePay,absenceBasePayDeduction:p.absenceBasePayDeduction,mealBusinessDays:p.mealAllowanceBusinessDays,mealHolidayDays:p.mealAllowanceHolidayDays,mealDeductionDays:p.mealAllowanceDeductionDays,irsBase:p.irsBase,supplementalIrsBase:p.supplementalIrsBase,socialSecurityBase:p.socialSecurityBase,vac:p.vacationSubsidyPay,christmas:p.christmasSubsidyPay,meal:p.mealAllowance,eligible:p.mealAllowanceDays,extra:p.additionalActivitiesTotal,sup,ot,second,gross,irs,irsMain,irsSupplemental,irsSecond,irsRate:p.effectiveIrsRatePercent,supplementalIrsRate:p.effectiveSupplementalIrsRatePercent,secondIrsRate:p.effectiveSecondJobIrsRatePercent,ss,ssMain,ssSupplemental,ssRate:n(s.ss),other:p.otherDeductionsTotal,otherDeductions:state.otherDeductions||[],otherMonthly:n(s.other),net:Math.max(0,gross-irs-ss-p.otherDeductionsTotal)}}
function detailRow(label,hoursValue,amount){return row(`${label}<small class="receipt-hours">${Number(hoursValue||0).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2})} horas consideradas</small>`,money(amount))}
function detailCard(title,total,body){return `<details class="detail-card"><summary><span>${title}</span><strong>${money(total)}</strong></summary><div class="detail-body">${body}</div></details>`}
function payslipBase(){const p=estimate(),supplements=p.supplementBreakdown||{},overtime=p.overtimeBreakdown||{},supplementHours=p.supplementHours||{},overtimeHours=p.overtimeHours||{};const supplementDetails=detailRow('Noturno dias úteis',supplementHours.weekdayNight,supplements.weekdayNight)+detailRow('Diurno aos sábados >13h, domingos e feriados',supplementHours.specialDay,supplements.specialDay)+detailRow('Noturno aos sábados >20h, domingos e feriados',supplementHours.specialNight,supplements.specialNight);const overtimeDetails=detailRow('Diurno em dias úteis',overtimeHours.regularDay,overtime.regularDay)+detailRow('Noturno em dias úteis',overtimeHours.weekdayNight,overtime.weekdayNight)+detailRow('Diurno aos sábados >13h, domingos, feriados e dias de descanso semanal',overtimeHours.specialDay,overtime.specialDay)+detailRow('Noturno aos sábados >20h, domingos, feriados e dias de descanso semanal',overtimeHours.specialNight,overtime.specialNight);const baseDetails=row('Salário configurado',money(p.basePay))+row('Desconto por faltas',p.absenceBasePayDeduction?'-'+money(p.absenceBasePayDeduction):money(0))+row('Base considerada',money(p.base));const discountDetails=detailCard('IRS',p.irs,row('Base principal',money(p.irsBase))+row('Taxa principal',p.irsRate+'%')+row('IRS principal',money(p.irsMain))+row('IRS suplementar',money(p.irsSupplemental))+row('IRS acumulação',money(p.irsSecond)))+detailCard('Segurança Social',p.ss,row('Base contributiva',money(p.socialSecurityBase))+row('Taxa',p.ssRate+'%'))+row('Outros descontos',money(p.other));return monthBar()+`<section class="pay-summary"><h2>Líquido estimado</h2><strong>${money(p.net)}</strong><dl><div><dt>Bruto</dt><dd>${money(p.gross)}</dd></div><div><dt>Descontos</dt><dd>${money(p.irs+p.ss+p.other)}</dd></div></dl></section>`+card('Abonos',detailCard('Remuneração base',p.base,baseDetails)+mealAllowanceDetail(p)+row('Subsídio de férias',money(p.vac))+row('Subsídio de Natal',money(p.christmas))+detailCard('Suplementos',p.sup,supplementDetails)+detailCard('Total horas extra',p.ot,overtimeDetails)+row('Atividades extra',money(p.extra))+row('Acumulação',money(p.second))+row('Bruto',money(p.gross)))+card('Descontos',discountDetails+(p.irsYoung?`<p class="notice">IRS Jovem ${p.irsYoung.fiscalYear} · ${p.irsYoung.eligibleYear}.º ano · ${p.irsYoung.percent}% de isenção, limitada a ${money(p.irsYoung.monthlyCap)} por remuneração mensal. Parte isenta estimada, incluindo subsídios: ${money(p.irsYoung.exemptAmount)}. Aplicado ao emprego principal com as taxas configuradas.</p>`:''))+`<p class="notice">Mês em análise: ${prev()}. Configura as taxas em Definições.</p>`}
function ensureFixedExpenses(key, ledger=state.finance){
  const [year,monthNumber]=key.split('-').map(Number);
  const lastDate=key+'-'+String(new Date(year,monthNumber,0).getDate()).padStart(2,'0');
  const sources=ledger.filter(x=>x.type==='Despesa'&&x.fixed&&!x.sourceFixedId&&x.date<=lastDate);
  let changed=false;
  for(const source of sources){
    const dates=[];
    if(source.recurrence==='weekly'){
      const weekday=Number(source.recurrenceWeekday ?? new Date(source.date+'T00:00:00').getDay());
      const lastDay=new Date(year,monthNumber,0).getDate();
      for(let day=1;day<=lastDay;day++)if(new Date(year,monthNumber-1,day).getDay()===weekday)dates.push(key+'-'+String(day).padStart(2,'0'));
    }else{
      const day=Math.min(Number(source.date.slice(8,10))||1,new Date(year,monthNumber,0).getDate());
      dates.push(key+'-'+String(day).padStart(2,'0'));
    }
    for(const date of dates){
      if(date<=source.date)continue;
      if(state.skippedExpenses?.includes(source.id+'|'+date))continue;
      if(ledger.some(x=>x.sourceFixedId===source.id&&x.date===date))continue;
      ledger.push({...source,id:uid(),date,sourceFixedId:source.id,fixed:false,name:source.name});
      changed=true;
    }
  }
  if(changed && ledger===state.finance)localStorage.setItem('vencimento-v1',JSON.stringify(state));
}
function shiftMonth(key, offset) {
  const [year, month] = key.split('-').map(Number);
  return dateKey(new Date(year, month - 1 + offset, 1)).slice(0, 7);
}
function financePeriod(key) {
  const dates = {...state.receiptDates};
  for (const item of state.finance) {
    if (item.sourcePayslip && item.date) dates[item.sourcePayslip] = item.date;
  }
  const keys = Object.keys(dates).sort();
  function boundary(month) {
    if (dates[month]) return dates[month];
    const anchor = keys.filter(k => k < month).pop() || keys[0];
    if (!anchor) return month + '-23';
    const monthIndex = k => Number(k.slice(0,4))*12 + Number(k.slice(5,7));
    return shiftMonth(dates[anchor].slice(0,7), monthIndex(month)-monthIndex(anchor)) + '-23';
  }
  const nextKey = shiftMonth(key,1);
  return {start:boundary(key),end:boundary(nextKey),nextKey,startDefined:!!dates[key],endDefined:!!dates[nextKey]};
}
function financePeriodHeader(period){
  const format=date=>new Date(date+'T00:00:00').toLocaleDateString('pt-PT',{day:'numeric',month:'short',year:'numeric'});
  const last=new Date(period.end+'T00:00:00');last.setDate(last.getDate()-1);
  const lastKey=dateKey(last);
  const active=today>=period.start&&today<period.end;
  const status=active?'Em curso':today<period.start?'Próximo período':'Período anterior';
  return monthBar()+`<section class="finance-cycle" aria-label="Período financeiro">
    <div class="cycle-heading"><h2>Entre recebimentos</h2><span class="cycle-status">${status}</span></div>
    <p class="cycle-range">${format(period.start)} → ${format(lastKey)}</p>
    <div class="cycle-dates"><div><small>Início do período</small><strong>${format(period.start)}</strong><small>${period.startDefined?'Data de recebimento definida':'Previsto · dia 23'}</small></div><div><small>Próximo recebimento</small><strong>${format(period.end)}</strong><small>${period.endDefined?'Data definida':'Previsto · dia 23'}</small></div></div>
    ${btn('Alterar próximo recebimento','finance-next')}
    <p class="notice">O rendimento automático deste período corresponde ao recibo do mês anterior. Os movimentos de ${format(period.end)} já pertencem ao período seguinte.</p>
    <details class="cycle-help"><summary>Como são calculados os totais?</summary><p>Contamos os movimentos desde o recebimento até à véspera do seguinte. Sem data definida, usamos o dia 23. Ao alterar a data de recebimento num recibo, os dois períodos vizinhos ajustam-se.</p><p>As despesas fixas previstas também entram nos totais. As compras com cartão de crédito têm um total próprio. O saldo previsto deduz despesas, poupança e investimentos aos rendimentos registados.</p></details>
  </section>`;
}
function financialSummary(periodKey, ledger){
  const period=financePeriod(periodKey);
  for (let key=period.start.slice(0,7); key<=period.end.slice(0,7); key=shiftMonth(key,1)) ensureFixedExpenses(key,ledger);
  const items=ledger.filter(x=>x.date>=period.start&&x.date<period.end);
  const receiptMonth = new Date(shiftMonth(periodKey,-1)+'-01T00:00:00');
  const receiptLabel = monthYearLabel(receiptMonth);
  const estimatedNet = estimate(receiptMonth).net;
  const manualIncome = items.find(item => item.sourcePayslip === periodKey);
  const partnerIncome = items.find(item => item.sourcePartnerIncome === periodKey);
  if (!manualIncome) {
    items.push({name:'Vencimento · '+receiptLabel, type:'Rendimento', date:period.start,
      category:'Vencimento', amount:estimatedNet, sourcePayslip:periodKey});
  }
  const total=type=>items.filter(x=>x.type===type).reduce((sum,x)=>sum+n(x.amount),0);
  const periodExpenses = items.filter(item => item.type === 'Despesa' && !item.creditCard);
  const cardExpenses = items.filter(item => item.type === 'Despesa' && item.creditCard);
  const sumAmounts = entries => entries.reduce((sum,item) => sum+n(item.amount),0);
  const fixedExpenses = periodExpenses.filter(item => item.fixed || item.sourceFixedId);
  const activePeriod = today >= period.start && today < period.end;
  const unpaidFixedExpenses = activePeriod ? fixedExpenses.filter(item => item.date >= today) : [];
  const unpaidDirectDebitExpenses = activePeriod ? periodExpenses.filter(item => item.directDebit && item.date >= today) : [];
  const income=total('Rendimento'), expenses=sumAmounts(periodExpenses), reserved=total('Poupança')+total('Investimento');
  const directDebitTotal=sumAmounts(periodExpenses.filter(item => item.directDebit));
  return {periodKey,period,items,receiptLabel,estimatedNet,manualIncome,partnerIncome,periodExpenses,cardExpenses,fixedExpenses,unpaidFixedExpenses,unpaidFixedTotal:sumAmounts(unpaidFixedExpenses),unpaidDirectDebitExpenses,unpaidDirectDebitTotal:sumAmounts(unpaidDirectDebitExpenses),sumAmounts,income,expenses,reserved,directDebitTotal,balance:income-expenses-reserved};
}
function expenseStatistics(current){
  const ledger=[...state.finance];
  const months=Array.from({length:6},(_,i)=>i===5?current:financialSummary(shiftMonth(current.periodKey,i-5),ledger));
  const formatMonth=(key,year)=>new Date(key+'-01T00:00:00').toLocaleDateString('pt-PT',{month:'short',year});
  const values=months.flatMap(m=>[m.expenses,m.balance]);
  const min=Math.min(0,...values),max=Math.max(0,...values);
  const y=value=>115-(value-min)/(max-min||1)*100;
  const x=index=>30+index*54;
  function line(key,color,dash){
    const points=months.map((m,i)=>x(i)+','+y(m[key])).join(' ');
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`+
      months.map((m,i)=>`<circle cx="${x(i)}" cy="${y(m[key])}" r="3" fill="${color}"/>`).join('');
  }
  const totals=new Map();
  for(const item of current.periodExpenses){
    const category=item.category||'Outros';
    totals.set(category,(totals.get(category)||0)+n(item.amount));
  }
  const breakdown=[...totals].sort((a,b)=>b[1]-a[1]).map(([category,value])=>
    row(esc(category),money(value))+`<div class="bar"><i style="width:${current.expenses?Math.max(0,Math.min(100,100*value/current.expenses)):0}%"></i></div>`).join('');
  const topTotals=new Map();
  for(const item of [...current.periodExpenses,...current.cardExpenses]){
    const label=String(item.category||'Outros').trim()||'Outros';
    const key=label.toLocaleLowerCase('pt-PT');
    const entry=topTotals.get(key)||{label,value:0,count:0,card:0};
    entry.value+=n(item.amount);entry.count+=1;if(item.creditCard)entry.card+=n(item.amount);
    topTotals.set(key,entry);
  }
  const allExpensesTotal=current.expenses+current.sumAmounts(current.cardExpenses);
  const topBreakdown=[...topTotals.values()].sort((a,b)=>b.value-a.value).slice(0,8).map(item=>
    `<button type="button" class="finance-top-category" data-finance-category="${esc(item.label)}" aria-label="Ver movimentos de ${esc(item.label)}"><span>${esc(item.label)}<small class="finance-meta">${item.count} ${item.count===1?'movimento':'movimentos'}${item.card?` · ${money(item.card)} em cartão`:''}</small></span><strong>${money(item.value)}</strong></button>`+
      `<div class="bar"><i style="width:${allExpensesTotal?Math.max(0,Math.min(100,100*item.value/allExpensesTotal)):0}%"></i></div>`).join('');
  const fixedExpenses=current.periodExpenses.filter(item=>item.fixed || item.sourceFixedId);
  const fixedTotal=current.sumAmounts(fixedExpenses);
  const share=value=>current.income?`${(value/current.income*100).toLocaleString('pt-PT',{maximumFractionDigits:1})}%`:'—';
  return card('Estatísticas de despesas',`<h3>Últimos seis períodos</h3>
    <p class="muted">Despesas do período (linha contínua) e saldo previsto (tracejada). As compras com cartão são contabilizadas à parte.</p>
    <svg viewBox="0 0 330 144" width="100%" role="img" aria-label="Evolução mensal das despesas e do saldo previsto. Valores disponíveis na tabela abaixo.">
    <path d="M20 ${y(0)} H310" stroke="currentColor" opacity=".3"/>
    ${line('expenses','#dc7332','none')}${line('balance','var(--accent)','6 3')}
    ${months.map((m,i)=>`<text x="${x(i)}" y="139" text-anchor="middle" fill="currentColor" font-size="12">${formatMonth(m.periodKey)}</text>`).join('')}</svg>
    <details class="cycle-help"><summary>Valores por mês</summary><table class="expense-history"><thead><tr><th>Período</th><th>Despesas</th><th>Saldo previsto</th></tr></thead><tbody>
    ${months.map(m=>`<tr><th scope="row">${formatMonth(m.periodKey,'numeric')}</th><td>${money(m.expenses)}</td><td>${money(m.balance)}</td></tr>`).join('')}</tbody></table></details>
    <h3>Peso no orçamento familiar</h3>
    <div class="metrics finance-metrics" aria-label="Peso das despesas no orçamento familiar">
      ${metric('Despesas do período',share(current.expenses)+' · '+money(current.expenses))}
      ${metric('Despesas fixas',share(fixedTotal)+' · '+money(fixedTotal))}
    </div>
    <h3>Categorias · ${formatMonth(current.periodKey,'numeric')}</h3>${breakdown||'<p class="muted">Sem despesas neste período.</p>'}
    <h3>Principais gastos</h3><p class="muted">Agrupados por categoria, incluindo pagamentos com cartão de crédito. Total considerado: ${money(allExpensesTotal)}.</p>${topBreakdown||'<p class="muted">Sem despesas neste período.</p>'}`);
}
function financeExpenseCalendar(current){
  const start=new Date(current.period.start+'T00:00:00');
  const end=new Date(current.period.end+'T00:00:00');
  const last=new Date(end);last.setDate(last.getDate()-1);
  const totals=new Map();
  for(const item of current.periodExpenses)totals.set(item.date,(totals.get(item.date)||0)+n(item.amount));
  const weekdays=['2ª','3ª','4ª','5ª','6ª','Sáb','Dom'];
  const leading=(start.getDay()+6)%7;
  const cells=weekdays.map(day=>`<div class="finance-weekday" aria-hidden="true">${day}</div>`).join('')+
    '<div class="finance-calendar-spacer" aria-hidden="true"></div>'.repeat(leading);
  let days='';
  for(const date=new Date(start);date<end;date.setDate(date.getDate()+1)){
    const key=dateKey(date),amount=totals.get(key)||0,monthLabel=date.getDate()===1||key===current.period.start?date.toLocaleDateString('pt-PT',{month:'short'}):'';
    days+=`<button type="button" class="finance-day ${amount?'has-expense':''} ${key===today?'is-today':''}" data-finance-day="${key}" aria-expanded="false" aria-label="${date.toLocaleDateString('pt-PT',{day:'numeric',month:'long'})}: ${money(amount)}"><span>${monthLabel?`${date.getDate()} ${monthLabel}`:date.getDate()}</span>${amount?`<strong>${money(amount)}</strong>`:'<small>—</small>'}</button>`;
  }
  return card('Despesas por dia',`<p class="muted">Total de cada dia do período financeiro. Toca num dia para ver as despesas. Compras com cartão aparecem na secção própria.</p><div class="finance-expense-calendar" aria-label="Despesas por dia de ${current.period.start} a ${dateKey(last)}">${cells}${days}</div><div id="finance-day-details" class="finance-day-details" hidden></div>`);
}
function showFinanceCategoryDetails(category){
  const current=financialSummary(mk(),state.finance);
  const items=[...current.periodExpenses,...current.cardExpenses].filter(item=>(item.category||'Outros')===category).sort((a,b)=>b.date.localeCompare(a.date));
  const form=$('form'),actions=form.querySelector('.actions'),submit=form.querySelector('[type="submit"]');
  $('dialogTitle').textContent=`Movimentos · ${category}`;
  $('fields').innerHTML=`<p class="muted">${items.length} ${items.length===1?'movimento':'movimentos'} · ${money(items.reduce((sum,item)=>sum+n(item.amount),0))}</p>`+(items.length?items.map(item=>`<div class="finance-category-detail"><span><strong>${esc(item.name||'Despesa')}</strong><small>${esc(item.date)} · ${esc(item.merchant||item.category||'Outros')}${item.creditCard?' · Cartão de crédito':item.directDebit?' · Débito direto':''}</small></span><span class="finance-category-detail-end"><strong>${money(item.amount)}</strong><button type="button" class="finance-day-detail-action" data-act="finance:${esc(item.id)}" aria-label="Editar ${esc(item.name||'despesa')}">✏️</button></span></div>`).join(''):'<p class="muted">Sem movimentos nesta categoria.</p>');
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  submit.hidden=true;
  $('cancel').hidden=false;
  $('cancel').onclick=()=>$('modal').close();
  form.onsubmit=event=>{event.preventDefault();$('modal').close();};
  if(!$('modal').open)$('modal').showModal();
}
function finance(){
  const current=financialSummary(mk(),state.finance);
  const {period,items,receiptLabel,estimatedNet,manualIncome,partnerIncome,cardExpenses,sumAmounts,income,expenses,reserved,directDebitTotal,unpaidFixedExpenses,unpaidFixedTotal,unpaidDirectDebitExpenses,unpaidDirectDebitTotal}=current;
  const budget=n(state.financeBudgets?.[mk()]);
  const unpaidLabel='Débitos diretos por pagar';
  const directDebitPill=`<div class="finance-pill ${unpaidDirectDebitExpenses.length?'is-pending':''}" role="status"><span class="finance-pill-icon" aria-hidden="true">${unpaidDirectDebitExpenses.length?'🏦':'✅'}</span><span><strong>${money(unpaidDirectDebitTotal)}</strong><small>${unpaidDirectDebitExpenses.length?`${unpaidDirectDebitExpenses.length} ${unpaidLabel}`:'Débitos diretos pagos'}</small></span></div>`;
  const fixedPill=`<div class="finance-pill ${unpaidFixedExpenses.length?'is-pending':''}" role="status"><span class="finance-pill-icon" aria-hidden="true">${unpaidFixedExpenses.length?'🧾':'✅'}</span><span><strong>${money(unpaidFixedTotal)}</strong><small>${unpaidFixedExpenses.length?'Despesas fixas a pagar':'Despesas fixas pagas'}</small></span></div>`;
  return '<div class="finance-page">'+financePeriodHeader(period)+`<div class="metrics finance-metrics" aria-label="Totais do período">${metric('Total do agregado',money(income))}${metric('Despesas do período',money(expenses))}${metric('Total por débito direto',money(directDebitTotal))}${metric('Saldo previsto',money(income-expenses-reserved))}</div><div class="finance-pills">${directDebitPill}${fixedPill}<div class="finance-pill" title="Cashback previsto das despesas do mês, incluindo despesas fixas previstas. Não altera o saldo."><span class="finance-pill-icon" aria-hidden="true">💸</span><span><strong>${money(monthlyCashback(state.finance,mk()))}</strong><small>Cashback previsto · ${esc(monthYearLabel(month))}</small></span></div></div>`+financeExpenseCalendar(current)+
    card('Rendimentos do agregado',row('Rendimento do recibo de '+receiptLabel,money(estimatedNet))+
      (manualIncome ? row('Valor registado manualmente',money(manualIncome.amount)) : '<p class="muted">Incluído automaticamente nos rendimentos deste período.</p>')+
      btn('Editar rendimento','finance-import','primary')+
      '<h3>Rendimento do companheiro</h3>'+
      (partnerIncome ? row('Valor registado',money(partnerIncome.amount))+row('Data',partnerIncome.date)+btn('Editar rendimento','finance-partner')+btn('Remover rendimento','finance-partner-remove','danger') : '<p class="muted">Adiciona o rendimento do companheiro para calcular o total do agregado.</p>'+btn('Adicionar rendimento','finance-partner','primary')))+
    card('Orçamento do período',row('Limite de despesas',budget?money(budget):'Por definir')+
      (budget?row(expenses>budget?'Acima do orçamento':'Ainda disponível',money(Math.abs(budget-expenses)))+`<div class="bar"><i style="width:${Math.min(100,expenses/budget*100)}%"></i></div>`:'')+
      row('Poupança e investimento',money(reserved))+btn('Definir orçamento','finance-budget'))+
    card('Movimentos do período',btn('+ Movimento','finance:new','primary')+btn('Categorias','finance-categories')+
(items.length?[...items].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>row(btn(esc(x.name)+' · '+esc(x.type)+'<small class="finance-meta">'+esc(x.date)+(x.category?' · '+esc(x.category):'')+(x.creditCard?' · Cartão de crédito':x.directDebit?' · Débito direto':'')+'</small>',x.sourcePayslip===mk()?'finance-import':'finance:'+x.id),money(x.amount))).join(''):'<p class="muted">Sem movimentos neste período. Adiciona um movimento.</p>'))+
    card('Despesas com cartão de crédito',row('Total no período',money(sumAmounts(cardExpenses)))+
      cardExpenses.sort((a,b)=>b.date.localeCompare(a.date)).map(item=>row(
        btn(esc(item.name)+'<small class="finance-meta">'+esc(item.date)+' · '+esc(item.category||'Outros')+'</small>','finance:'+item.id),
        money(item.amount))).join(''))+
    expenseStatistics(current)+
    card('Objetivos de poupança',btn('+ Objetivo','goal:new')+(state.goals.length?state.goals.map(x=>row(btn(esc(x.name),'goal:'+x.id),money(x.current)+' / '+money(x.target))+`<div class="bar"><i style="width:${Math.max(0,Math.min(100,n(x.current)/Math.max(1,n(x.target))*100))}%"></i></div>`).join(''):'<p class="muted">Define uma meta para acompanhar a tua poupança.</p>'))+'</div>';
}
function financeAction(action){
  if(action==='finance-next'){
    const period=financePeriod(mk());
    edit('Próximo recebimento',[field('date','Data de recebimento','date',period.end)],v=>{
      if(!v.date || v.date<=period.start){alert('Escolhe uma data posterior ao início do período.');return false;}
      const following=shiftMonth(period.nextKey,1);
      const limit=state.finance.find(x=>x.sourcePayslip===following)?.date || state.receiptDates?.[following];
      if(limit && v.date>=limit){alert('A data deve anteceder o recebimento seguinte já definido.');return false;}
      const income=state.finance.find(x=>x.sourcePayslip===period.nextKey);
      if(income) income.date=v.date;
      (state.receiptDates??={})[period.nextKey]=v.date;
      return 'Próximo recebimento atualizado';
    });
  }else if(action==='finance-categories'){
    showCategoryManager();
  }else if(action==='finance-category'||action==='new-category'){
    edit('Nova categoria',[field('name','Nome da categoria','text','')],v=>{
      const name=String(v.name||'').trim();
      if(!name){alert('Indica um nome.');return false;}
      state.financeCategories??=[...defaultFinanceCategories];
      if(!state.financeCategories.some(x=>x.toLowerCase()===name.toLowerCase()))state.financeCategories.push(name);
      return 'Categoria guardada';
    });
  }else if(action==='finance-import'){
    const key=mk(),existing=state.finance.find(x=>x.sourcePayslip===key);
    edit('Editar rendimento',[field('amount','Valor recebido (€) · deixa vazio para usar o recibo','number',existing?.amount??''),field('date','Data de recebimento','date',financePeriod(key).start)],v=>{
      if(!Number.isFinite(Number(v.amount))||Number(v.amount)<0){alert('Indica um valor válido.');return false;}
      if(!v.date){alert('Indica a data de recebimento.');return false;}
      (state.receiptDates??={})[key]=v.date;
      if(v.amount===''){
        state.finance=state.finance.filter(item=>item.sourcePayslip!==key);
        return 'Rendimento ligado ao recibo';
      }
      const entry={id:existing?.id||uid(),name:'Vencimento · '+key,date:v.date,type:'Rendimento',category:'Vencimento',amount:Number(v.amount),sourcePayslip:key};
      if(existing)Object.assign(existing,entry);else state.finance.push(entry);
      return 'Rendimento do recibo guardado';
    });
  }else if(action==='finance-partner'){
    const key=mk(),existing=state.finance.find(x=>x.sourcePartnerIncome===key),period=financePeriod(key);
    edit(existing?'Editar rendimento do companheiro':'Adicionar rendimento do companheiro',[
      field('amount','Valor recebido (€)','number',existing?.amount??''),
      field('date','Data de recebimento','date',existing?.date||period.start)
    ],v=>{
      if(!Number.isFinite(Number(v.amount))||Number(v.amount)<0){alert('Indica um valor válido.');return false;}
      if(!v.date||v.date<period.start||v.date>=period.end){alert('A data deve estar dentro do período financeiro.');return false;}
      const entry={id:existing?.id||uid(),name:'Rendimento do companheiro',date:v.date,type:'Rendimento',category:'Rendimento do companheiro',amount:Number(v.amount),sourcePartnerIncome:key};
      if(existing)Object.assign(existing,entry);else state.finance.push(entry);
      return 'Rendimento do companheiro guardado';
    });
  }else if(action==='finance-partner-remove'){
    const key=mk(),existing=state.finance.find(x=>x.sourcePartnerIncome===key);
    if(existing&&confirm('Remover o rendimento do companheiro deste período?')){state.finance=state.finance.filter(item=>item.id!==existing.id);save('Rendimento do companheiro removido');}
  }else if(action==='finance-budget'){
    const key=mk();
    edit('Orçamento do período',[field('amount','Limite de despesas (€)','number',state.financeBudgets?.[key]||0)],v=>{
      if(!Number.isFinite(Number(v.amount))||Number(v.amount)<0){alert('Indica um limite válido.');return false;}
      state.financeBudgets??={};state.financeBudgets[key]=Number(v.amount);
    });
  }
}
function showCategoryManager(){
  $('dialogTitle').textContent='Categorias';
  $('fields').innerHTML=`<div class="category-list">${(state.financeCategories||defaultFinanceCategories).map((name,index)=>`<button type="button" class="category-item" data-act="category-actions:${index}"><span>${esc(name)}</span><span aria-hidden="true">›</span></button>`).join('')}</div>`;
  $('form').onsubmit=e=>e.preventDefault();
  const actions=$('form').querySelector('.actions');
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  $('form').querySelector('button[type="submit"]').hidden=true;
  actions.insertAdjacentHTML('afterbegin','<button type="button" data-act="new-category" class="primary emoji-action" aria-label="Adicionar categoria" title="Adicionar categoria">➕<span class="sr-only">Adicionar categoria</span></button>');
  $('modal').showModal();
}
function showCategoryActions(index){
  const categories=state.financeCategories||defaultFinanceCategories,name=categories[index];
  if(name==null)return;
  $('dialogTitle').textContent=name;
  $('fields').innerHTML='<p class="muted">Escolhe uma ação para esta categoria.</p>';
  $('form').onsubmit=e=>e.preventDefault();
  const actions=$('form').querySelector('.actions');
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  $('form').querySelector('button[type="submit"]').hidden=true;
  actions.insertAdjacentHTML('afterbegin',`<button type="button" data-act="delete-category:${index}" class="danger emoji-action" aria-label="Apagar categoria" title="Apagar categoria">🗑️<span class="sr-only">Apagar</span></button><button type="button" data-act="edit-category:${index}" class="primary emoji-action" aria-label="Editar categoria" title="Editar categoria">✏️<span class="sr-only">Editar</span></button>`);
  $('modal').showModal();
}
function editCategory(index){
  const old=state.financeCategories[index];
  $('modal').close();
  edit('Editar categoria',[field('name','Nome da categoria','text',old)],v=>{
    const name=String(v.name||'').trim();
    if(!name){alert('Indica um nome.');return false;}
    if(state.financeCategories.some((category,i)=>i!==index&&category.toLowerCase()===name.toLowerCase())){alert('Essa categoria já existe.');return false;}
    state.financeCategories[index]=name;
    state.finance.forEach(item=>{if(item.category===old)item.category=name;});
    return 'Categoria atualizada';
  });
}
function deleteCategory(index){
  const categories=state.financeCategories||defaultFinanceCategories,name=categories[index];
  if(name==='Outros'){alert('A categoria Outros não pode ser apagada.');return;}
  if(!confirm(`Apagar a categoria ${name}? As despesas passam para Outros.`))return;
  state.financeCategories=categories.filter((_,i)=>i!==index);
  state.finance.forEach(item=>{if(item.category===name)item.category='Outros';});
  $('modal').close();save('Categoria apagada');
}
function stats(){let r=rows(mk()),h=totalHours(r);return monthBar()+`<div class="metrics">${metric('Horas',h.toFixed(1))}${metric('Dias registados',r.length)}${metric('Atividades',money(r.reduce((a,[d,e])=>a+n(e.income),0)))}</div>`+card('Distribuição de turnos',state.shifts.map(s=>{let count=r.reduce((a,[d,e])=>a+[e.code,e.second].filter(c=>c===s.code).length,0);return row(esc(s.name),count)+`<div class="bar"><i style="width:${Math.min(100,count/Math.max(1,r.length*2)*100)}%"></i></div>`}).join(''))}
function points(r){return reviewPoints(r)}
function siadap(){let earned=state.reviews.reduce((a,r)=>a+points(r),0),used=state.usage.reduce((a,r)=>a+n(r.points),0);return `<div class="metrics">${metric('Ganhos',earned)}${metric('Usados',used)}${metric('Saldo',earned-used)}</div>`+card('Avaliação',btn('+ Avaliação','review:new','primary')+[...state.reviews].sort((a,b)=>b.year-a.year).map(r=>row(btn(esc(siadapCycle(r.year).label)+' · '+esc(r.classification),'review:'+r.id),points(r)+' pts')).join(''))+card('Progressão',btn('+ Registar progressão','usage:new')+state.usage.map(r=>row(btn(esc(r.year),'usage:'+r.id),'-'+esc(r.points)+' pts')).join('')+'<p class="notice">Meta de referência: 8 pontos. Confirma a menção homologada e as condições administrativas.</p>')}
function settingsGroup(title, body) {
  const info={Perfil:['👤','Identificação, profissão e foto'],Remuneração:['💶','Salário base e prevenção'],'IRS e taxas':['🧾','IRS, Segurança Social e descontos'],'Alimentação e subsídios':['🍽️','Valores diários e subsídios'],Acumulação:['💼','Empregos, turnos e regras'],'Horário':['📅','Gestão de turnos e feriados municipais'],'Avisos e calendários':['🔔','Permissões e exportação'],Dados:['💾','Cópias de segurança e reposição'],Instalação:['📱','Acesso pelo ecrã principal'],Partilhar:['📤','Envia a app a outras pessoas'],'Legal e suporte':['💬','Privacidade e ajuda']}[title]||['⚙️',''];
  return `<details class="settings-group" data-group="${esc(title)}"><summary><span class="settings-symbol" aria-hidden="true">${info[0]}</span><span class="settings-heading"><strong>${esc(title)}</strong><small>${info[1]}</small></span></summary><div class="settings-body">${body}</div></details>`;
}
function settings(){return settingsView(state,{card:settingsGroup,btn,esc,money})+settingsGroup('Configuração inicial','<p class="notice">Podes rever a configuração guiada do perfil, remuneração e primeiro turno.</p><button type="button" class="primary" data-act="onboarding">✨ Abrir assistente</button>')+settingsGroup('Dados',btn('Exportar cópia JSON','backup')+btn('Importar cópia JSON','restore')+btn('Apagar dados','reset','danger')+'<p class="notice">Os dados ficam neste navegador. Não são sincronizados. Exporta regularmente uma cópia.</p>')+settingsGroup('Instalação','<h3>🍎 iPhone / iPad · Safari</h3><ol><li>Abre a app no Safari.</li><li>Toca em Partilhar e escolhe Adicionar ao ecrã principal.</li><li>Confirma em Adicionar.</li></ol><h3>🤖 Android · Chrome</h3><ol><li>Abre a app no Chrome.</li><li>Abre o menu ⋮ e escolhe Adicionar ao ecrã principal ou Instalar aplicação.</li><li>Confirma a instalação.</li></ol><p class="notice">O nome da opção pode variar conforme o navegador. Depois de instalada, abre a app pelo ícone no ecrã principal. A aplicação funciona offline após o primeiro carregamento bem-sucedido.</p>')+settingsGroup('Partilhar','<p>Conheces alguém a quem esta app possa ser útil?</p><button type="button" class="primary" data-act="share-app">📤 Partilhar app</button><button type="button" data-act="copy-app-link">🔗 Copiar link</button><p id="share-app-status" class="notice" role="status" aria-live="polite"></p>')+settingsGroup('Legal e suporte','<p><a href="https://vencimento.pt/privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></p><p><a href="https://vencimento.pt/suporte.html" target="_blank" rel="noopener">Contactar suporte</a></p><small>Vencimento PWA · 1.4</small>')}
function insights(){return monthBar()+analyticsView(state,month,{esc,card,metric,row})}
document.addEventListener('change',event=>{
  const control=event.target;
  if(control.matches('[data-analytics-window]')){
    const value=Number(control.value);
    if(![3,6,12].includes(value))return;
    state.analyticsWindow=value;save('Janela de análise guardada');
  }else if(control.matches('[data-analytics-complete]')){
    const period=control.dataset.analyticsComplete;
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))return;
    state.analyticsComplete={...state.analyticsComplete,[period]:control.checked};
    save('Estado do horário guardado');
    const historyPanel=document.querySelector('.an-history-review');
    if(historyPanel && period!==mk())historyPanel.open=true;
  }
});
const openSettings = new Set(['Perfil']);
let renderedTab;
function render() {
  const main = $('main');
  const avatar=$('profile-avatar'),photo=avatar.querySelector('img');
  avatar.classList.toggle('has-photo',!!state.settings.photo);
  photo.onerror=()=>{photo.onerror=null;photo.src='icon-192.png';avatar.classList.remove('has-photo');};
  photo.src=state.settings.photo||'icon-192.png';
  avatar.onclick=()=>{
    tab=4;render();
    const profile=main.querySelector('[data-group="Perfil"]');
    if(profile){profile.open=true;openSettings.add('Perfil');profile.querySelector('summary').focus();profile.scrollIntoView({block:'center',behavior:'smooth'});}
  };
  if (renderedTab === 4) {
    for (const group of main.querySelectorAll('details.settings-group')) {
      if (group.open) openSettings.add(group.dataset.group);
      else openSettings.delete(group.dataset.group);
    }
  }
  const changedTab = renderedTab !== tab;
  if (changedTab && tab !== 0) {
    selectedDays.clear();
    selectingDays = false;
  }
  const title = tabs[tab] || (tab === 5 ? 'Estatística' : 'Análise dos turnos');
  $('tabs').innerHTML = tabs.map((label, index) =>
    `<button data-act="tab:${index}" ${tab===index?'class="active" aria-current="page"':''}><span aria-hidden="true">${icons[index]}</span>${label}</button>`
  ).join('');
  main.innerHTML = `<h1 tabindex="-1">${title}</h1>`+[schedule,payslip,siadap,finance,settings,stats,insights][tab]();
  if(tab===0)main.insertAdjacentHTML('beforeend',activityUI(state,mk(),{esc,money,row,card,btn}));
  if(tab===4){
    const body=main.querySelector('[data-group="Remuneração"] .settings-body'),form=body.querySelector('form');
    const panel=document.createElement('div');panel.dataset.privatePayment='';panel.hidden=state.settings.remunerationMode!=='privateSector';
    panel.innerHTML=privatePaymentFields(state.settings.mainActivity,esc)+`<div data-activity-tiers>${activitySettings(state,{card,btn,row,money,esc})}</div>`;
    panel.querySelector('[data-act="activity:config"]')?.remove();
    form.classList.add('remuneration-form');
    const grid=form.querySelector('.settings-grid'),sector=form.elements.remunerationMode.closest('label');
    form.prepend(sector);sector.after(panel);
    const heading=document.createElement('h3');heading.textContent='Valores do salário';heading.dataset.salaryHeading='';grid.before(heading);
    syncPrivatePayment(form);
  }
  for (const group of main.querySelectorAll('details.settings-group')) group.open = openSettings.has(group.dataset.group);
  if (changedTab && renderedTab !== undefined) {
    main.querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  renderedTab = tab;
}
function download(name,content,type){let u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function financeFields(o){const weekdayOptions=[['1','Segunda-feira'],['2','Terça-feira'],['3','Quarta-feira'],['4','Quinta-feira'],['5','Sexta-feira'],['6','Sábado'],['0','Domingo']].map(([value,label])=>({value,label}));const defaultWeekday=String(o.recurrenceWeekday??new Date((o.date||today)+'T00:00:00').getDay());const merchantField=o.type==='Despesa'?field('merchant','Comerciante','text',o.merchant||''):null;const nameField=o.type==='Rendimento'?null:field('name','Descrição','text',o.name);return [nameField,field('date','Data','date',o.date||today),field('type','Tipo','select',o.type||'Despesa',['Despesa','Rendimento','Investimento','Poupança']),merchantField,field('category','Categoria','select',o.category||'Outros',(state.financeCategories||defaultFinanceCategories).map(x=>({value:x,label:x}))),field('amount','Valor (€)','number',o.amount||0),field('fixed','Despesa fixa','select',o.fixed||o.sourceFixedId?'Sim':'Não',['Não','Sim']),field('fixedValueMode','Valor nas repetições','select',o.variableFixed?'variable':'same',[{value:'same',label:'Repetir o valor base'},{value:'variable',label:'Permitir valor diferente em cada ocorrência'}]),field('recurrence','Periodicidade','select',o.recurrence||'monthly',[{value:'monthly',label:'Mensal'},{value:'weekly',label:'Semanal'}]),field('recurrenceWeekday','Dia da semana','select',defaultWeekday,weekdayOptions),field('directDebit','Paga por débito direto','checkbox',o.directDebit && !o.creditCard?'true':''),
    field('creditCard','Pago com cartão de crédito','checkbox',o.creditCard?'true':''),field('cashback','Despesa com cashback','select',o.cashback?'Sim':'Não',['Não','Sim']),field('cashbackPercent','Cashback (%)','number',o.cashbackPercent??'')].filter(Boolean)}
function rememberMerchant(movement){
  if(movement.type!=='Despesa'||!movement.merchant)return;
  state.financeMerchants??=[];
  const key=String(movement.merchantNif||movement.merchant).trim().toLocaleLowerCase();
  const known=state.financeMerchants.find(item=>item.key===key);
  const saved={key,merchant:movement.merchant,merchantNif:String(movement.merchantNif||'').trim(),category:movement.category||'Outros',description:movement.name||movement.merchant};
  if(known)Object.assign(known,saved);else state.financeMerchants.push(saved);
}
function record(collection,id,title,fields){let old=state[collection].find(x=>x.id===id);edit(title,collection==='finance'?financeFields(old||{}):[...fields(old||{}),field('action','Ação','select','Guardar',['Guardar',...(old?['Apagar']:[])])],v=>{if(v.action==='Apagar'){state[collection]=state[collection].filter(x=>x.id!==id);return}delete v.action;if(collection==='finance'){const recurringOccurrence=Boolean(old?.sourceFixedId);v.variableFixed=v.type==='Despesa'?(v.fixedValueMode?v.fixedValueMode==='variable':Boolean(old?.variableFixed)):false;delete v.fixedValueMode;v.cashback=v.type==='Despesa'&&v.cashback==='Sim';v.cashbackPercent=v.cashback?Number(v.cashbackPercent):0;if(v.cashback&&(!Number.isFinite(v.cashbackPercent)||v.cashbackPercent<=0||v.cashbackPercent>100)){alert('Indica uma percentagem de cashback entre 0,01 e 100.');return false;}v.name=v.type==='Rendimento'?'Rendimento':String(v.name||'').trim();v.category=v.type==='Despesa'?v.category:'';v.merchant=v.type==='Despesa'?String(v.merchant||'').trim():'';v.merchantNif=v.type==='Despesa'?String(v.merchantNif??old?.merchantNif??'').trim():'';v.recurrenceWeekday=v.recurrence==='weekly'?v.recurrenceWeekday:null;v.amount=n(v.amount);v.fixed=recurringOccurrence?false:v.fixed==='Sim';v.creditCard=v.type==='Despesa' && v.creditCard==='true';v.directDebit=v.type==='Despesa' && !v.creditCard && v.directDebit==='true';if(!v.fixed&&!recurringOccurrence)v.recurrence='monthly';}state[collection]=state[collection].filter(x=>x.id!==id);const movement={...old,...v,id:old?.id||uid()};state[collection].push(movement);if(collection==='finance')rememberMerchant(movement)});
  if(collection==='finance'&&!old)$('form').querySelector('.actions').insertAdjacentHTML('afterbegin','<button type="button" class="primary emoji-action" data-act="finance-qr" aria-label="Ler QR Code" title="Ler QR Code">📷<span class="sr-only">Ler QR Code</span></button>');
  if(collection==='finance' && old){
    const remove=document.createElement('button');
    remove.type='button'; remove.className='danger emoji-action'; remove.innerHTML='🗑️<span class="sr-only">Apagar</span>'; remove.title='Apagar'; remove.setAttribute('aria-label','Apagar'); remove.dataset.act='remove-movement';
    remove.onclick=()=>{if(!confirm('Apagar este movimento?'))return; if(old.sourceFixedId)(state.skippedExpenses??=[]).push(old.sourceFixedId+'|'+old.date); state.finance=state.finance.filter(item=>item.id!==id); $('modal').close(); save('Movimento apagado');};
    $('form').querySelector('[type="submit"]').before(remove);
  }
}
function act(a){if(a==='notification-permission'){enableNotifications();return;}if(a.startsWith('secondjob:')){editSecondJob(a.split(':')[1]);return;}if(a.startsWith('config:')){editConfiguration(state,a,{edit,field,uid});if(a==='config:photo')save();return;}let [cmd,id]=a.split(':');if(cmd==='tab'){tab=n(id);render()}else if(['prev','next','today'].includes(cmd)){month=cmd==='today'?new Date():new Date(month.getFullYear(),month.getMonth()+(cmd==='prev'?-1:1),1);month.setDate(1);render()}else if(cmd==='day'){let e=state.entries[id]||{},opts=['',...state.shifts.map(s=>s.code)];edit(id,[field('code','Turno principal','select',e.code,opts),field('second','Segundo turno','select',e.second,opts),field('income','Atividade extra (€)','number',e.income||0),field('extraShiftSlot','Horas extra','select',e.extraShiftSlot||'',[{value:'',label:'Nenhum'},{value:'primary',label:'Turno principal'},{value:'second',label:'Segundo turno'},{value:'both',label:'Ambos'}]),field('weeklyRest','Descanso semanal','select',e.weeklyRest===true||e.weeklyRest==='Sim'?'Sim':'Não',['Não','Sim'])],v=>{if(!v.code&&!v.second&&!n(v.income))delete state.entries[id];else state.entries[id]=v})}else if(cmd==='shifts'){edit('Gerir turnos',[field('code','Selecionar turno ou criar','select','Novo',['Novo',...state.shifts.map(s=>s.code)])],v=>{setTimeout(()=>act('shift:'+v.code),0)})}else if(cmd==='shift'){let s=shift(id)||{};edit('Turno',[field('code','Código','text',s.code),field('name','Nome','text',s.name),field('start','Início','time',s.start||'08:00'),field('end','Fim','time',s.end||'16:00'),field('color','Cor','color',s.color||'#007aff'),field('action','Ação','select','Guardar',['Guardar',...(s.code?['Apagar']:[])])],v=>{if(!v.code.trim()||!v.name.trim()){alert('Indica código e nome.');return false}if(v.code!==id&&shift(v.code)){alert('Código já existente.');return false}if(s.code&&['F','FER','FAL'].includes(s.code)&&(v.action==='Apagar'||v.code!==s.code)){alert('Código reservado.');return false}if(s.code&&Object.values(state.entries).some(e=>e.code===id||e.second===id)&&(v.action==='Apagar'||v.code!==id)){alert('Turno em utilização.');return false}state.shifts=state.shifts.filter(x=>x.code!==id);if(v.action!=='Apagar'){delete v.action;state.shifts.push(v)}})}else if(cmd==='finance')record('finance',id,'Movimento',o=>[field('name','Descrição','text',o.name),field('date','Data','date',o.date||today),field('type','Tipo','select',o.type||'Despesa',['Despesa','Rendimento','Investimento','Poupança']),field('category','Categoria','text',o.category),field('amount','Valor (€)','number',o.amount||0)]);else if(cmd==='goal')record('goals',id,'Objetivo',o=>[field('name','Nome','text',o.name),field('target','Meta (€)','number',o.target||0),field('current','Valor atual (€)','number',o.current||0)]);else if(cmd==='review')record('reviews',id,'Avaliação SIADAP',o=>[field('year','Primeiro ano do ciclo','number',o.year||new Date().getFullYear()),field('years','Anos válidos no biénio','select',o.years||'2',['1','2']),field('classification','Menção homologada','select',o.classification||'Bom',['Excelente','Muito Bom','Bom','Regular','Inadequado','Relevante','Adequado']),field('score','Nota quantitativa','number',o.score||0),field('objectives','Objetivos (texto)','text',o.objectives)]);else if(cmd==='usage')record('usage',id,'Progressão',o=>[field('year','Ano','number',o.year||new Date().getFullYear()),field('points','Pontos utilizados','number',o.points||8)]);else if(cmd==='profile'){let s=state.settings;edit('Perfil e remuneração',[field('name','Nome','text',s.name),field('profession','Profissão','select',s.profession,['Enfermagem','Medicina','Técnico Auxiliar de Saúde','Técnico Superior de Diagnóstico e Terapêutica','Assistente Operacional','Assistente Técnico','Outro']),...Object.entries({base:'Remuneração base (€)',meal:'Alimentação por dia (€)',irs:'IRS principal (%)',extraIrs:'IRS suplementar (%)',secondIrs:'IRS acumulação (%)',ss:'Segurança Social (%)',other:'Outros descontos fixos (€)',vacMonth:'Mês subsídio férias (1–12)',christmasMonth:'Mês subsídio Natal (1–12)'}).map(([k,l])=>field(k,l,'number',s[k]||0)),field('vac','Subsídio férias','select',s.vac,['não','duodécimos','integral']),field('christmas','Subsídio Natal','select',s.christmas,['não','duodécimos','integral'])],v=>{Object.assign(state.settings,v)})}else if(cmd==='adjust'){let o=state.adjustments[mk()]||{};edit('Valores manuais',[field('sup','Suplementos (€)','number',o.sup||0),field('ot','Horas extra (€)','number',o.ot||0),field('second','Acumulação (€)','number',o.second||0)],v=>{state.adjustments[mk()]=v})}else if(cmd==='holidays'){edit('Feriados municipais',[field('date','Dia (MM-DD)','text',''),field('action','Ação','select','Adicionar',['Adicionar','Remover'])],v=>{if(!/^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(v.date)){alert('Formato MM-DD.');return false}state.holidays=state.holidays.filter(x=>x.date!==v.date);if(v.action==='Adicionar')state.holidays.push({date:v.date})})}else if(cmd==='backup')download('vencimento-'+today+'.json',JSON.stringify(state,null,2),'application/json');else if(cmd==='restore'){let input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=async()=>{try{let v=JSON.parse(await input.files[0].text());if(v.version!==1||!['shifts','finance','goals','reviews','usage','holidays'].every(k=>Array.isArray(v[k]))||!v.entries||!v.settings||!v.adjustments)throw Error();if(confirm('Substituir todos os dados locais?')){state=v;save()}}catch{alert('Cópia inválida.')}};input.click()}else if(cmd==='reset'){if(confirm('Apagar definitivamente todos os dados locais?')){state=defaults();save()}}else if(cmd==='ics'){exportSchedule();return;let clean=s=>String(s).replace(/[\r\n]/g,' ').replace(/[,;\\]/g,'\\$&');download('vencimento-'+mk()+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vencimento PWA//PT',...rows(mk()).flatMap(([d,e])=>[e.code,e.second].filter(Boolean).map((c,i)=>['BEGIN:VEVENT','UID:'+d+'-'+i+'@vencimento.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+d.replace(/-/g,''),'SUMMARY:'+clean(shift(c)?.name||c),'END:VEVENT'].join('\r\n'))),'END:VCALENDAR'].join('\r\n'),'text/calendar')}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(!b)return;if(['finance-import','finance-budget','finance-next','finance-partner','finance-partner-remove'].includes(b.dataset.act))financeAction(b.dataset.act);else if(b.dataset.act.startsWith('select-'))handleDaySelection(b.dataset.act,b);else act(b.dataset.act)});$('ai').onclick=()=>{tab=6;render()};$('cancel').onclick=()=>$('modal').close();render();if(!state.settings.onboardingSeen)setTimeout(()=>{if(!onboardingDismissed&&!$('modal').open)showOnboarding()},120);if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.error);

document.addEventListener('submit',e=>{if(e.target.matches('[data-settings-form]')){e.preventDefault();saveSettings(state,e.target);save();checkNotifications();}});
document.addEventListener('change',e=>{
  if(e.target.name!=='remunerationMode'||!e.target.closest('[data-settings-form]'))return;
  const form=e.target.form,privateMode=e.target.value==='privateSector';
  const payment=form.querySelector('[data-private-payment]');if(payment)payment.hidden=!privateMode;
  const index=form.querySelector('[data-public-index]');
  if(index){index.hidden=privateMode;index.querySelector('select').disabled=privateMode;}
  const hours=form.querySelector('[data-private-hours]');
  if(hours)hours.hidden=!privateMode;
  const rate=form.querySelector('[data-computed-hourly]');
  if(rate)rate.readOnly=privateMode;
  const rules=form.parentElement.querySelector('[data-main-majorations]');
  if(rules)rules.hidden=!privateMode;
  updatePrivateHourlyRate(form);
  syncPrivatePayment(form);
});
function updatePrivateHourlyRate(form){
  if(!form||form.elements.remunerationMode?.value!=='privateSector')return;
  const base=Number(form.elements.base?.value)||0,weeklyHours=Number(form.elements.weeklyHours?.value)||0,rate=form.elements.baseRValue;
  if(rate)rate.value=weeklyHours>0?(base*12/(weeklyHours*52)).toFixed(2):'0.00';
}
document.addEventListener('input',e=>{
  if(!['base','weeklyHours'].includes(e.target.name)||!e.target.closest('[data-settings-form]'))return;
  updatePrivateHourlyRate(e.target.form);
});
document.addEventListener('input',e=>{
  if(e.target.name!=='merchant')return;
  const merchant=String(e.target.value||'').trim().toLocaleLowerCase(),merchantNif=merchant.replace(/^nif\s*/,'');
  const known=(state.financeMerchants||[]).find(item=>item.key===merchant||item.merchantNif===merchantNif);
  if(!known)return;
  const form=e.target.form;
  if(form?.elements.name&&!form.elements.name.value.trim())form.elements.name.value=known.description||known.merchant;
  if(form?.elements.category&&(!form.elements.category.value||form.elements.category.value==='Outros'))form.elements.category.value=known.category||'Outros';
});
document.addEventListener('change',async e=>{if(e.target.name==='type'){const name=e.target.form?.elements.name?.closest('label');if(name)name.hidden=e.target.value==='Rendimento';}if(e.target.id!=='profile-photo')return;const file=e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')||file.size>2*1024*1024){alert('Escolhe uma imagem até 2 MB.');return;}const reader=new FileReader();reader.onload=()=>{state.settings.photo=reader.result;save();};reader.readAsDataURL(file);});

function secondJobList(){const list=(state.secondJobEntries||[]).filter(e=>e.date.startsWith(mk()));return card('Acumulação',btn('+ Registar turno','secondjob:new')+list.map(e=>{const r=(state.rateRules||[]).find(r=>r.id===e.rateRuleID);return row(btn(esc(e.date)+' · '+esc(r?.code||'Turno removido'),'secondjob:'+e.id),esc((state.workplaces||[]).find(w=>w.id===r?.workplaceID)?.name||''));}).join(''));}
function editSecondJob(id){if(!state.rateRules?.length){alert('Adiciona um emprego e um turno de acumulação nas Definições.');return;}state.secondJobEntries??=[];const old=state.secondJobEntries.find(e=>e.id===id)||{};edit('Turno de acumulação',[field('date','Data','date',old.date||mk()+'-01'),field('rateRuleID','Turno','select',old.rateRuleID||state.rateRules[0].id,state.rateRules.map(r=>({value:r.id,label:((state.workplaces||[]).find(w=>w.id===r.workplaceID)?.name||'')+' · '+r.code}))),field('notes','Notas','text',old.notes||''),field('action','Ação','select','Guardar',['Guardar',...(old.id?['Apagar']:[])])],v=>{if(v.action==='Apagar'){state.secondJobEntries=state.secondJobEntries.filter(e=>e.id!==id);return;}if(!v.date)return false;const rule=state.rateRules.find(r=>r.id===v.rateRuleID);delete v.action;state.secondJobEntries=state.secondJobEntries.filter(e=>e.id!==id);state.secondJobEntries.push({...v,id:old.id||uid(),workplaceID:rule.workplaceID,shiftTypeCode:rule.code});});}
async function enableNotifications(){if(!('Notification'in window)){alert('Este navegador não disponibiliza notificações. Usa a exportação com lembretes.');return;}try{const permission=await Notification.requestPermission();alert(permission==='granted'?'Notificações autorizadas. Os avisos funcionam enquanto a app está aberta.':'Permissão não concedida. Podes usar os lembretes do calendário.');checkNotifications();}catch{alert('Não foi possível ativar notificações neste navegador.');}}
const notified=new Set();
function checkNotifications(){if(!state.settings.shiftNotificationsEnabled||!('Notification'in window)||Notification.permission!=='granted')return;for(const [date,e] of Object.entries(state.entries)){for(const code of [e.code,e.second]){const sh=shift(code);if(!sh||['F','FER','FAL'].includes(code))continue;const start=new Date(date+'T'+sh.start),due=start.getTime()-n(state.settings.shiftNotificationLeadMinutes??60)*60000,key=date+code+start.getTime();if(Date.now()>=due&&Date.now()<start.getTime()&&!notified.has(key)){notified.add(key);navigator.serviceWorker?.ready.then(reg=>reg.showNotification('Próximo turno: '+sh.name,{body:date+' às '+sh.start,tag:key})).catch(console.error);}}}}
setInterval(checkNotifications,30000);document.addEventListener('visibilitychange',checkNotifications);
function exportSchedule(){const clean=v=>String(v).replace(/[\\r\\n]/g,' ').replace(/[,;\\\\]/g,'\\\\$&'),stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';const events=[];const add=(date,code,sh)=>{if(!sh||['F','FER','FAL'].includes(code))return;const start=new Date(date+'T'+sh.start),end=new Date(date+'T'+sh.end);if(end<=start)end.setDate(end.getDate()+1);events.push(['BEGIN:VEVENT','UID:'+date+'-'+code+'@vencimento.local','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+clean(sh.name||code),...(state.settings.shiftNotificationsEnabled?['BEGIN:VALARM','TRIGGER:-PT'+n(state.settings.shiftNotificationLeadMinutes??60)+'M','ACTION:DISPLAY','DESCRIPTION:Próximo turno','END:VALARM']:[]),'END:VEVENT'].join('\\r\\n'));};for(const [d,e]of rows(mk()))for(const c of [e.code,e.second])add(d,c,shift(c));for(const e of (state.secondJobEntries||[]).filter(e=>e.date.startsWith(mk()))){const r=(state.rateRules||[]).find(r=>r.id===e.rateRuleID);if(r)add(e.date,r.id,{...r,name:r.code});}download('vencimento-'+mk()+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vencimento PWA//PT',...events,'END:VCALENDAR'].join('\\r\\n'),'text/calendar');}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-act^="delete-month-shift:"]');
  if (!button) return;
  deleteMonthlyShift(button.dataset.act.slice('delete-month-shift:'.length));
});

function deleteMonthlyShift(date) {
  if (!confirm('Apagar o turno deste dia?')) return;
  delete state.entries[date];
  save('Turno apagado');
}

let swipeGesture = null;
function finishSwipe(row, moved) {
  if (!row || !moved) return;
  document.querySelectorAll('.swipe-row.is-open').forEach(item => { if (item !== row) item.classList.remove('is-open'); });
  const content = row.querySelector('.swipe-content');
  row.classList.toggle('is-open', content.getBoundingClientRect().left < row.getBoundingClientRect().left - 28);
  content.style.transform = '';
  window.suppressSwipeClick = true;
  setTimeout(() => { window.suppressSwipeClick = false; }, 250);
}
document.addEventListener('click', event => {
  if (!window.suppressSwipeClick) return;
  window.suppressSwipeClick = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
document.addEventListener('pointerdown', event => {
  const row = event.target.closest('[data-swipe-row]');
  if (!row || event.target.closest('.swipe-delete')) return;
  swipeGesture = {row, startX: event.clientX, startY: event.clientY, opened: row.classList.contains('is-open'), moved: false};
  row.setPointerCapture?.(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (!swipeGesture) return;
  const {row, startX, startY, opened} = swipeGesture;
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;
  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { swipeGesture = null; return; }
  if ((!opened && dx < -8) || (opened && dx > 8)) {
    swipeGesture.moved = true;
    const offset = opened ? Math.min(0, -56 + dx) : Math.max(-56, dx);
    row.querySelector('.swipe-content').style.transform = `translateX(${offset}px)`;
    event.preventDefault();
  }
});
document.addEventListener('pointerup', event => {
  if (!swipeGesture) return;
  const {row, moved} = swipeGesture;
  finishSwipe(row, moved);
  swipeGesture = null;
});
document.addEventListener('touchstart', event => {
  if (swipeGesture || event.touches.length !== 1) return;
  const row = event.target.closest('[data-swipe-row]');
  if (!row || event.target.closest('.swipe-delete')) return;
  const touch = event.touches[0];
  swipeGesture = {row, startX: touch.clientX, startY: touch.clientY, opened: row.classList.contains('is-open'), moved: false};
}, {passive: true});
document.addEventListener('touchmove', event => {
  if (!swipeGesture || event.touches.length !== 1) return;
  const touch = event.touches[0];
  const dx = touch.clientX - swipeGesture.startX;
  const dy = touch.clientY - swipeGesture.startY;
  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { swipeGesture = null; return; }
  if ((!swipeGesture.opened && dx < -8) || (swipeGesture.opened && dx > 8)) {
    swipeGesture.moved = true;
    const offset = swipeGesture.opened ? Math.min(0, -56 + dx) : Math.max(-56, dx);
    swipeGesture.row.querySelector('.swipe-content').style.transform = `translateX(${offset}px)`;
    event.preventDefault();
  }
}, {passive: false});
document.addEventListener('touchend', () => {
  if (!swipeGesture) return;
  const {row, moved} = swipeGesture;
  finishSwipe(row, moved);
  swipeGesture = null;
}, {passive: true});

function dayEditorFields(id) {
  const e=state.entries[id]||{},opts=['',...state.shifts.map(s=>s.code)];
  return [field('code','Primeiro turno','select',e.code,opts),field('second','Segundo turno','select',e.second,opts),field('income','Atividade extra (€)','number',e.income||0),field('extraShiftSlot','Horas extra','select',e.extraShiftSlot||'',[{value:'',label:'Nenhum'},{value:'primary',label:'Primeiro turno'},{value:'second',label:'Segundo turno'},{value:'both',label:'Ambos'}]),field('weeklyRest','Descanso semanal','select',e.weeklyRest===true||e.weeklyRest==='Sim'?'Sim':'Não',['Não','Sim'])];
}
function openDayEditor(id) {
  edit(id,dayEditorFields(id),v=>{if(!v.code&&!v.second&&!n(v.income))delete state.entries[id];else state.entries[id]=v});
  $('form').querySelector('button[type="submit"]').hidden=false;
}
function showDay(id) {
  const e=state.entries[id]||{},date=new Date(id+'T00:00:00').toLocaleDateString('pt-PT',{dateStyle:'full'}),codes=[e.code,e.second].filter(Boolean).map(code=>shift(code)?.name||code);
  $('dialogTitle').textContent=date;
  $('fields').innerHTML=`<div class="day-preview">${row('Turno',codes.length?codes.join(' + '):'Sem turno')}${e.extraShiftSlot?row('Horas extra',e.extraShiftSlot==='both'?'Ambos os turnos':e.extraShiftSlot==='primary'?'Primeiro turno':'Segundo turno'):''}${n(e.income)?row('Atividade extra',money(e.income)):''}</div>`;
  $('form').onsubmit=e=>e.preventDefault();
  const actions=$('form').querySelector('.actions');
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  $('form').querySelector('button[type="submit"]').hidden=true;
  actions.insertAdjacentHTML('afterbegin',`<button type="button" data-act="delete-day:${id}" class="danger emoji-action" aria-label="Apagar turno" title="Apagar turno">🗑️<span class="sr-only">Apagar</span></button><button type="button" data-act="edit-day:${id}" class="primary emoji-action" aria-label="Editar turno" title="Editar turno">✏️<span class="sr-only">Editar</span></button>`);
  $('modal').showModal();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(!button)return;
  const action=button.dataset.act;
  if(action.startsWith('day:')){event.preventDefault();event.stopImmediatePropagation();const id=action.slice(4);if(state.entries[id])showDay(id);else openDayEditor(id);}
  else if(action.startsWith('edit-day:')){event.preventDefault();event.stopImmediatePropagation();$('modal').close();openDayEditor(action.slice(9));}
  else if(action.startsWith('delete-day:')){event.preventDefault();event.stopImmediatePropagation();const id=action.slice(11);if(confirm('Apagar o turno deste dia?')){delete state.entries[id];$('modal').close();save('Turno apagado');}}
},true);

let qrReader=null,qrStopPromise=null,qrProcessing=false,qrStartPromise=null,qrSession=0;
function setQrMode(photo){
  $('qr-live').setAttribute('aria-pressed',String(!photo));
  $('qr-capture').setAttribute('aria-pressed',String(photo));
  $('qr-help').textContent=photo?'Escolhe uma fotografia nítida com o QR completo. Se a seleção oferecer a opção, também podes tirar uma fotografia.':'A leitura é automática. Mostra o QR completo, mantém a fatura imóvel e afasta um pouco se a imagem estiver desfocada.';
}
function parseInvoiceQr(raw){
  let value=String(raw||'').trim();
  try{value=decodeURIComponent(value);}catch{}
  const fields={};
  for(const part of value.split(/[\r\n*＊]+/)){const separator=part.indexOf(':');if(separator>0)fields[part.slice(0,separator).trim().toUpperCase()]=part.slice(separator+1).trim();}
  const amountText=String(fields.O||'').replace(/\s/g,'').replace(',','.');
  const amount=amountText?Number(amountText):NaN;
  const dateText=String(fields.F||'');
  const date=/^\d{8}$/.test(dateText)?`${dateText.slice(0,4)}-${dateText.slice(4,6)}-${dateText.slice(6,8)}`:/^\d{4}-\d{2}-\d{2}$/.test(dateText)?dateText:'';
  return {amount,date,merchantNif:String(fields.A||'').replace(/^PT/i,''),document:fields.G||''};
}
function loadQrLibrary(){
  if(window.Html5Qrcode)return Promise.resolve();
  return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';script.onload=resolve;script.onerror=()=>reject(new Error('Não foi possível carregar o leitor QR.'));document.head.append(script);});
}
async function openInvoiceQr(){
  const dialog=$('qr-modal'),status=$('qr-status');
  setQrMode(false);
  if(!window.isSecureContext){status.textContent='A leitura da câmara requer uma ligação segura (HTTPS).';dialog.showModal();return;}
  if(qrStopPromise)await qrStopPromise;
  if(qrReader)await stopInvoiceQr();
  const session=++qrSession;
  $('qr-reader').replaceChildren();
  qrProcessing=false;
  if(!dialog.open)dialog.showModal();status.textContent='A carregar o leitor…';
  try{
    await loadQrLibrary();
    if(session!==qrSession||!dialog.open)return;
    const qrFormat=window.Html5QrcodeSupportedFormats?.QR_CODE;
    qrReader=new Html5Qrcode('qr-reader',qrFormat===undefined?false:{formatsToSupport:[qrFormat],verbose:false});
    const config={fps:10,disableFlip:false,videoConstraints:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}};
    status.textContent='A procurar o QR Code… aproxima ou afasta a fatura até ficar nítida.';
    qrStartPromise=qrReader.start({facingMode:'environment'},config,text=>{if(session===qrSession)fillInvoiceFromQr(text);});
    await qrStartPromise;
  }catch(error){
    if(session!==qrSession)return;
    const message=String(error?.message||error||'');
    status.textContent=/NotAllowed|Permission|denied/i.test(message)?'Permite o acesso à câmara nas definições do navegador. Também podes usar o botão de fotografia.':/NotFound|Overconstrained/i.test(message)?'Não foi encontrada uma câmara compatível. Usa o botão de fotografia.':'Não foi possível iniciar o leitor. Verifica a ligação à internet e a permissão da câmara, ou usa uma fotografia.';
  }finally{qrStartPromise=null;}
}
function fillInvoiceFromQr(text){
  const status=$('qr-status'),data=parseInvoiceQr(text);
  if(qrProcessing)return true;
  if(!Number.isFinite(data.amount)||data.amount<0){status.textContent='QR detetado, mas não encontrei o valor total da fatura.';return false;}
  qrProcessing=true;
  const form=$('form');
  if(form.elements.amount)form.elements.amount.value=data.amount;
  if(form.elements.date)form.elements.date.value=data.date||today;
  if(form.elements.name)form.elements.name.value=data.document?'Fatura '+data.document:'Fatura';
  if(form.elements.merchant)form.elements.merchant.value=data.merchantNif?'NIF '+data.merchantNif:'';
  let nif=form.elements.merchantNif;
  if(!nif){nif=document.createElement('input');nif.type='hidden';nif.name='merchantNif';form.append(nif);}
  nif.value=data.merchantNif;
  const appStatus=$('status');
  appStatus.textContent='✅ Leitura concluída. Confirma e guarda a despesa.';
  clearTimeout(fillInvoiceFromQr.statusTimer);
  fillInvoiceFromQr.statusTimer=setTimeout(()=>{appStatus.textContent='';},4000);
  void stopInvoiceQr();
  return true;
}
async function scanInvoicePhoto(file){
  const status=$('qr-status');
  if(!file)return;
  setQrMode(true);
  if(qrStopPromise)await qrStopPromise;
  if(qrReader)await stopInvoiceQr();
  const session=++qrSession;
  qrProcessing=false;
  $('qr-reader').replaceChildren();
  if(!$('qr-modal').open)$('qr-modal').showModal();
  status.textContent='A ler a fotografia…';
  try{
    let decoded='';
    if('BarcodeDetector' in window){
      try{
        const bitmap=await createImageBitmap(file),detector=new BarcodeDetector({formats:['qr_code']}),codes=await detector.detect(bitmap);
        bitmap.close();
        decoded=codes[0]?.rawValue||'';
      }catch{}
    }
    if(!decoded){
      await loadQrLibrary();
      if(session!==qrSession||!$('qr-modal').open)return;
      qrReader=new Html5Qrcode('qr-reader');
      const reader=qrReader;
      try{decoded=await reader.scanFile(file,true);}catch{}
      if(!decoded)decoded=await scanInvoiceCrops(file,
        crop=>reader.scanFile(crop,false),
        ()=>session===qrSession&&$('qr-modal').open,
        (attempt,total)=>{status.textContent=`A procurar o QR em detalhe… ${attempt}/${total}`;});
    }
    if(session!==qrSession||!$('qr-modal').open)return;
    if(!decoded){status.textContent='Não consegui ler o código. Alisa a fatura e fotografa apenas o QR, com uma pequena margem branca, boa luz e sem reflexos.';return;}
    if(!fillInvoiceFromQr(decoded))status.textContent='O QR foi lido, mas não contém um total de fatura reconhecido.';
  }catch{if(session===qrSession)status.textContent='Não foi possível ler esta fotografia. Tenta uma imagem nítida só do QR, incluindo a margem branca.';}
}
function stopInvoiceQr(closeDialog=true){
  qrSession++;
  if(qrStopPromise)return qrStopPromise;
  const reader=qrReader;
  qrReader=null;
  qrStopPromise=(async()=>{
    if(qrStartPromise){try{await qrStartPromise;}catch{}}
    if(reader){try{await reader.stop();}catch{}try{await reader.clear();}catch{}}
    if(closeDialog&&$('qr-modal').open)$('qr-modal').close();
  })().finally(()=>{qrStopPromise=null;});
  return qrStopPromise;
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-act="finance-qr"]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();openInvoiceQr();},true);
$('qr-cancel').addEventListener('click',stopInvoiceQr);
$('qr-modal').addEventListener('cancel',event=>{event.preventDefault();void stopInvoiceQr();});
$('qr-live').addEventListener('click',()=>{void openInvoiceQr();});
$('qr-capture').addEventListener('click',()=>{
  setQrMode(true);
  // Open the picker synchronously to preserve the browser's user gesture.
  $('qr-file').value='';$('qr-file').click();
  void stopInvoiceQr(false).then(()=>{
    $('qr-reader').replaceChildren();
    $('qr-status').textContent='Escolhe uma fotografia ou volta à leitura em direto.';
  });
});
$('qr-file').addEventListener('change',event=>scanInvoicePhoto(event.target.files?.[0]));
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-finance-day]');
  if(!button)return;
  const details=$('finance-day-details'),date=button.dataset.financeDay;
  if(!details)return;
  const current=financialSummary(mk(),state.finance),items=current.items.filter(item=>item.type==='Despesa'&&item.date===date).sort((a,b)=>a.name.localeCompare(b.name));
  document.querySelectorAll('[data-finance-day]').forEach(day=>{day.setAttribute('aria-expanded',String(day===button));});
  if(details.dataset.date===date&&!details.hidden){details.hidden=true;details.dataset.date='';return;}
  details.dataset.date=date;
  details.hidden=false;
  details.innerHTML=`<h3>Despesas de ${new Date(date+'T00:00:00').toLocaleDateString('pt-PT',{day:'numeric',month:'long'})}</h3>${items.length?items.map(item=>`<div class="finance-day-detail ${item.directDebit?'is-direct-debit':''}"><span>${esc(item.name||'Despesa')}<small>${esc(item.category||'Outros')}${item.directDebit?' · Débito direto':''}${item.creditCard?' · Cartão de crédito':''}</small></span><span class="finance-day-detail-end"><strong>${money(item.amount)}</strong><button type="button" class="finance-day-detail-action" data-act="finance:${esc(item.id)}" aria-label="Editar ${esc(item.name||'despesa')}">✏️</button></span></div>`).join(''):'<p class="muted">Sem despesas neste dia.</p>'}`;
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-finance-category]');
  if(button)showFinanceCategoryDetails(button.dataset.financeCategory);
});
function syncFinanceRecurrenceFields(){
  const directDebit=$('fields')?.querySelector('[name="directDebit"]');
  for (const checkbox of $('fields').querySelectorAll('input[type="checkbox"][name="directDebit"],input[type="checkbox"][name="creditCard"]')) {
    if (checkbox.dataset.initialized) continue;
    checkbox.checked=checkbox.value==='true';
    checkbox.value='true';
    checkbox.dataset.initialized='true';
  }
  const fixed=$('fields')?.querySelector('[name="fixed"]');
  if(!fixed)return;
  const controls=$('form').elements;
  const expense=controls.namedItem('type').value==='Despesa';
  const recurring=expense && fixed.value==='Sim';
  const recurrence=controls.namedItem('recurrence');
  const weekly=recurrence.value==='weekly';
  for(const [name,visible] of Object.entries({
    category:expense, fixed:expense, directDebit:expense, creditCard:expense,
    fixedValueMode:expense && fixed.value==='Sim',
    cashback:expense, cashbackPercent:expense && controls.namedItem('cashback').value==='Sim',
    recurrence:recurring, recurrenceWeekday:recurring && weekly
  })){
    const control=controls.namedItem(name);
    control.disabled=!visible;
    control.closest('label').hidden=!visible;
  }
  directDebit.value='true';
  const cashbackPercent=controls.namedItem('cashbackPercent');
  cashbackPercent.min='0.01';cashbackPercent.max='100';cashbackPercent.step='0.01';cashbackPercent.required=!cashbackPercent.disabled;
  const day=Number(controls.namedItem('date').value.slice(8));
  recurrence.querySelector('[value="monthly"]').textContent=day ? 'Mensal · dia '+day : 'Mensal';
}
new MutationObserver(syncFinanceRecurrenceFields).observe($('fields'),{childList:true});
document.addEventListener('change',event=>{
  const control=event.target;
  if(control.checked && ['creditCard','directDebit'].includes(control.name)){
    const other=control.name==='creditCard'?'directDebit':'creditCard';
    control.form.elements.namedItem(other).checked=false;
  }
  if(['type','fixed','fixedValueMode','recurrence','date','cashback'].includes(event.target.name))syncFinanceRecurrenceFields();
});

function showShiftManager() {
  $('dialogTitle').textContent='Gerir turnos';
  $('fields').innerHTML=`<div class="shift-manager-list">${state.shifts.map(s=>`<button type="button" data-act="edit-shift:${esc(s.code)}"><span><strong>${esc(s.code)}</strong> · ${esc(s.name)}</span><span aria-hidden="true">›</span></button>`).join('')}</div>`;
  $('form').onsubmit=e=>e.preventDefault();
  const actions=$('form').querySelector('.actions');
  actions.querySelectorAll('[data-act]').forEach(button=>button.remove());
  $('form').querySelector('button[type="submit"]').hidden=true;
  actions.insertAdjacentHTML('afterbegin','<button type="button" data-act="create-shift" class="primary emoji-action" aria-label="Adicionar turno" title="Adicionar turno">➕<span class="sr-only">Adicionar</span></button>');
  $('modal').showModal();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(!button)return;
  if(button.dataset.act==='shifts'){event.preventDefault();event.stopImmediatePropagation();showShiftManager();}
  else if(button.dataset.act==='create-shift'){event.preventDefault();event.stopImmediatePropagation();$('modal').close();act('shift:');}
  else if(button.dataset.act.startsWith('edit-shift:')){event.preventDefault();event.stopImmediatePropagation();$('modal').close();act('shift:'+button.dataset.act.slice(11));}
},true);
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(!button||(!['finance-categories','finance-category','new-category'].includes(button.dataset.act)&&!button.dataset.act.startsWith('category-actions:')&&!button.dataset.act.startsWith('edit-category:')&&!button.dataset.act.startsWith('delete-category:')))return;
  event.preventDefault();event.stopImmediatePropagation();
  const action=button.dataset.act;
  if(action==='finance-category'||action==='new-category'){$('modal').close();financeAction(action);}
  else if(action==='finance-categories')financeAction(action);
  else if(action.startsWith('category-actions:'))showCategoryActions(Number(action.slice(17)));
  else if(action.startsWith('edit-category:'))editCategory(Number(action.slice(14)));
  else if(action.startsWith('delete-category:'))deleteCategory(Number(action.slice(16)));
},true);
