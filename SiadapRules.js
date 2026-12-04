export function cycle(year) {
  year=Number(year);
  const start=year===2024?2023:year<=2022&&year%2===0?year-1:year;
  const biennial=start<=2023;
  const mentions=start<=2021?{Excelente:6,Relevante:4,Adequado:2,Inadequado:-2}:start===2023?{Excelente:6,'Muito Bom':4,Bom:3,Regular:2,Inadequado:0}:{Excelente:3,'Muito Bom':2,Bom:1.5,Regular:1,Inadequado:0};
  return {start,biennial,mentions,label:biennial?`${start}/${start+1}`:String(start)};
}
export function reviewPoints(review) {
  const rule=cycle(review.year);
  const years=Array.isArray(review.countedYears)?review.countedYears.filter((y,i,a)=>[rule.start,rule.start+1].includes(Number(y))&&a.indexOf(y)===i).length:Math.max(0,Math.min(2,Number(review.years??2)));
  return (rule.mentions[review.classification]??0)*(rule.biennial?years/2:1);
}
