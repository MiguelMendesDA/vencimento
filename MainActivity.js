import {SecondJobPremiumRuleStore} from './SupportModels.js';
import {SupplementCalculator} from './SupplementCalculator.js';
export function privatePaymentFields(c={},esc){
  const select=(name,label,options,value)=>`<label>${label}<select name="activity_${name}">${options.map(([key,text])=>`<option value="${key}" ${String(value)===key?'selected':''}>${text}</option>`).join('')}</select></label>`;
  const number=(name,label)=>`<label>${label}<input type="number" min="0" ${name==='withholding'?'max="100"':''} step="any" name="activity_${name}" value="${esc(c[name]??0)}"></label>`;
  return select('enabled','Modelo de remuneração',[['false','Salário mensal (configuração habitual)'],['true','Atividade por horas, atos ou valor mensal']],String(c.enabled===true))+`<div data-activity-options>${select('relationship','Vínculo',[['employee','Conta de outrem'],['services','Prestação de serviços']],c.relationship||'services')}${select('mode','Forma de pagamento',[['hourly','À hora'],['unit','Por consulta / ato'],['mixed','Misto'],['monthly','Valor mensal']],c.mode||'hourly')}${number('fixed','Componente mensal (€)')}${number('rate','Preço habitual por hora ou ato (€)')}${number('withholding','Retenção configurada (%)')}${number('contribution','Contribuição mensal estimada (€)')}<p class="notice">Neste modelo os descontos são indicados separadamente. Subsídios e alimentação não são adicionados automaticamente.</p></div>`;
}
export function readPrivatePayment(data){return {enabled:data.activity_enabled==='true',relationship:data.activity_relationship,mode:data.activity_mode,fixed:Number(data.activity_fixed)||0,rate:Number(data.activity_rate)||0,withholding:Number(data.activity_withholding)||0,contribution:Number(data.activity_contribution)||0};}
export function syncPrivatePayment(root){
  const control=name=>root.querySelector(`[name="activity_${name}"]`),enabled=control('enabled')?.value==='true',mode=control('mode')?.value;
  const options=root.querySelector('[data-activity-options]');if(!options)return;
  options.hidden=!enabled;
  const rate=control('rate');
  rate.closest('label').firstChild.textContent=mode==='unit'?'Preço habitual por consulta / ato (€)':mode==='mixed'?'Preço habitual por hora (€) · atos definidos no registo':'Valor por hora (€)';
  if(root.classList.contains('remuneration-form')){
    const privateMode=root.elements.remunerationMode.value==='privateSector',activity=privateMode&&enabled;
    root.querySelector('[data-private-payment]').hidden=!privateMode;
    root.querySelector('[data-salary-heading]').hidden=activity;
    for(const name of ['base','weeklyHours','baseRValue']){
      const el=root.elements[name];el.disabled=activity;el.closest('label').hidden=activity||(name==='weeklyHours'&&!privateMode);
    }
    const hourlyRelevant=!activity||['hourly','mixed'].includes(mode);
    for(const name of ['dayStart','dayEnd']){const el=root.elements[name];el.disabled=!hourlyRelevant;el.closest('label').hidden=!hourlyRelevant;}
    const majors=root.parentElement.querySelector('[data-main-majorations]');if(majors)majors.hidden=!privateMode||!hourlyRelevant;
    const index=root.elements.remunerationIndex;if(index){index.disabled=privateMode;index.closest('label').hidden=privateMode;}
  }
  for(const name of ['fixed','rate']){const el=control(name);el.closest('label').hidden=name==='fixed'?!['monthly','mixed'].includes(mode):mode==='monthly';}
  const tiers=root.querySelector('[data-activity-tiers]');if(tiers)tiers.hidden=!enabled||!['hourly','mixed'].includes(mode);
}
export function activityEstimate(state,period){
  const config=state.settings.mainActivity||{},items=(state.mainActivityEntries||[]).filter(e=>e.date.startsWith(period)).sort((a,b)=>a.date.localeCompare(b.date));
  const hourly=items.filter(e=>e.kind==='hourly'&&['hourly','mixed'].includes(config.mode));
  let base=0,majoration=0;
  const hoursItems=hourly.map(e=>{
    const start=e.start.split(':').map(Number),end=e.end.split(':').map(Number);
    const hours=((end[0]*60+end[1]-start[0]*60-start[1]+1440)%1440)/60,rate=Number(e.rate)||0;
    base+=hours*rate;
    majoration+=SupplementCalculator.supplementPayBreakdown([{date:new Date(e.date+'T12:00:00'),shiftTypeCode:'ACT'}],[{code:'ACT',startHour:start[0],startMinute:start[1],endHour:end[0],endMinute:end[1],isPaid:true,isDayOff:false}],{remunerationMode:'privateSector',baseRValue:rate,privateSupplementRulesData:JSON.stringify((state.privateRules||[]).filter(r=>!r.workplaceID))},(state.holidays||[]).map(h=>({month:Number(h.date.slice(0,2)),day:Number(h.date.slice(3))}))).total||0;
    return {hours,baseHourlyRate:rate};
  });
  const premium=SecondJobPremiumRuleStore.premiumPay(hoursItems,state.mainActivityTiers||[]);
  const units=items.filter(e=>e.kind==='unit'&&['unit','mixed'].includes(config.mode)).reduce((sum,e)=>sum+Number(e.quantity)*Number(e.rate),0);
  const fixed=['monthly','mixed'].includes(config.mode)?Number(config.fixed)||0:0;
  return {base,majoration,premium,units,fixed,hours:hoursItems.reduce((sum,e)=>sum+e.hours,0),gross:base+majoration+premium+units+fixed,items};
}
export function activityUI(state,period,{esc,money,row,card,btn}){
  const c=state.settings.mainActivity;
  if(!c?.enabled)return '';
  const p=activityEstimate(state,period);
  return card('Atividade principal · '+esc(period),'<p class="notice">Valores brutos realizados neste mês. Escalões e majorações aplicam-se apenas às horas. As percentagens somam-se sobre o valor hora base.</p>'+btn('Registar trabalho','activity:entry')+row('Horas · '+p.hours.toFixed(2)+' h',money(p.base))+row('Majorações horárias',money(p.majoration))+row('Escalões de horas',money(p.premium))+row('Consultas / atos',money(p.units))+row('Componente mensal',money(p.fixed))+row('Total realizado',money(p.gross))+(p.items.map(e=>row(btn(esc(e.date+' · '+e.name),'activity:entry:'+e.id),esc(e.kind==='unit'?e.quantity+' × '+money(e.rate):e.start+'–'+e.end+' · '+money(e.rate)+'/h'))).join('')));
}
export function activitySettings(state,{card,btn,row,money,esc}){
  const c=state.settings.mainActivity||{};
  return card('Atividade principal', '<p class="notice">Configura pagamento mensal, à hora, por consulta/ato ou misto. As majorações são as regras do emprego principal em Remuneração.</p>'+btn('Configurar atividade','activity:config')+btn('Adicionar escalão de horas','activity:tier')+(state.mainActivityTiers||[]).map(t=>row(btn(esc(t.fromHours+'–'+(t.toHours||'∞')+' h'),'activity:tier:'+t.id),'+'+esc(t.premiumPercent)+'%')).join('')+(c.enabled?'<p class="notice">O recibo usa a atividade do mês anterior. Os descontos desta atividade são definidos separadamente.</p>':''));
}
export function editActivity(state,action,{edit,field,uid}){
  const [,kind,id]=action.split(':');
  if(kind==='config'){
    const c=state.settings.mainActivity||{};
    edit('Remuneração da atividade principal',[
      field('enabled','Usar atividade como rendimento principal','select',c.enabled?'Sim':'Não',['Não','Sim']),
      field('relationship','Vínculo','select',c.relationship||'services',[{value:'services',label:'Prestação de serviços'},{value:'employee',label:'Conta de outrem'}]),
      field('mode','Pagamento','select',c.mode||'hourly',[{value:'monthly',label:'Mensal'},{value:'hourly',label:'À hora'},{value:'unit',label:'Por consulta / ato'},{value:'mixed',label:'Misto'}]),
      field('fixed','Componente mensal (€) · mensal ou misto','number',c.fixed||0),field('rate','Valor hora habitual (€)','number',c.rate||0),
      field('withholding','Retenção configurada (%)','number',c.withholding||0),field('contribution','Contribuição mensal estimada (€)','number',c.contribution||0)
    ],v=>{if([v.fixed,v.rate,v.withholding,v.contribution].some(x=>!Number.isFinite(Number(x))||Number(x)<0)||Number(v.withholding)>100)return false;state.settings.mainActivity={...v,enabled:v.enabled==='Sim'};});return;
  }
  const key=kind==='tier'?'mainActivityTiers':'mainActivityEntries';
  const old=(state[key]||[]).find(e=>e.id===id)||{};
  const fields=kind==='tier'?[field('fromHours','A partir de horas mensais','number',old.fromHours||0),field('toHours','Até horas · 0 = sem limite','number',old.toHours||0),field('premiumPercent','Acréscimo sobre o valor hora (%)','number',old.premiumPercent||0)]:[
    field('date','Data de realização','date',old.date||new Date().toISOString().slice(0,10)),field('name','Descrição / serviço','text',old.name||''),
    field('kind','Tipo de registo','select',old.kind||'hourly',[{value:'hourly',label:'Horas'},{value:'unit',label:'Consultas / atos'}]),field('start','Início · horas','time',old.start||'08:00'),field('end','Fim · horas','time',old.end||'16:00'),field('quantity','Quantidade · consultas / atos','number',old.quantity||1),field('rate','Preço por hora ou unidade (€)','number',old.rate??state.settings.mainActivity?.rate??0),field('status','Estado','select',old.status||'Realizado',['Realizado','Faturado','Recebido'])];
  edit(kind==='tier'?'Escalão mensal de horas':'Registar atividade',[...fields,field('action','Ação','select','Guardar',['Guardar',...(id?['Apagar']:[])])],v=>{
    if(v.action==='Apagar'){state[key]=(state[key]||[]).filter(e=>e.id!==id);return;}
    if(fields.some(f=>f.type==='number'&&(!Number.isFinite(Number(v[f.name]))||Number(v[f.name])<0)))return false;
    if(kind==='tier'&&Number(v.toHours)>0&&Number(v.toHours)<=Number(v.fromHours))return false;
    if(kind!=='tier'&&(!v.date||!v.name.trim()||(v.kind==='hourly'&&v.start===v.end)))return false;
    state[key]=[...(state[key]||[]).filter(e=>e.id!==id),{...v,id:id||uid(),isEnabled:true}];
  });
}
