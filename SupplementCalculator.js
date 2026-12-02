'use strict';
import { PrivateSupplementRuleStore } from './VencimentoModels.js';
import { PortugueseHolidays, SecondJobPremiumRuleStore } from './SupportModels.js';

const MINUTES = 1440, n = v => Math.max(0, Number(v) || 0), zero = () => ({ weekdayNight: 0, specialDay: 0, specialNight: 0 });
const bounds = s => ({ start: Math.max(0, Math.min(1439, (s?.dayPeriodStartHour ?? 7) * 60 + (+s?.dayPeriodStartMinute || 0))), end: Math.max(0, Math.min(1440, (s?.dayPeriodEndHour ?? 20) * 60 + (+s?.dayPeriodEndMinute || 0))) });
const duration = shift => { let a = +shift.startHour * 60 + +shift.startMinute, b = +shift.endHour * 60 + +shift.endMinute; if (b <= a) b += MINUTES; return [a, b]; };
const night = (minute, b) => b.start < b.end ? minute < b.start || minute >= b.end : minute >= b.end && minute < b.start;
const isHoliday = (date, municipal) => PortugueseHolidays.isHoliday(date, municipal);
const segment = (shift, salary, callback, date = new Date()) => { if (!shift || shift.isDayOff) return; const [start, end] = duration(shift), b = bounds(salary); let cursor = start; while (cursor < end) { const minute = cursor % MINUTES, next = Math.min(end, cursor + nextBoundary(cursor, b)); const current = new Date(date); current.setHours(0, 0, 0, 0); current.setMinutes(cursor); callback({ minute, end: next, hours: (next - cursor) / 60, date: current, isNight: night(minute, b) }); cursor = next; } };
function nextBoundary(cursor, b) { const minute = cursor % MINUTES, candidates = [b.start, b.end, 780, 1200, MINUTES].filter(x => x > minute); return (candidates.length ? Math.min(...candidates) : MINUTES) - minute; }
function special(date, minute, isWeeklyRest, municipal) { const day = date.getDay(), saturday = day === 6, sunday = day === 0, holiday = isHoliday(date, municipal); return isWeeklyRest || sunday || holiday || (saturday && minute >= 780); }
function add(target, key, value) { target[key] = (target[key] || 0) + value; }
function eachShift(entry, shifts, slot, fn) { if(slot==='none')return; const codes = slot === 'primary' ? [entry.shiftTypeCode] : slot === 'second' ? [entry.secondShiftTypeCode] : [entry.shiftTypeCode, entry.secondShiftTypeCode]; for (const code of codes.filter(Boolean)) { const shift = shifts.find(x => x.code === code); if (shift && !shift.isDayOff && shift.isPaid !== false) fn(shift); } }

