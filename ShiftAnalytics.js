export function analyseShifts(entries, shifts, period, throughDay=31) {
  const result={hours:0,count:0,days:0,nights:0,weekends:0,doubleDays:0,longestRun:0,distribution:[],daily:{},weeks:[0,0,0,0,0],registered:0};
  result.weekdays=Array(7).fill(0);result.durations=[0,0,0];
  const counts=new Map();let run=0,lastDay=0;
  for(const [date,entry] of Object.entries(entries).filter(([date])=>date.startsWith(period+'-') && Number(date.slice(8))<=throughDay).sort(([a],[b])=>a.localeCompare(b))){
    result.registered++;
    const day=Number(date.slice(8)), weekday=new Date(date+'T12:00:00').getDay();
    let dailyCount=0;
    for(const code of [entry.code,entry.second]){
      const shift=shifts.find(s=>s.code===code);
      if(!shift||['F','FER','FAL'].includes(code))continue;
      const minutes=t=>{const [h,m]=String(t||'').split(':').map(Number);return h*60+m;};
      const start=minutes(shift.start),end=minutes(shift.end);
      if(!Number.isFinite(start)||!Number.isFinite(end))continue;
      const duration=(end-start+1440)%1440;
      if(!duration)continue;
      dailyCount++;result.count++;result.hours+=duration/60;
      result.daily[day]=(result.daily[day]||0)+duration/60;
      result.weekdays[(weekday+6)%7]+=duration/60;
      result.durations[duration<=480?0:duration<=720?1:2]++;
      result.weeks[Math.floor((day-1)/7)]+=duration/60;
      // Indicador noturno: sobreposição com 22h–07h, sem efeito remuneratório.
      if(Array.from({length:duration},(_,i)=>(start+i)%1440).some(m=>m>=1320||m<420))result.nights++;
      if(weekday===0||weekday===6)result.weekends++;
      counts.set(code,(counts.get(code)||0)+1);
    }
    if(dailyCount){result.days++;if(dailyCount>1)result.doubleDays++;run=day===lastDay+1?run+1:1;lastDay=day;result.longestRun=Math.max(result.longestRun,run);}
  }
  result.distribution=[...counts].map(([code,count])=>({name:shifts.find(s=>s.code===code).name,count})).sort((a,b)=>b.count-a.count);
  return result;
}
const monthKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
export function historicalAnalysis(state,month,now=new Date()){
  const windowSize=[3,6,12].includes(Number(state.analyticsWindow))?Number(state.analyticsWindow):6;
  const selected=monthKey(month),complete=state.analyticsComplete?.[selected]===true;
  const lastDay=Math.max(0,...Object.keys(state.entries).filter(d=>d.startsWith(selected+'-')).map(d=>Number(d.slice(8))));
  const cutoff=complete?31:selected===monthKey(now)?now.getDate():lastDay;
  const sample=analyseShifts(state.entries,state.shifts,selected,cutoff);
  const history=Array.from({length:windowSize},(_,i)=>{
    const date=new Date(month.getFullYear(),month.getMonth()-windowSize+i,1),key=monthKey(date);
    return {key,label:date.toLocaleDateString('pt-PT',{month:'short',year:'2-digit'}),complete:state.analyticsComplete?.[key]===true,...analyseShifts(state.entries,state.shifts,key),sample:analyseShifts(state.entries,state.shifts,key,cutoff)};
  });
  // Only explicitly completed months are reference data. A confirmed empty month is a real zero.
  const reference=history.filter(h=>h.complete);
  const average=field=>reference.length?reference.reduce((sum,h)=>sum+h.sample[field],0)/reference.length:null;
  const averageHours=average('hours'),delta=averageHours===null?null:sample.hours-averageHours;
  const totalTurns=reference.reduce((sum,h)=>sum+h.sample.count,0);
  const proportion=field=>totalTurns?reference.reduce((sum,h)=>sum+h.sample[field],0)/totalTurns*100:null;
  return {windowSize,selected,complete,cutoff,sample,history,reference,averageHours,delta,percent:averageHours>0?delta/averageHours*100:null,averageDoubles:average('doubleDays'),averageRun:average('longestRun'),nightShare:proportion('nights'),weekendShare:proportion('weekends')};
}
export function analyticsView(state,month,{esc}){
  const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  const monthLabel=d=>{const value=d.toLocaleDateString('pt-PT',{month:'long',year:'numeric'});return value.charAt(0).toUpperCase()+value.slice(1).replace(/\bde\b/gi,'de');};
  const current=analyseShifts(state.entries,state.shifts,key(month));
  const longitudinal=historicalAnalysis(state,month);
  const fmt=n=>n.toLocaleString('pt-PT',{maximumFractionDigits:1});
  const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(),offset=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
  const history=longitudinal.history;
  const max=Math.max(1,...history.map(x=>x.hours));
  const palette=['#65e4d1','#b5a2ff','#ffbf86','#8abaff','#f39ac5'];
  let stop=0;const segments=current.distribution.map((s,i)=>{const from=stop;stop+=s.count/Math.max(1,current.count)*100;return `${palette[i%palette.length]} ${from}% ${stop}%`;});
  const peak=Math.max(0,...Object.values(current.daily));
  const weekdayNames=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
  const weekdayPeak=Math.max(1,...current.weekdays);
  const busiest=current.weekdays.indexOf(Math.max(...current.weekdays));
  const topDays=Object.entries(current.daily).sort((a,b)=>b[1]-a[1]||Number(a[0])-Number(b[0])).slice(0,3);
  const comments=current.count?[
    ['O padrão do mês',`${current.distribution[0].name} é o turno mais frequente: ${current.distribution[0].count} de ${current.count} turnos. Nos dias com trabalho, a média é de ${fmt(current.hours/current.days)} horas.`, 'Distribuição'],
    ['Dias a rever',current.doubleDays?`Há ${current.doubleDays} dias com dois turnos. O dia mais preenchido soma ${fmt(peak)} horas. Abre os dias no mapa para confirmares os registos.`:`A maior sequência registada é de ${current.longestRun} dias seguidos. Os dias sem registos interrompem a contagem e não significam necessariamente folga.`, 'Organização']
  ]:[];
  if(current.count){
    comments.push(['Onde se concentram as horas',`${weekdayNames[busiest]} acumula ${fmt(current.weekdays[busiest])} horas, a maior soma por dia da semana neste mês. O número de ocorrências de cada dia varia conforme o calendário.`, 'Ritmo semanal']);
    comments.push(['A presença das noites',`${current.nights} de ${current.count} turnos (${fmt(current.nights/current.count*100)}%) atravessam o período 22h–07h.`, 'Perfil noturno']);
    comments.push(['Turnos mais longos',`${current.durations[2]} turnos duram mais de 12 horas; ${current.durations[1]} duram mais de 8 e até 12 horas. A duração média por turno é de ${fmt(current.hours/current.count)} horas, sem deduzir pausas.`, 'Duração']);
  }
  const scope=longitudinal.complete?'meses completos':`dias 1–${longitudinal.cutoff} (até ao fim nos meses mais curtos)`;
  const historicalComments=[];
  if(longitudinal.reference.length && longitudinal.cutoff){
    const h=longitudinal,s=h.sample;
    historicalComments.push(['Face ao teu habitual',`${fmt(s.hours)} h no período comparado, face a uma média de ${fmt(h.averageHours)} h em ${h.reference.length} meses completos de referência. ${h.percent===null?'A média é zero; não calculamos uma variação percentual.':`Variação: ${h.percent>0?'+':''}${fmt(h.percent)}%.`} Comparação de ${scope}.`,'Horas']);
    if(s.count && h.nightShare!==null)historicalComments.push(['Noites em perspetiva',`${fmt(s.nights/s.count*100)}% dos turnos do período incluem noite, contra ${fmt(h.nightShare)}% no histórico comparável. A diferença é de ${fmt(s.nights/s.count*100-h.nightShare)} pontos percentuais.`,'Noites']);
    if(s.count && h.weekendShare!==null)historicalComments.push(['O peso dos fins de semana',`${fmt(s.weekends/s.count*100)}% dos turnos começam ao sábado ou domingo. No histórico comparável, representam ${fmt(h.weekendShare)}%.`,'Fim de semana']);
    historicalComments.push(['Sequências e turnos duplos',`Neste período: ${s.doubleDays} dias com dois turnos e uma sequência máxima de ${s.longestRun} dias. As médias históricas são ${fmt(h.averageDoubles)} dias com dois turnos e ${fmt(h.averageRun)} dias de sequência máxima por mês comparado.`,'Organização']);
    const recurring=Array.from({length:7},(_,i)=>h.reference.reduce((sum,m)=>sum+m.sample.weekdays[i],0));
    const largest=Math.max(...recurring);
    if(largest>0)historicalComments.push(['Um padrão que se repete',`${weekdayNames[recurring.indexOf(largest)]} reúne a maior soma histórica: ${fmt(largest)} horas no conjunto dos períodos comparados. O calendário pode ter números diferentes de cada dia da semana.`,'Padrão semanal']);
  }
  return `<div class="analytics-dashboard">
    <section class="an-hero"><div class="an-eyebrow">📊 O TEU HORÁRIO EM PERSPETIVA</div><h2>O teu mês,<br>visto de outra forma.</h2><p>Emprego principal · ${esc(monthLabel(month))}</p><div class="an-total">${fmt(current.hours)}<span>horas registadas no mês inteiro</span></div><div class="an-pill">${longitudinal.complete?'Horário marcado como completo':'Horário parcial · pode incluir turnos planeados'}</div><div class="an-orbit" aria-hidden="true"></div></section>
    <section class="an-panel"><span class="an-eyebrow">MEMÓRIA DO TEU HORÁRIO</span><h2>O teu histórico, com contexto</h2><label>Janela de comparação<select data-analytics-window>${[3,6,12].map(n=>`<option value="${n}" ${n===longitudinal.windowSize?'selected':''}>${n} meses anteriores</option>`).join('')}</select></label><p class="an-caption">${longitudinal.reference.length} de ${longitudinal.windowSize} meses confirmados como completos. Só estes entram nas médias. As alterações ficam guardadas neste navegador e nas cópias JSON.</p><label class="an-complete"><input type="checkbox" data-analytics-complete="${key(month)}" ${longitudinal.complete?'checked':''}>Horário de ${esc(monthLabel(month))} completo</label><p class="an-caption">Marca quando tiveres conferido todos os dias. Um mês vazio só conta como zero se o confirmares como completo. Desmarca se faltarem registos.</p><details class="an-history-review"><summary>Confirmar os meses anteriores</summary>${history.map(h=>`<label class="an-complete"><input type="checkbox" data-analytics-complete="${h.key}" ${h.complete?'checked':''}>${h.label} · ${h.registered?fmt(h.hours)+' h registadas':'sem registos'}</label>`).join('')}</details></section>
    <section class="an-intelligence"><span class="an-eyebrow">✦ INSIGHTS COM MEMÓRIA</span><h2>Como estás a evoluir?</h2><p class="an-caption">${longitudinal.complete?'Comparação de meses completos.':`Comparação parcial até ao dia ${longitudinal.cutoff||'—'}. ${key(month)===key(new Date())?'No mês atual usamos o dia de hoje.':'Neste mês usamos o último dia registado.'} Confirma que não faltam registos nesse intervalo.`} ${longitudinal.reference.length===1?'Existe apenas um mês de referência; ainda não permite estabelecer uma tendência.':''} Comentários locais, sem IA generativa.</p><div class="an-insights">${historicalComments.map(([title,text,tag])=>`<article><span class="an-tag">${tag}</span><h3>${title}</h3><p>${esc(text)}</p></article>`).join('')||'<p>Confirma pelo menos um mês anterior completo e regista o período selecionado para desbloquear as comparações.</p>'}</div></section>
    <div class="an-kpis">${[['Turnos',current.count,'◈'],['Dias de trabalho',current.days,'▦'],['Com noite',current.nights,'☾'],['Fim de semana',current.weekends,'◷']].map(([label,value,icon])=>`<article><span class="an-icon" aria-hidden="true">${icon}</span><strong>${value}</strong><span>${label}</span></article>`).join('')}</div>
    ${!current.count?'<section class="an-panel"><h2>Um espaço para descobrir o teu ritmo.</h2><p>Adiciona turnos ao Horário para desbloquear a distribuição e os comentários personalizados.</p><button data-act="tab:0">Registar turnos</button></section>':''}
    <section class="an-panel"><div class="an-heading"><div><span class="an-eyebrow">A VISÃO MAIS AMPLA</span><h2>${longitudinal.windowSize} meses anteriores</h2></div><span>Horas</span></div><div class="an-chart an-history-chart">${history.map(h=>`<div class="an-column ${h.complete?'is-current':''}"><strong>${h.registered||h.complete?fmt(h.hours):'—'}</strong><div class="an-track"><i style="height:${h.hours/max*100}%"></i></div><span>${esc(h.label)}</span><small>${h.complete?'Completo':h.registered?'Parcial':'Sem dados'}</small></div>`).join('')}</div><p class="an-caption">Totais dos meses inteiros. Barras verdes: meses confirmados. Os meses parciais e sem dados não entram nas médias.</p></section>
    <div class="an-grid"><section class="an-panel"><span class="an-eyebrow">DIA A DIA</span><h2>Mapa de intensidade</h2><p class="an-caption">Toca num dia para consultar o horário.</p><div class="an-calendar">${['S','T','Q','Q','S','S','D'].map(d=>`<span class="an-weekday">${d}</span>`).join('')}${'<span></span>'.repeat(offset)}${Array.from({length:days},(_,i)=>{const day=i+1,h=current.daily[day]||0,date=key(month)+'-'+String(day).padStart(2,'0'),entry=state.entries[date],label=h?fmt(h)+' h':entry?.code?state.shifts.find(s=>s.code===entry.code)?.name||entry.code:'Sem turno registado';return `<button class="an-day level-${h===0?0:h<=8?1:h<=12?2:3}" data-act="day:${date}" aria-label="${day}: ${esc(label)}"><span>${day}</span><small>${h?fmt(h)+'h':entry?.code?esc(entry.code):'·'}</small></button>`;}).join('')}</div><div class="an-legend"><span>Horas por data de início</span><span>≤8 · ≤12 · &gt;12</span></div></section>
    <section class="an-panel"><span class="an-eyebrow">O TEU PERFIL</span><h2>Mistura de turnos</h2><div class="an-donut" style="background:conic-gradient(${segments.join(',')||'#39415c 0% 100%'})"><div><strong>${current.count}</strong><span>turnos</span></div></div><div class="an-distribution">${current.distribution.map((s,i)=>`<div><i style="background:${palette[i%palette.length]}"></i><span>${esc(s.name)}</span><strong>${s.count} <small>(${fmt(s.count/current.count*100)}%)</small></strong></div>`).join('')||'<p>À espera dos teus turnos.</p>'}</div></section></div>
    <section class="an-panel"><span class="an-eyebrow">RITMO SEMANAL</span><h2>Em que dias trabalhas mais?</h2><div class="an-week-bars">${current.weekdays.map((h,i)=>`<div><span>${weekdayNames[i]}</span><div><i style="width:${h/weekdayPeak*100}%"></i></div><strong>${fmt(h)} h</strong></div>`).join('')}</div><p class="an-caption">Soma das horas pela data de início. Não é uma média por ocorrência do dia.</p></section>
    <div class="an-grid"><section class="an-panel"><span class="an-eyebrow">DURAÇÃO</span><h2>O tamanho dos teus turnos</h2>${['Até 8 horas','Mais de 8 até 12 horas','Mais de 12 horas'].map((label,i)=>`<div class="an-stat-row"><span>${label}</span><strong>${current.durations[i]}</strong></div>`).join('')}<p class="an-caption">Média por turno: ${current.count?fmt(current.hours/current.count)+' h':'—'}</p></section><section class="an-panel"><span class="an-eyebrow">CONCENTRAÇÃO</span><h2>Os dias mais preenchidos</h2>${topDays.map(([day,h])=>`<div class="an-stat-row"><span>Dia ${day}</span><strong>${fmt(h)} h</strong></div>`).join('')||'<p>Ainda sem turnos.</p>'}<p class="an-caption">${current.doubleDays} dias com dois turnos · maior sequência: ${current.longestRun} dias de trabalho registados.</p></section></div>
    <section class="an-intelligence"><span class="an-eyebrow">✦ LEITURA INTELIGENTE</span><h2>O que os teus turnos contam.</h2><p class="an-caption">Comentários personalizados por regras locais. Sem IA generativa e sem envio de dados.</p><div class="an-insights">${comments.map(([title,text,tag])=>`<article><span class="an-tag">${tag}</span><h3>${title}</h3><p>${esc(text)}</p></article>`).join('')||'<p>Os comentários aparecem quando houver turnos neste mês.</p>'}</div></section>
    <details class="an-panel an-method"><summary>Como interpretamos os teus dados</summary><p>Noite: qualquer sobreposição com 22h–07h. Fim de semana: data de início. Horas somadas por turno, sem deduzir pausas ou sobreposições. Folgas, férias e faltas não contam. A acumulação não está incluída. Estes indicadores não avaliam saúde, fadiga ou cumprimento legal e não alteram o recibo.</p></details></div>`;
}
