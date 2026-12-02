import { RemunerationTable, ProfessionCatalog, SalarySettings } from './VencimentoModels.js';

export function settingsView(state, {card,btn,esc,money}) {
  const s=state.settings;
  const groups={
    'Perfil':[['name','Nome'],['profession','Profissão',ProfessionCatalog.options.map(o=>o.title)],['mainHospitalName','Emprego principal']],
    'Remuneração':[['remunerationMode','Tipo',['publicSector','privateSector']],['remunerationIndex','Índice remuneratório',RemunerationTable.map(o=>String(o.index))],['base','Salário base mensal (€)','number'],['baseRValue','Valor base por hora (€)','number'],['irs','IRS (%)','number'],['extraIrs','IRS suplementar (%)','number'],['ss','Segurança Social (%)','number']],
    'Alimentação e subsídios':[['includeMealAllowance','Subsídio de alimentação','boolean'],['meal','Alimentação diária (€)','number'],['mealAllowancePaymentMode','Pagamento',['cash','card']],['vac','Subsídio de férias',['não','duodécimos','integral']],['christmas','Subsídio de Natal',['não','duodécimos','integral']],['vacMonth','Mês de férias','month'],['christmasMonth','Mês de Natal','month']],
    'Período de cálculo':[['dayStart','Início diurno / fim noturno','time'],['dayEnd','Fim diurno / início noturno','time']],
    'Acumulação':[['secondIrs','IRS acumulação (%)','number']]
  };
  const labels={publicSector:'Emprego público',privateSector:'Privado',cash:'Dinheiro',card:'Cartão'};
  const input=(key,label,type='text',value=s[key]??'')=>`<label>${esc(label)}${Array.isArray(type)?`<select name="${key}">${type.map(v=>`<option value="${esc(v)}" ${String(value)===v?'selected':''}>${esc(labels[v]||v)}</option>`).join('')}</select>`:type==='boolean'?`<select name="${key}"><option value="true" ${value!==false?'selected':''}>Sim</option><option value="false" ${value===false?'selected':''}>Não</option></select>`:`<input name="${key}" type="${type==='month'?'number':type}" value="${esc(value)}" ${type==='month'?'min="1" max="12" step="1"':type==='number'?'min="0" step="any"':''}>`}</label>`;
  const salary=new SalarySettings();
  const values={...salary,...s,dayStart:s.dayStart||'07:00',dayEnd:s.dayEnd||'20:00'};
  let html='<p class="notice">Configura o teu perfil e as regras usadas no recibo. Guarda cada secção após editar.</p>';
  for(const [title,fields] of Object.entries(groups)) html+=card(title,`<form data-settings-form><div class="settings-grid">${fields.map(([k,l,t])=>input(k,l,t,values[k])).join('')}</div><button class="primary">Guardar ${title.toLowerCase()}</button></form>`);
  const collections={workplaces:['Empregos adicionais','name'],rateRules:['Turnos de acumulação','code'],premiums:['Escalões de acumulação','title'],privateRules:['Regras de majoração do privado','title'],otherDeductions:['Outros descontos','name'],monthlyIRSRates:['IRS por mês','period']};
  for(const [key,[title,label]] of Object.entries(collections)) html+=card(title,btn('+ Adicionar','config:'+key)+ (state[key]||[]).map(x=>`<div class="row">${btn(esc(x[label]||`${x.year||''}-${x.month||''}`),'config:'+key+':'+x.id)}</div>`).join(''));
  html+=card('Foto de perfil',`${s.photo?`<img src="${esc(s.photo)}" width="72" height="72" style="border-radius:50%;object-fit:cover" alt="Foto de perfil">`:''}<label>Adicionar ou alterar foto<input type="file" accept="image/*" id="profile-photo"></label>${btn('Remover foto','config:photo')}`);
  html+=card('Horário',btn('Gerir turnos','shifts')+btn('Feriados municipais','holidays')+btn('Exportar calendário','ics'));
  html+=card('Notificações','<p class="notice">Os avisos agendados da app iOS ainda não estão disponíveis nesta PWA. Exporta o calendário para configurar lembretes na tua aplicação de calendário.</p>');
  return html;
}

