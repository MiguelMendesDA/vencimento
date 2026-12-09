import { youngSettings, exemptionPercent, IRS_JOVEM_IAS } from './IRSJovem.js';
import {preventionSection} from './PreventionSettings.js';
import {readPrivatePayment} from './MainActivity.js';
import { RemunerationTable, ProfessionCatalog, SalarySettings, PrivateSupplementRuleStore } from './VencimentoModels.js';

export function settingsView(state, {card,btn,esc,money}) {
  const s=state.settings;
  if(!state.privateRules)state.privateRules=PrivateSupplementRuleStore.fallbackRules(new SalarySettings()).map((r,i)=>({...r,id:'private-'+i,start:String(r.startHour).padStart(2,'0')+':'+String(r.startMinute).padStart(2,'0'),end:String(r.endHour).padStart(2,'0')+':'+String(r.endMinute).padStart(2,'0')}));
  const groups={
    'Perfil':[['name','Nome'],['profession','Profissão',ProfessionCatalog.options.map(o=>o.title)],['mainHospitalName','Emprego principal']],
    'Remuneração':[['remunerationMode','Tipo',['publicSector','privateSector']],...(ProfessionCatalog.option(s.profession).id==='nursing'?[['remunerationIndex','Índice remuneratório',RemunerationTable.map(o=>String(o.index))]]:[]),['base','Salário base mensal (€)','number'],['weeklyHours','Horas semanais','number'],['baseRValue','Valor hora (€)','number'],['dayStart','Início diurno / fim noturno','time'],['dayEnd','Fim diurno / início noturno','time']],
    'IRS e taxas':[['irs','IRS (%)','number'],['extraIrs','IRS suplementar (%)','number'],['ss','Segurança Social (%)','number']],
    'Alimentação e subsídios':[['includeMealAllowance','Subsídio de alimentação','boolean'],['meal','Alimentação diária (€)','number'],['mealAllowancePaymentMode','Pagamento',['cash','card']],['vac','Subsídio de férias',['não','duodécimos','integral']],['christmas','Subsídio de Natal',['não','duodécimos','integral']],['vacMonth','Mês de férias','month'],['christmasMonth','Mês de Natal','month']],
  };
  const labels={publicSector:'Emprego público',privateSector:'Privado',cash:'Dinheiro',card:'Cartão'};
  const input=(key,label,type='text',value=s[key]??'')=>`<label>${esc(label)}${Array.isArray(type)?`<select name="${key}">${type.map(v=>`<option value="${esc(v)}" ${String(value)===v?'selected':''}>${esc(key==='remunerationIndex'?(v+' · '+money(RemunerationTable.find(o=>o.index===Number(v)).baseMonthlySalary)):labels[v]||v)}</option>`).join('')}</select>`:type==='boolean'?`<select name="${key}"><option value="true" ${value===true?'selected':''}>Sim</option><option value="false" ${value!==true?'selected':''}>Não</option></select>`:`<input name="${key}" type="${type==='month'?'number':type}" value="${esc(value)}" ${type==='month'?'min="1" max="12" step="1"':type==='number'?'min="0" step="any"':''}>`}</label>`;
  const salary=new SalarySettings();
  const values={...salary,shiftNotificationsEnabled:false,shiftNotificationLeadMinutes:60,...s,dayStart:s.dayStart||'07:00',dayEnd:s.dayEnd||'20:00'};
  if(values.remunerationMode==='privateSector'){
    const weeklyHours=Number(values.weeklyHours)||40;
    values.baseRValue=weeklyHours>0?Number(values.base||0)*12/(weeklyHours*52):0;
  }
  let html=card('Aprender a usar a app','<p>Descobre onde criar turnos, o significado dos ícones e como usar as ferramentas.</p>'+btn('Abrir guia da app','getting-started'))+'<p class="notice">Configura o teu perfil e as regras usadas no recibo. Guarda cada secção após editar.</p>';

  const collections={workplaces:['Empregos adicionais','name'],rateRules:['Turnos','code'],premiums:['Escalões','title'],privateRules:['Regras de majoração','title'],otherDeductions:['Outros descontos','name'],monthlyIRSRates:['IRS por mês','period']};
  const ruleSummary=(key,x)=>{
    if(key==='premiums')return `${x.fromHours||0}–${Number(x.toHours)>0?x.toHours:'∞'} h/mês · +${x.premiumPercent||0}% · ${x.rateRuleID?(state.rateRules||[]).find(r=>r.id===x.rateRuleID)?.code||'Turno':'Todo o emprego'}`;
    if(key==='privateRules')return `${({weekday:'Dias úteis',weekend:'Fim de semana',saturday:'Sábado',sunday:'Domingo',holiday:'Feriados',any:'Todos os dias'})[x.dayKind]||x.dayKind} · ${x.start||'00:00'}–${x.end||'00:00'} · +${x.majorationPercent||0}%`;
    if(key==='rateRules')return `${x.start}–${x.end} · ${money(x.hourlyRate)}/h`;
    return '';
  };
  const renderCollection=(key,[title,label],workplaceID='',heading=true)=>{
    const items=(state[key]||[]).filter(x=>workplaceID?x.workplaceID===workplaceID:key==='privateRules'?!x.workplaceID:true);
    return `<div class="settings-subsection"><div class="settings-section-heading">${heading?`<h3>${esc(title)} <small>(${items.length})</small></h3>`:'<span></span>'}<button type="button" class="emoji-action" data-act="config:${key}:new${workplaceID?':'+esc(workplaceID):''}" aria-label="Adicionar: ${esc(title)}" title="Adicionar: ${esc(title)}">➕</button></div>${items.map(x=>`<div class="settings-record">${btn((['premiums','privateRules'].includes(key)?esc(ruleSummary(key,x)):esc(x[label]||`${x.year||''}-${x.month||''}`)+`<small class="finance-meta">${esc(ruleSummary(key,x))}</small>`),`config:${key}:${x.id}`)}<small>${x.isEnabled===false?'Inativo':'›'}</small></div>`).join('')||'<p class="settings-empty">Sem registos. Usa ➕ para adicionar.</p>'}</div>`;
  };
  const profilePhoto=`${s.photo?`<img src="${esc(s.photo)}" width="72" height="72" style="border-radius:50%;object-fit:cover" alt="Foto de perfil">`:''}<label>Adicionar ou alterar foto<input type="file" accept="image/*" id="profile-photo"></label>${btn('Remover foto','config:photo')}`;
  for(const [title,fields] of Object.entries(groups)) html+=card(title,`<form data-settings-form><div class="settings-grid">${fields.map(([k,l,t])=>{let rendered=input(k,l,t,values[k]);if(k==='remunerationIndex')rendered=rendered.replace('<label>',`<label data-public-index ${values.remunerationMode==='privateSector'?'hidden':''}>`).replace('<select ',`<select ${values.remunerationMode==='privateSector'?'disabled':''} `);if(k==='weeklyHours')rendered=rendered.replace('<label>',`<label data-private-hours ${values.remunerationMode==='privateSector'?'':'hidden'}>`);if(k==='baseRValue')rendered=rendered.replace('<label>',`<label data-hourly-rate>`).replace('<input ',`<input data-computed-hourly="true" ${values.remunerationMode==='privateSector'?'readonly':''} `);return rendered;}).join('')}</div><button class="primary emoji-action" aria-label="Guardar ${esc(title.toLowerCase())}" title="Guardar">💾<span class="sr-only">Guardar ${title.toLowerCase()}</span></button></form>${title==='IRS e taxas'?youngSettings(s,esc,money)+renderCollection('monthlyIRSRates',collections.monthlyIRSRates)+renderCollection('otherDeductions',collections.otherDeductions):''}${title==='Remuneração'?preventionSection(s.prevention,'',esc):''}${title==='Perfil'?'<div class="settings-subsection"><h3>Foto de perfil</h3>'+profilePhoto+'</div>':''}${title==='Remuneração'?`<div data-main-majorations ${values.remunerationMode==='privateSector'?'':'hidden'}>${renderCollection('privateRules',['Majorações do emprego principal','title'])}</div>`:''}`);
  const groupedKeys=['rateRules','privateRules','premiums'];
  const workplaceGroups=(state.workplaces||[]).map(workplace=>`<div class="employment-group"><h3>💼 ${esc(workplace.name)} ${btn('✏️',`config:workplaces:${workplace.id}`)}</h3>${preventionSection(workplace.prevention,workplace.id,esc)}<p class="muted">IRS de acumulação: ${Number(workplace.secondIrs??state.settings.secondIrs??0)}%</p>${groupedKeys.map(key=>renderCollection(key,collections[key],workplace.id)).join('')}</div>`).join('');

  html+=card('Acumulação',btn('+ Adicionar','config:workplaces')+workplaceGroups+(workplaceGroups?'':'<p class="settings-empty">Adiciona um emprego para configurar turnos, escalões e majorações.</p>')+'<p class="notice">Escalões: horas acumuladas por mês e por emprego ou turno. Majorações por horário: aplica-se a maior percentagem em cada minuto. Os dois acréscimos somam-se sobre o valor base.</p>');

  const municipalHolidayList=(state.holidays||[]).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(item=>{const [month,day]=String(item.date||'').split('-');return `<button type="button" class="settings-record municipal-holiday-row" data-act="holiday-edit:${esc(item.date)}"><span>📍 ${esc(day||'—')}-${esc(month||'—')}${item.title?` · ${esc(item.title)}`:''}</span><span aria-hidden="true">✎</span></button>`;}).join('');
  html+=card('Horário',btn('Gerir turnos','shifts')+btn('Feriados municipais','holidays')+btn('Exportar calendário','ics')+`<div class="settings-subsection"><h3>Feriados inseridos <small>(${(state.holidays||[]).length})</small></h3>${municipalHolidayList||'<p class="settings-empty">Ainda não adicionaste feriados municipais.</p>'}</div>`);
  html+=card('Avisos e calendários',`<form data-settings-form><div class="settings-grid">${input('shiftNotificationsEnabled','Lembretes dos turnos','boolean',values.shiftNotificationsEnabled)}${input('shiftNotificationLeadMinutes','Antecedência (minutos)','select',values.shiftNotificationLeadMinutes,['15','30','60','120','240','1440'])}</div><button class="primary emoji-action" aria-label="Guardar avisos" title="Guardar avisos">💾<span class="sr-only">Guardar avisos</span></button></form>${btn('Autorizar notificações','notification-permission')+btn('Exportar turnos com lembretes','ics')}<p class="notice">Os avisos do navegador funcionam com a app aberta. Para receber avisos com a app fechada, importa os turnos com lembretes no teu calendário. Depois de alterar o horário, volta a exportar.</p>`);
  return html;
}

