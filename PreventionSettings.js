export function preventionSection(config={},scope='',esc){
  const modes={hourly:'Valor por hora',period:'Valor por período',percentage:'Percentagem do valor hora'};
  const summary=config.enabled?`${modes[config.mode]||modes.hourly} · ${Number(config.value)||0}${config.mode==='percentage'?'%':' €'}`:'Não configurada';
  return `<div class="settings-subsection"><h3>☎️ Prevenção</h3><p class="muted">${esc(summary)}</p><button type="button" data-prevention="${esc(scope)}">⚙️ Configurar prevenção</button></div>`;
}
export function editPrevention(state,scope,{edit,field}){
  const owner=scope?(state.workplaces||[]).find(w=>w.id===scope):state.settings;
  if(!owner)return;
  const config=owner.prevention||{};
  const modes=[{value:'hourly',label:'Valor por hora (€)'},{value:'period',label:'Valor por período (€)'},{value:'percentage',label:'Percentagem do valor hora (%)'}];
  edit('Prevenção · '+(scope?owner.name:'Emprego principal'),[
    field('enabled','Prevenção ativa','checkbox',config.enabled?'true':''),
    field('mode','Pagamento da prevenção','select',config.mode||'hourly',modes),
    field('value','Valor (€) ou percentagem (%)','number',config.value??0),
    field('referenceHourlyRate','Valor hora de referência (€) · para percentagem','number',config.referenceHourlyRate??owner.baseRValue??0),
    field('periodHours','Duração de um período (horas)','number',config.periodHours??12),
    field('callMode','Pagamento das chamadas','select',config.callMode||'included',[{value:'included',label:'Incluído na prevenção'},...modes]),
    field('callValue','Chamadas: valor (€) ou percentagem (%)','number',config.callValue??0),
    field('overlap','Durante uma chamada','select',config.overlap||'add',[{value:'add',label:'Manter prevenção e somar chamada'},{value:'replace',label:'Descontar as horas da chamada da prevenção'}]),
    field('notes','Notas / condições acordadas','text',config.notes||'')
  ],v=>{
    for(const key of ['value','referenceHourlyRate','periodHours','callValue']){
      v[key]=Number(v[key]);if(!Number.isFinite(v[key])||v[key]<0){alert('Indica valores válidos, iguais ou superiores a zero.');return false;}
    }
    if(v.mode==='period'&&v.periodHours<=0){alert('Indica a duração do período.');return false;}
    if((v.mode==='percentage'||v.callMode==='percentage')&&v.referenceHourlyRate<=0){alert('Indica o valor hora de referência.');return false;}
    if(v.mode==='period'&&v.overlap==='replace'){alert('Para descontar horas de chamada, escolhe prevenção por hora ou percentagem.');return false;}
    owner.prevention={...v,enabled:v.enabled==='true'};
    return 'Configuração de prevenção guardada';
  });
  const checkbox=document.querySelector('#form [name="enabled"]');checkbox.checked=!!config.enabled;checkbox.value='true';
}
