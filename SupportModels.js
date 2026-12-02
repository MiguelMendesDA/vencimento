'use strict';

export class MonthlyIRSRate { constructor({ year, month, irsRatePercent = 0, overtimeIrsRatePercent = 0, secondJobIrsRatePercent = 0 } = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), year, month, irsRatePercent, overtimeIrsRatePercent, secondJobIrsRatePercent }); } }
export class MunicipalHoliday { constructor({ day, month, title = '' } = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), day: +day, month: +month, title }); } }
export class CalendarMapping { constructor({ keyword = '', shiftTypeCode = '' } = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), keyword, shiftTypeCode }); } }
export class OtherDeduction { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), name: '', mode: 'fixed', ratePercent: 0, fixedAmount: 0 }, values); } }
export class SecondJobShiftEntry { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), date: new Date(), shiftTypeCode: '', workplaceID: '', rateRuleID: '', notes: '' }, values); } }
export class SecondJobWorkplace { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), name: '', hourPremiumRulesData: '' }, values); } }
export class SecondJobRateRule { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), workplaceID: '', code: '', dayCategory: 'weekday', startHour: 8, startMinute: 0, endHour: 16, endMinute: 0, hourlyRate: 0, hourPremiumRulesData: '' }, values); } }
export class SiadapReview { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), year: new Date().getFullYear(), classification: '', quantitativeScore: 0, objectivesText: '', updatedAt: new Date().toISOString() }, values); } }
export class SiadapPointUsage { constructor(values = {}) { Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), year: new Date().getFullYear(), pointsUsed: 0, notes: '', updatedAt: new Date().toISOString() }, values); } }

export const SecondJobPremiumRuleStore = {
  rules(owner) { try { const r = JSON.parse(owner?.hourPremiumRulesData || ''); return Array.isArray(r) ? r : []; } catch { return []; } },
  encode(rules) { return JSON.stringify(rules); },
  activeRules(rules) { return rules.filter(r => r.isEnabled !== false && +r.premiumPercent > 0).sort((a, b) => a.fromHours - b.fromHours || a.toHours - b.toHours); },
  premiumPay(items, rules) { let total = 0, accumulated = 0; for (const item of items) { const hours = Math.max(0, +item.hours || 0), rate = Math.max(0, +item.baseHourlyRate || 0), end = accumulated + hours; for (const rule of this.activeRules(rules)) { const from = Math.max(0, +rule.fromHours || 0), to = +rule.toHours > 0 ? Math.max(from, +rule.toHours) : end; total += Math.max(0, Math.min(end, to) - Math.max(accumulated, from)) * rate * (Math.max(0, +rule.premiumPercent) / 100); } accumulated = end; } return total; },
  pay(items, rules) { return items.reduce((t, i) => t + Math.max(0, +i.hours || 0) * Math.max(0, +i.baseHourlyRate || 0), 0) + this.premiumPay(items, rules); }
};

export const PortugueseHolidays = {
  isNationalHoliday(date) { const m = date.getMonth() + 1, d = date.getDate(); const y=date.getFullYear(),a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,p=h+l-7*Math.floor((a+11*h+22*l)/451)+114; const easter=new Date(y,Math.floor(p/31)-1,p%31+1); if([-2,0,60].some(offset=>{const t=new Date(easter);t.setDate(t.getDate()+offset);return t.getMonth()===date.getMonth()&&t.getDate()===d;}))return true; return ['1/1', '4/25', '5/1', '6/10', '8/15', '10/5', '11/1', '12/1', '12/8', '12/25'].includes(`${m}/${d}`); },
  isMunicipalHoliday(date, holidays = []) { return holidays.some(h => +h.day === date.getDate() && +h.month === date.getMonth() + 1); },
  isHoliday(date, holidays = []) { return this.isNationalHoliday(date) || this.isMunicipalHoliday(date, holidays); }
};