export function saveSettings(state,form) {
  const data=Object.fromEntries(new FormData(form));
  if('activity_enabled' in data){state.settings.mainActivity=readPrivatePayment(data);if(data.remunerationMode!=='privateSector')state.settings.mainActivity.enabled=false;for(const key of Object.keys(data))if(key.startsWith('activity_'))delete data[key];}
  if(form.dataset.irsYoungYear){
    const year=Number(form.dataset.irsYoungYear), eligibleYear=Number(data.eligibleYear);
    if(!IRS_JOVEM_IAS[year] || !exemptionPercent(eligibleYear))return;
    state.settings.irsYoungByYear={...state.settings.irsYoungByYear,[year]:{enabled:data.enabled==='true',eligibleYear}};
    return;
  }
  for(const input of form.querySelectorAll('input[type=number]:not(:disabled)')) if(!input.name.startsWith('activity_'))data[input.name]=Number(input.value);
  for(const key of ['includeMealAllowance','shiftNotificationsEnabled'])if(key in data)data[key]=data[key]==='true';
  if((data.remunerationMode??state.settings.remunerationMode??'publicSector')==='publicSector' && ProfessionCatalog.option(data.profession??state.settings.profession).id==='nursing' && ('remunerationIndex'in data||('profession'in data&&data.profession!==state.settings.profession))){
    data.remunerationIndex=Number(data.remunerationIndex??state.settings.remunerationIndex??19);
    const option=RemunerationTable.find(o=>o.index===Number(data.remunerationIndex));
    if(option)Object.assign(data,{base:option.baseMonthlySalary,baseRValue:option.rValue});
  }
  if((data.remunerationMode??state.settings.remunerationMode??'publicSector')==='privateSector'&&!state.settings.mainActivity?.enabled){
    const weeklyHours=Number(data.weeklyHours??state.settings.weeklyHours??40),base=Number(data.base??state.settings.base??0);
    data.weeklyHours=weeklyHours;
    data.baseRValue=weeklyHours>0?base*12/(weeklyHours*52):0;
  }
  Object.assign(state.settings,data);
}