export const SupplementCalculator = {
  periodBreakdown(thing, shifts, salary = {}) { const out = { dayHours: 0, nightHours: 0 }; const entries = Array.isArray(thing) ? thing : [{ shiftTypeCode: thing.code, secondShiftTypeCode: '' }]; for (const e of entries) eachShift(e, shifts || [], e.extraShiftSlot === 'both' ? 'none' : e.extraShiftSlot === 'primary' ? 'second' : e.extraShiftSlot === 'second' ? 'primary' : undefined, s => segment(s, salary, x => x.isNight ? out.nightHours += x.hours : out.dayHours += x.hours, e.date)); return { ...out, totalHours: out.dayHours + out.nightHours }; },
  supplementHoursBreakdown(entries, shifts, salary, municipal = []) { const out = zero(); for (const e of entries) eachShift(e, shifts, e.extraShiftSlot === 'both' ? 'none' : e.extraShiftSlot === 'primary' ? 'second' : e.extraShiftSlot === 'second' ? 'primary' : undefined, shift => segment(shift, salary, x => { const specialDay = special(x.date, x.isNight && x.minute < 1200 ? 0 : x.minute, e.overtimeWeeklyRest, municipal); if (x.isNight) add(out, specialDay ? 'specialNight' : 'weekdayNight', x.hours); else if (specialDay) add(out, 'specialDay', x.hours); }, e.date)); return out; },
  supplementPayBreakdown(entries, shifts, salary, municipal = []) {
    const hourly=n(salary?.baseRValue), out=zero();
    if(salary?.remunerationMode==='privateSector'){
      const rules=PrivateSupplementRuleStore.rules(salary).filter(r=>r.isEnabled && r.majorationPercent>0);
      for(const e of entries) eachShift(e,shifts,e.extraShiftSlot==='both'?'none':e.extraShiftSlot==='primary'?'second':e.extraShiftSlot==='second'?'primary':undefined,shift=>{
        const [start,end]=duration(shift);
        for(let minute=start;minute<end;minute++){
          const d=new Date(e.date);d.setHours(0,0,0,0);d.setMinutes(minute);
          const m=minute%1440, day=d.getDay(), holiday=isHoliday(d,municipal)||e.overtimeWeeklyRest===true;
          const applicable=rules.filter(r=>{
            const a=r.startHour*60+r.startMinute,b=r.endHour*60+r.endMinute;
            if(!(a===b || (a<b?m>=a&&m<b:m>=a||m<b)))return false;
            return r.dayKind==='any'||(r.dayKind==='holiday'?holiday:!holiday && ({weekday:day>0&&day<6,weekend:day===0||day===6,saturday:day===6,sunday:day===0}[r.dayKind]));
          });
          out.weekdayNight+=hourly/60*Math.max(0,...applicable.map(r=>r.majorationPercent/100));
        }
      });
    }else{
      const h=this.supplementHoursBreakdown(entries,shifts,salary,municipal);
      out.weekdayNight=h.weekdayNight*hourly*.5;out.specialDay=h.specialDay*hourly*.5;out.specialNight=h.specialNight*hourly;
    }
    return {...out,total:out.weekdayNight+out.specialDay+out.specialNight};
  },
  overtimeDetailedBreakdown(entries, shifts, salary, municipal = []) { const out = { regularDay: { firstHourHours: 0, followingHours: 0, firstHourPay: 0, followingPay: 0 }, weekdayNight: { firstHourHours: 0, followingHours: 0, firstHourPay: 0, followingPay: 0 }, specialDay: { firstHourHours: 0, followingHours: 0, firstHourPay: 0, followingPay: 0 }, specialNight: { firstHourHours: 0, followingHours: 0, firstHourPay: 0, followingPay: 0 } }; let firstRemaining = 60, previousEnd = null; const instances = []; for (const e of entries) eachShift(e, shifts, e.extraShiftSlot === 'primary' ? 'primary' : e.extraShiftSlot === 'second' ? 'second' : e.extraShiftSlot === 'both' ? undefined : 'none', s => { const [a, b] = duration(s); const d = new Date(e.date); d.setHours(0, 0, 0, 0); const start = new Date(d); start.setMinutes(a); const end = new Date(start); end.setTime(start.getTime()+(b-a)*60000); instances.push({ s, e, start, end }); }); instances.sort((a, b) => a.start - b.start); for (const item of instances) { if (previousEnd && item.start > previousEnd) firstRemaining = 60; segment(item.s, salary, x => { const first = Math.min(x.hours * 60, firstRemaining) / 60, following = x.hours - first; const specialDay = special(x.date, x.isNight && x.minute < 1200 ? 0 : x.minute, item.e.overtimeWeeklyRest, municipal), key = x.isNight ? specialDay ? 'specialNight' : 'weekdayNight' : specialDay ? 'specialDay' : 'regularDay'; const mult = { regularDay: [1.25, 1.5], weekdayNight: [1.75, 2], specialDay: [1.75, 2], specialNight: [2.25, 2.5] }[key], line = out[key], hourly = n(salary?.baseRValue); Object.assign(line, { firstHourHours: line.firstHourHours + first, followingHours: line.followingHours + following, firstHourPay: line.firstHourPay + first * hourly * mult[0], followingPay: line.followingPay + following * hourly * mult[1] }); firstRemaining -= first * 60; }, item.e.date); previousEnd = previousEnd && previousEnd > item.end ? previousEnd : item.end; } for (const line of Object.values(out)) line.totalHours = line.firstHourHours + line.followingHours, line.totalPay = line.firstHourPay + line.followingPay; out.total = Object.values(out).reduce((sum, x) => sum + x.totalPay, 0); out.payBreakdown = { regularDay: out.regularDay.totalPay, weekdayNight: out.weekdayNight.totalPay, specialDay: out.specialDay.totalPay, specialNight: out.specialNight.totalPay }; return out; },
  overtimePayBreakdown(...args) { return this.overtimeDetailedBreakdown(...args).payBreakdown; },
  overtimeHoursBreakdown(...args) { const d = this.overtimeDetailedBreakdown(...args); return Object.fromEntries(Object.entries(d.payBreakdown).map(([k]) => [k, d[k].totalHours])); },
  nightSupplement(nightHours, salary) { return n(nightHours) * n(salary?.baseRValue) * (Math.max(1, n(salary?.nightMultiplier) || 1.5) - 1); },
  overtimeSupplement(workedHours, salary, monthlyBaseHours = 140) { return Math.max(0, n(workedHours) - monthlyBaseHours) * n(salary?.baseRValue) * (Math.max(1, n(salary?.overtimeDayMultiplier) || 1.5) - 1); },
  secondJobPay(workItems, rules = []) { return SecondJobPremiumRuleStore.pay(workItems, rules); }
};
