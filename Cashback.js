export function monthlyCashback(entries, month) {
  return entries.reduce((cents, entry) => {
    const amount=Number(entry.amount), rate=Number(entry.cashbackPercent);
    if(entry.type!=='Despesa'||entry.cashback!==true||!String(entry.date).startsWith(month+'-')||!Number.isFinite(amount)||amount<0||!Number.isFinite(rate)||rate<=0||rate>100)return cents;
    return cents+Math.round((amount*rate/100+Number.EPSILON)*100);
  },0)/100;
}