export function editConfiguration(state,action,{edit,field,uid}) {
  const [,key,rawId,contextWorkplaceID]=action.split(':');
  const id=rawId&&rawId!=='new'?rawId:undefined;
  const selectedWorkplaceID=contextWorkplaceID||state[key]?.find(x=>x.id===id)?.workplaceID||'';
  if(key==='photo'){delete state.settings.photo;return;}
  const schemas={
    workplaces:[['name','Nome'],['secondIrs','IRS acumulação (%)','number']],
    rateRules:[['workplaceID','Emprego', (state.workplaces||[]).filter(w=>!selectedWorkplaceID||w.id===selectedWorkplaceID).map(w=>({value:w.id,label:w.name}))],['code','Sigla'],['dayCategory','Tipo',['weekday','weekend']],['start','Início','time'],['end','Fim','time'],['hourlyRate','Valor/hora (€)','number']],
    premiums:[['rateRuleID','Aplicar ao turno (vazio = emprego inteiro)',[{value:'',label:'Todo o emprego'},...(state.rateRules||[]).filter(r=>!selectedWorkplaceID||r.workplaceID===selectedWorkplaceID).map(r=>({value:r.id,label:r.code+' · '+((state.workplaces||[]).find(w=>w.id===r.workplaceID)?.name||'')}))]],['workplaceID','Emprego',(state.workplaces||[]).filter(w=>!selectedWorkplaceID||w.id===selectedWorkplaceID).map(w=>({value:w.id,label:w.name}))],['title','Nome'],['fromHours','A partir de horas mensais','number'],['toHours','Até horas (0 = sem limite)','number'],['premiumPercent','Majoração (%)','number'],['isEnabled','Ativo',['Sim','Não']]],
    privateRules:[['workplaceID','Emprego',(state.workplaces||[]).filter(w=>!selectedWorkplaceID||w.id===selectedWorkplaceID).map(w=>({value:w.id,label:w.name}))],['title','Nome'],['dayKind','Tipo de dia',['weekday','weekend','saturday','sunday','holiday','any']],['start','Início','time'],['end','Fim','time'],['majorationPercent','Majoração (%)','number'],['isEnabled','Ativo',['Sim','Não']]],
    otherDeductions:[['name','Nome'],['mode','Tipo',['fixed','rate']],['fixedAmount','Valor fixo (€)','number'],['ratePercent','Percentagem (%)','number']],
    monthlyIRSRates:[['year','Ano','number'],['month','Mês (1–12)','number'],['irsRatePercent','IRS (%)','number'],['overtimeIrsRatePercent','IRS suplementar (%)','number'],['secondJobIrsRatePercent','IRS acumulação (%)','number']]
  };
  if(!schemas[key])return;
  if(['premiums','privateRules'].includes(key))schemas[key]=schemas[key].filter(([name])=>name!=='title');
  const mainRule=key==='privateRules'&&!selectedWorkplaceID;
  if(mainRule)schemas.privateRules=schemas.privateRules.filter(([name])=>name!=='workplaceID');
  if(!mainRule&&['rateRules','premiums','privateRules'].includes(key)&&!state.workplaces?.length){alert('Adiciona primeiro um emprego.');return;}
  state[key]??=[]; const old={...state[key].find(x=>x.id===id)}; if(!old.id)Object.assign(old,{year:new Date().getFullYear(),month:new Date().getMonth()+1,start:'08:00',end:'16:00'});
  if(key==='workplaces'&&old.secondIrs==null)old.secondIrs=state.settings.secondIrs??0;
  const optionLabels={weekday:'Semana',weekend:'Fim de semana',saturday:'Sábado',sunday:'Domingo',holiday:'Feriado / descanso',any:'Qualquer dia',fixed:'Valor fixo',rate:'Percentagem'};
  for(const entry of schemas[key])if(Array.isArray(entry[2]))entry[2]=entry[2].map(o=>typeof o==='string'?{value:o,label:optionLabels[o]||o}:o);
  edit('Editar configuração',schemas[key].map(([k,l,t])=>field(k,l,Array.isArray(t)?'select':t||'text',k==='isEnabled'?(old[k]===false?'Não':'Sim'):old[k]??(t==='number'?0:t==='time'?'00:00':Array.isArray(t)?(t[0]?.value??t[0]):''),Array.isArray(t)?t:[])).concat(field('action','Ação','select','Guardar',['Guardar',...(id?['Apagar']:[])])),v=>{
    if(v.action==='Apagar'){if((key==='workplaces'&&((state.rateRules||[]).some(r=>r.workplaceID===id)||(state.premiums||[]).some(r=>r.workplaceID===id)||(state.privateRules||[]).some(r=>r.workplaceID===id)))||(key==='rateRules'&&((state.secondJobEntries||[]).some(e=>e.rateRuleID===id)||(state.premiums||[]).some(r=>r.rateRuleID===id)))){alert('Este registo está em utilização. Remove primeiro os registos associados.');return false;}state[key]=state[key].filter(x=>x.id!==id);return;}
    for(const [k,,t] of schemas[key])if(t==='number'){v[k]=Number(v[k]);if(!Number.isFinite(v[k])||v[k]<0){alert('Indica valores positivos.');return false;}}
    if(key==='monthlyIRSRates'&&(!Number.isInteger(v.year)||v.year<1900||!Number.isInteger(v.month)||v.month<1||v.month>12)){alert('Indica um ano e mês válidos.');return false;}
    for(const prefix of ['start','end'])if(v[prefix]){const [h,m]=v[prefix].split(':').map(Number);v[prefix+'Hour']=h;v[prefix+'Minute']=m;}
    if('isEnabled'in v)v.isEnabled=v.isEnabled==='Sim';
    if(['workplaces','otherDeductions'].includes(key)&&!v.name?.trim()){alert('Indica um nome.');return false;}
    if(key==='rateRules'&&(!v.code?.trim()||!v.hourlyRate)){alert('Indica uma sigla e um valor/hora positivo.');return false;}
    if(!mainRule&&['rateRules','premiums','privateRules'].includes(key)&&!(state.workplaces||[]).some(w=>w.id===v.workplaceID)){alert('Seleciona um emprego.');return false;}
    if(key==='premiums'&&v.rateRuleID&&!(state.rateRules||[]).some(r=>r.id===v.rateRuleID&&r.workplaceID===v.workplaceID)){alert('O turno deve pertencer ao emprego selecionado.');return false;}
    if(key==='premiums'&&v.toHours>0&&v.toHours<v.fromHours){alert('O limite final deve ser maior que o inicial.');return false;}
    if(key==='workplaces'&&v.secondIrs>100){alert('O IRS deve estar entre 0 e 100%.');return false;}
    if(key==='rateRules')v.irsRatePercent=Number((state.workplaces||[]).find(w=>w.id===v.workplaceID)?.secondIrs??state.settings.secondIrs??0);
    if(key==='workplaces'&&id)state.rateRules=(state.rateRules||[]).map(rule=>rule.workplaceID===id?{...rule,irsRatePercent:Number(v.secondIrs||0)}:rule);
    delete v.action;state[key]=state[key].filter(x=>x.id!==id && !(key==='monthlyIRSRates'&&x.year===v.year&&x.month===v.month));state[key].push({...old,...v,id:id||uid()});
  });
}
