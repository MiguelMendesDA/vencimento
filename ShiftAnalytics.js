export function analyseShifts(entries, shifts, period) {
  const result={hours:0,count:0,days:0,nights:0,weekends:0,doubleDays:0,longestRun:0,distribution:[],daily:{},weeks:[0,0,0,0,0],registered:0};
  result.weekdays=Array(7).fill(0);result.durations=[0,0,0];
  const counts=new Map();let run=0,lastDay=0;
  for(const [date,entry] of Object.entries(entries).filter(([date])=>date.startsWith(period+'-')).sort(([a],[b])=>a.localeCompare(b))){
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
export function analyticsView(state,month,{esc}){
  const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  const current=analyseShifts(state.entries,state.shifts,key(month));
  const previous=analyseShifts(state.entries,state.shifts,key(new Date(month.getFullYear(),month.getMonth()-1,1)));
  const fmt=n=>n.toLocaleString('pt-PT',{maximumFractionDigits:1});
  const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(),offset=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
  const delta=current.hours-previous.hours;
  const history=Array.from({length:6},(_,i)=>{const d=new Date(month.getFullYear(),month.getMonth()-5+i,1);return {label:d.toLocaleDateString('pt-PT',{month:'short'}),...analyseShifts(state.entries,state.shifts,key(d))};});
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
    ['O teu ritmo está a mudar?',previous.count?`O mês tem ${fmt(Math.abs(delta))} horas ${delta>=0?'a mais':'a menos'} do que o anterior. Compara depois de completares os dois horários para perceberes a evolução.`:'Regista o mês anterior para comparares a evolução das horas. Ainda não há dados suficientes para uma tendência.', 'Comparação'],
    ['Dias a rever',current.doubleDays?`Há ${current.doubleDays} dias com dois turnos. O dia mais preenchido soma ${fmt(peak)} horas. Abre os dias no mapa para confirmares os registos.`:`A maior sequência registada é de ${current.longestRun} dias seguidos. Os dias sem registos interrompem a contagem e não significam necessariamente folga.`, 'Organização']
  ]:[];
  if(current.count){
    comments.push(['Onde se concentram as horas',`${weekdayNames[busiest]} acumula ${fmt(current.weekdays[busiest])} horas, a maior soma por dia da semana neste mês. O número de ocorrências de cada dia varia conforme o calendário.`, 'Ritmo semanal']);
    comments.push(['A presença das noites',`${current.nights} de ${current.count} turnos (${fmt(current.nights/current.count*100)}%) atravessam o período 22h–07h. ${previous.count?`No mês anterior eram ${fmt(previous.nights/previous.count*100)}%.`:'Quando registares o mês anterior, poderás comparar esta proporção.'}`, 'Perfil noturno']);
    comments.push(['Turnos mais longos',`${current.durations[2]} turnos duram mais de 12 horas; ${current.durations[1]} duram mais de 8 e até 12 horas. A duração média por turno é de ${fmt(current.hours/current.count)} horas, sem deduzir pausas.`, 'Duração']);
  }
  return `<div class="analytics-dashboard">
    <section class="an-hero"><div class="an-eyebrow">📊 O TEU HORÁRIO EM PERSPETIVA</div><h2>O teu mês,<br>visto de outra forma.</h2><p>Emprego principal · ${esc(month.toLocaleDateString('pt-PT',{month:'long',year:'numeric'}))}</p><div class="an-total">${fmt(current.hours)}<span>horas registadas</span></div><div class="an-pill">${previous.count?`${delta>0?'+':''}${fmt(delta)} h face ao mês anterior`:'A tua história começa nos turnos que registas'}</div><div class="an-orbit" aria-hidden="true"></div></section>
    <div class="an-kpis">${[['Turnos',current.count,'◈'],['Dias de trabalho',current.days,'▦'],['Com noite',current.nights,'☾'],['Fim de semana',current.weekends,'◷']].map(([label,value,icon])=>`<article><span class="an-icon" aria-hidden="true">${icon}</span><strong>${value}</strong><span>${label}</span></article>`).join('')}</div>
    ${!current.count?'<section class="an-panel"><h2>Um espaço para descobrir o teu ritmo.</h2><p>Adiciona turnos ao Horário para desbloquear a distribuição e os comentários personalizados.</p><button data-act="tab:0">Registar turnos</button></section>':''}
    <section class="an-panel"><div class="an-heading"><div><span class="an-eyebrow">A VISÃO MAIS AMPLA</span><h2>Seis meses de ritmo</h2></div><span>Horas</span></div><div class="an-chart">${history.map((h,i)=>`<div class="an-column ${i===5?'is-current':''}"><strong>${fmt(h.hours)}</strong><div class="an-track"><i style="height:${h.hours/max*100}%"></i></div><span>${esc(h.label)}</span></div>`).join('')}</div><p class="an-caption">Totais registados, incluindo turnos planeados. Um mês vazio não equivale a zero horas trabalhadas.</p></section>
    <div class="an-grid"><section class="an-panel"><span class="an-eyebrow">DIA A DIA</span><h2>Mapa de intensidade</h2><p class="an-caption">Toca num dia para consultar o horário.</p><div class="an-calendar">${['S','T','Q','Q','S','S','D'].map(d=>`<span class="an-weekday">${d}</span>`).join('')}${'<span></span>'.repeat(offset)}${Array.from({length:days},(_,i)=>{const day=i+1,h=current.daily[day]||0,date=key(month)+'-'+String(day).padStart(2,'0'),entry=state.entries[date],label=h?fmt(h)+' h':entry?.code?state.shifts.find(s=>s.code===entry.code)?.name||entry.code:'Sem turno registado';return `<button class="an-day level-${h===0?0:h<=8?1:h<=12?2:3}" data-act="day:${date}" aria-label="${day}: ${esc(label)}"><span>${day}</span><small>${h?fmt(h)+'h':entry?.code?esc(entry.code):'·'}</small></button>`;}).join('')}</div><div class="an-legend"><span>Horas por data de início</span><span>≤8 · ≤12 · &gt;12</span></div></section>
    <section class="an-panel"><span class="an-eyebrow">O TEU PERFIL</span><h2>Mistura de turnos</h2><div class="an-donut" style="background:conic-gradient(${segments.join(',')||'#39415c 0% 100%'})"><div><strong>${current.count}</strong><span>turnos</span></div></div><div class="an-distribution">${current.distribution.map((s,i)=>`<div><i style="background:${palette[i%palette.length]}"></i><span>${esc(s.name)}</span><strong>${s.count} <small>(${fmt(s.count/current.count*100)}%)</small></strong></div>`).join('')||'<p>À espera dos teus turnos.</p>'}</div></section></div>
    <section class="an-panel"><span class="an-eyebrow">RITMO SEMANAL</span><h2>Em que dias trabalhas mais?</h2><div class="an-week-bars">${current.weekdays.map((h,i)=>`<div><span>${weekdayNames[i]}</span><div><i style="width:${h/weekdayPeak*100}%"></i></div><strong>${fmt(h)} h</strong></div>`).join('')}</div><p class="an-caption">Soma das horas pela data de início. Não é uma média por ocorrência do dia.</p></section>
    <div class="an-grid"><section class="an-panel"><span class="an-eyebrow">DURAÇÃO</span><h2>O tamanho dos teus turnos</h2>${['Até 8 horas','Mais de 8 até 12 horas','Mais de 12 horas'].map((label,i)=>`<div class="an-stat-row"><span>${label}</span><strong>${current.durations[i]}</strong></div>`).join('')}<p class="an-caption">Média por turno: ${current.count?fmt(current.hours/current.count)+' h':'—'}</p></section><section class="an-panel"><span class="an-eyebrow">CONCENTRAÇÃO</span><h2>Os dias mais preenchidos</h2>${topDays.map(([day,h])=>`<div class="an-stat-row"><span>Dia ${day}</span><strong>${fmt(h)} h</strong></div>`).join('')||'<p>Ainda sem turnos.</p>'}<p class="an-caption">${current.doubleDays} dias com dois turnos · maior sequência: ${current.longestRun} dias de trabalho registados.</p></section></div>
    <section class="an-intelligence"><span class="an-eyebrow">✦ LEITURA INTELIGENTE</span><h2>O que os teus turnos contam.</h2><p class="an-caption">Comentários personalizados por regras locais. Sem IA generativa e sem envio de dados.</p><div class="an-insights">${comments.map(([title,text,tag])=>`<article><span class="an-tag">${tag}</span><h3>${title}</h3><p>${esc(text)}</p></article>`).join('')||'<p>Os comentários aparecem quando houver turnos neste mês.</p>'}</div></section>
    <details class="an-panel an-method"><summary>Como interpretamos os teus dados</summary><p>Noite: qualquer sobreposição com 22h–07h. Fim de semana: data de início. Horas somadas por turno, sem deduzir pausas ou sobreposições. Folgas, férias e faltas não contam. A acumulação não está incluída. Estes indicadores não avaliam saúde, fadiga ou cumprimento legal e não alteram o recibo.</p></details></div>`;
}