export function saveSettings(state,form) {
  const data=Object.fromEntries(new FormData(form));
  for(const input of form.querySelectorAll('input[type=number]')) data[input.name]=Number(input.value);
  if('includeMealAllowance' in data)data.includeMealAllowance=data.includeMealAllowance==='true';
  if(data.remunerationMode==='publicSector' && ProfessionCatalog.option(state.settings.profession).id==='nursing' && Number(data.remunerationIndex)!==Number(state.settings.remunerationIndex)){
    const option=RemunerationTable.find(o=>o.index===Number(data.remunerationIndex));
    if(option)Object.assign(data,{base:option.baseMonthlySalary,baseRValue:option.rValue});
  }
  Object.assign(state.settings,data);
}

export function editConfiguration(state,action,{edit,field,uid}) {
  const [,key,id]=action.split(':');
  if(key==='photo'){delete state.settings.photo;return;}
  const schemas={
    workplaces:[['name','Nome']],
    rateRules:[['workplaceID','Emprego', (state.workplaces||[]).map(w=>w.id)],['code','Sigla'],['dayCategory','Tipo',['weekday','weekend']],['start','Início','time'],['end','Fim','time'],['hourlyRate','Valor/hora (€)','number']],
    premiums:[['workplaceID','Emprego',(state.workplaces||[]).map(w=>w.id)],['title','Nome'],['fromHours','A partir de horas','number'],['toHours','Até horas (0 = sem limite)','number'],['premiumPercent','Majoração (%)','number'],['isEnabled','Ativo',['Sim','Não']]],
    privateRules:[['title','Nome'],['dayKind','Tipo de dia',['weekday','weekend','saturday','sunday','holiday','any']],['start','Início','time'],['end','Fim','time'],['majorationPercent','Majoração (%)','number'],['isEnabled','Ativo',['Sim','Não']]],
    otherDeductions:[['name','Nome'],['mode','Tipo',['fixed','rate']],['fixedAmount','Valor fixo (€)','number'],['ratePercent','Percentagem (%)','number']],
    monthlyIRSRates:[['year','Ano','number'],['month','Mês (1–12)','number'],['irsRatePercent','IRS (%)','number'],['overtimeIrsRatePercent','IRS suplementar (%)','number'],['secondJobIrsRatePercent','IRS acumulação (%)','number']]
  };
  if(!schemas[key])return;
  state[key]??=[]; const old=state[key].find(x=>x.id===id)||{};
  edit('Editar configuração',schemas[key].map(([k,l,t])=>field(k,l,Array.isArray(t)?'select':t||'text',k==='isEnabled'?(old[k]===false?'Não':'Sim'):old[k]??(t==='number'?0:t==='time'?'00:00':Array.isArray(t)?t[0]:''),Array.isArray(t)?t:[])).concat(field('action','Ação','select','Guardar',['Guardar',...(id?['Apagar']:[])])),v=>{
    if(v.action==='Apagar'){state[key]=state[key].filter(x=>x.id!==id);return;}
    for(const [k,,t] of schemas[key])if(t==='number'){v[k]=Number(v[k]);if(!Number.isFinite(v[k])||v[k]<0){alert('Indica valores positivos.');return false;}}
    if(key==='monthlyIRSRates'&&(!Number.isInteger(v.year)||v.year<1900||!Number.isInteger(v.month)||v.month<1||v.month>12)){alert('Indica um ano e mês válidos.');return false;}
    for(const prefix of ['start','end'])if(v[prefix]){const [h,m]=v[prefix].split(':').map(Number);v[prefix+'Hour']=h;v[prefix+'Minute']=m;}
    if('isEnabled'in v)v.isEnabled=v.isEnabled==='Sim';
    delete v.action;state[key]=state[key].filter(x=>x.id!==id && !(key==='monthlyIRSRates'&&x.year===v.year&&x.month===v.month));state[key].push({...old,...v,id:id||uid()});
  });
}
