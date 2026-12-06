import { youngWithholding } from './IRSJovem.js';
'use strict';
import { SupplementCalculator } from './SupplementCalculator.js';
import { PortugueseHolidays, OtherDeduction, SecondJobPremiumRuleStore } from './SupportModels.js';

const n = v => Math.max(0, Number(v) || 0), monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
function businessDates(month) { const out = [], d = new Date(month.getFullYear(), month.getMonth(), 1); while (d.getMonth() === month.getMonth()) { if (![0, 6].includes(d.getDay())) out.push(new Date(d)); d.setDate(d.getDate() + 1); } return out; }

export const PayslipMonthlyEstimator = {
  estimate({ payslipMonth = new Date(), shiftTypes = [], entries = [], salary = {}, municipalHolidays = [], otherDeductions = [], monthlyIRSRates = [], secondJobEntries = [], secondJobRateRules = [], secondJobPremiums = [], secondJobIrsRates = [], secondJobMajorations = [] } = {}) {
    const analysisMonth = new Date(payslipMonth.getFullYear(), payslipMonth.getMonth() - 1, 1), monthEntries = entries.filter(e => monthKey(new Date(e.date)) === monthKey(analysisMonth)), receiptEntries = entries.filter(e => monthKey(new Date(e.date)) === monthKey(payslipMonth));
    const rates = monthlyIRSRates.find(r => +r.year === payslipMonth.getFullYear() && +r.month === payslipMonth.getMonth() + 1), irs = +(rates?.irsRatePercent ?? salary.irsRatePercent ?? 0), supplementalIrs = +(rates?.overtimeIrsRatePercent ?? salary.overtimeIrsRatePercent ?? 0), secondIrs = +(rates?.secondJobIrsRatePercent ?? salary.secondJobIrsRatePercent ?? 0);
    const workedDays = monthEntries.filter(e => { const shift = shiftTypes.find(s => s.code === e.shiftTypeCode); return !!shift && shift.isPaid !== false && !shift.isDayOff; }).length;
    const periodBreakdown = SupplementCalculator.periodBreakdown(monthEntries, shiftTypes, salary), business = businessDates(payslipMonth), holidayDays = business.filter(d => PortugueseHolidays.isHoliday(d, municipalHolidays)).length;
    const absenceDays = receiptEntries.filter(e => { const codes = [e.shiftTypeCode, e.secondShiftTypeCode]; return codes.some(c => shiftTypes.find(s => s.code === c)?.absenceKind === 'absence'); }).length;
    const previousVacationDays = monthEntries.filter(e => { const d = new Date(e.date); return !PortugueseHolidays.isHoliday(d, municipalHolidays) && ![0, 6].includes(d.getDay()) && [e.shiftTypeCode, e.secondShiftTypeCode].some(c => shiftTypes.find(s => s.code === c)?.absenceKind === 'vacation'); }).length;
    const previousAbsenceDays = monthEntries.filter(e => { const d = new Date(e.date); return !PortugueseHolidays.isHoliday(d, municipalHolidays) && ![0, 6].includes(d.getDay()) && [e.shiftTypeCode, e.secondShiftTypeCode].some(c => shiftTypes.find(s => s.code === c)?.absenceKind === 'absence'); }).length;
    const mealAllowanceDeductionDays = holidayDays + previousVacationDays + previousAbsenceDays;
    const mealAllowanceDays = salary.includeMealAllowance === false ? 0 : Math.max(0, business.length - mealAllowanceDeductionDays), basePay = n(salary.baseMonthlySalary), absenceBasePayDeduction = absenceDays * basePay / 30, taxableBasePay = Math.max(0, basePay - absenceBasePayDeduction);
    const subsidy = (enabled, mode, targetMonth) => !enabled ? 0 : mode === 'integral' ? (payslipMonth.getMonth() + 1 === +targetMonth ? basePay : 0) : basePay / 12;
    const vacationSubsidyPay = subsidy(salary.includeVacationSubsidy, salary.vacationPaymentMode ?? salary.subsidyPaymentMode, salary.vacationSubsidyMonth), christmasSubsidyPay = subsidy(salary.includeChristmasSubsidy, salary.christmasPaymentMode ?? salary.subsidyPaymentMode, salary.christmasSubsidyMonth), supplementPayBreakdown = SupplementCalculator.supplementPayBreakdown(monthEntries, shiftTypes, salary, municipalHolidays), overtimePayBreakdown = SupplementCalculator.overtimePayBreakdown(monthEntries, shiftTypes, salary, municipalHolidays), supplementsTotal = supplementPayBreakdown.total ?? Object.values(supplementPayBreakdown).reduce((a, v) => a + v, 0), overtimeTotal = Object.values(overtimePayBreakdown).reduce((a, v) => a + v, 0), additionalActivitiesTotal = monthEntries.reduce((a, e) => a + n(e.additionalIncomeAmount ?? e.income), 0);
    const items=secondJobEntries.filter(e=>monthKey(new Date(e.date))===monthKey(analysisMonth)).sort((a,b)=>new Date(a.date)-new Date(b.date)).flatMap(e=>{
      const rule=secondJobRateRules.find(r=>r.id===e.rateRuleID)||secondJobRateRules.find(r=>r.code===e.shiftTypeCode&&(!e.workplaceID||r.workplaceID===e.workplaceID));
      if(!rule)return [];
      const matchingRules=secondJobMajorations.filter(r=>r.workplaceID===rule.workplaceID);
      const majoration=SupplementCalculator.supplementPayBreakdown(
        [{date:new Date(e.date),shiftTypeCode:rule.code||rule.id}],
        [{...rule,code:rule.code||rule.id,isPaid:true,isDayOff:false}],
        {remunerationMode:'privateSector',baseRValue:n(rule.hourlyRate),privateSupplementRulesData:JSON.stringify(matchingRules)},municipalHolidays).total;
      const start=+rule.startHour*60+(+rule.startMinute),end=+rule.endHour*60+(+rule.endMinute);
      return [{majoration,hours:(end>start?end-start:end+1440-start)/60,baseHourlyRate:n(rule.hourlyRate),workplaceID:rule.workplaceID,rateRuleID:rule.id,irsRatePercent:rule.irsRatePercent}];
    });
    const secondJobGrossByWorkplace=new Map();
    let secondJobGrossPay=items.reduce((t,i)=>{const amount=i.hours*i.baseHourlyRate+i.majoration;secondJobGrossByWorkplace.set(i.workplaceID,(secondJobGrossByWorkplace.get(i.workplaceID)||0)+amount);return t+amount;},0);
    for(const workplaceID of new Set(items.map(i=>i.workplaceID))){
      const premium=SecondJobPremiumRuleStore.premiumPay(items.filter(i=>i.workplaceID===workplaceID),secondJobPremiums.filter(r=>r.workplaceID===workplaceID&&!r.rateRuleID));
      secondJobGrossPay+=premium;secondJobGrossByWorkplace.set(workplaceID,(secondJobGrossByWorkplace.get(workplaceID)||0)+premium);
    }
    for(const rateRuleID of new Set(items.map(i=>i.rateRuleID))){
      const premium=SecondJobPremiumRuleStore.premiumPay(items.filter(i=>i.rateRuleID===rateRuleID),secondJobPremiums.filter(r=>r.rateRuleID===rateRuleID));
      secondJobGrossPay+=premium;const workplaceID=items.find(i=>i.rateRuleID===rateRuleID)?.workplaceID;secondJobGrossByWorkplace.set(workplaceID,(secondJobGrossByWorkplace.get(workplaceID)||0)+premium);
    }
    const secondJobIrsDeduction=[...secondJobGrossByWorkplace].reduce((sum,[workplaceID,gross])=>{const rate=secondJobIrsRates.find(item=>item.workplaceID===workplaceID)?.ratePercent??items.find(item=>item.workplaceID===workplaceID)?.irsRatePercent??secondIrs;return sum+gross*rate/100;},0);
    const mealAllowance = mealAllowanceDays * n(salary.mealAllowancePerWorkday), subsidiesPay = vacationSubsidyPay + christmasSubsidyPay, mainGrossPay = taxableBasePay + subsidiesPay + mealAllowance + supplementsTotal + overtimeTotal + additionalActivitiesTotal, grossPay = mainGrossPay + secondJobGrossPay, percentageDeductionBase = taxableBasePay + subsidiesPay;
    const otherDeductionsTotal = otherDeductions.reduce((sum, d) => sum + (d.mode === 'rate' ? percentageDeductionBase * n(d.ratePercent) / 100 : n(d.fixedAmount)), 0) + (salary.otherDeductionsMode === 'rate' ? percentageDeductionBase * n(salary.otherDeductionsRatePercent) / 100 : n(salary.otherMonthlyDeductions)), irsBase = taxableBasePay + vacationSubsidyPay, supplementalIrsBase = supplementsTotal + overtimeTotal + additionalActivitiesTotal, socialSecurityBase = Math.max(0, mainGrossPay - mealAllowance), irsDeduction = irsBase * irs / 100, supplementalIrsDeduction = supplementalIrsBase * supplementalIrs / 100, socialSecurityDeduction = socialSecurityBase * n(salary.socialSecurityRatePercent) / 100;
    const irsYoung = youngWithholding({salary, fiscalYear:payslipMonth.getFullYear(), base:taxableBasePay, supplemental:supplementalIrsBase, vacation:vacationSubsidyPay, christmas:christmasSubsidyPay, mainRate:irs, supplementalRate:supplementalIrs});
    const finalIrs = irsYoung?.main ?? irsDeduction, finalSupplementalIrs = irsYoung?.supplemental ?? supplementalIrsDeduction;
    return { irsYoung, payslipMonth, analysisMonth, selectedMonthlyIRSRate: rates, effectiveIrsRatePercent: irs, effectiveSupplementalIrsRatePercent: supplementalIrs, effectiveSecondJobIrsRatePercent: secondIrs, workedDays, periodBreakdown, basePay, mealAllowanceBusinessDays: business.length, mealAllowanceHolidayDays: holidayDays, mealAllowanceDays, mealAllowanceDeductionDays, previousVacationDays, previousAbsenceDays, absenceDeductionDays: absenceDays, mealAllowance, absenceBasePayDeduction, taxableBasePay, vacationSubsidyPay, christmasSubsidyPay, subsidiesPay, supplementPayBreakdown, supplementsTotal, overtimePayBreakdown, overtimeTotal, additionalActivitiesTotal, mainGrossPay, secondJobGrossPay, grossPay, percentageDeductionBase, otherDeductionsTotal, irsBase, supplementalIrsBase, socialSecurityBase, irsDeduction:finalIrs, supplementalIrsDeduction:finalSupplementalIrs, secondJobIrsDeduction, socialSecurityDeduction, netPay: Math.max(0, grossPay - otherDeductionsTotal - finalIrs - finalSupplementalIrs - secondJobIrsDeduction - socialSecurityDeduction) };
  },
  otherDeductionAmount(estimate, deduction = new OtherDeduction()) { return deduction.mode === 'rate' ? estimate.percentageDeductionBase * n(deduction.ratePercent) / 100 : n(deduction.fixedAmount); }
};
