'use strict';

export const RemunerationTable = [
  [19, 1657.04, 10.93], [23, 1867.57, 12.31], [24, 1920.20, 12.66],
  [27, 2082.84, 13.73], [28, 2137.05, 14.09], [31, 2299.69, 15.16],
  [34, 2462.31, 16.24], [37, 2624.97, 17.31], [38, 2679.17, 17.66],
  [40, 2790.67, 18.40], [42, 2904.18, 19.15], [43, 2961.89, 19.53],
  [46, 3134.97, 20.67], [49, 3308.07, 21.81], [50, 3365.77, 22.19],
  [52, 3481.16, 22.95], [53, 3538.86, 23.33], [56, 3711.96, 24.47],
  [58, 3827.36, 25.24]
].map(([index, baseMonthlySalary, rValue]) => ({ index, baseMonthlySalary, rValue }));

export const ProfessionCatalog = {
  options: [
    ['nursing', 'Enfermagem'], ['medicine', 'Medicina'],
    ['healthcareAssistant', 'Técnico Auxiliar de Saúde'],
    ['diagnosticTherapeuticTechnician', 'Técnico Superior de Diagnóstico e Terapêutica'],
    ['operationalAssistant', 'Assistente Operacional'], ['technicalAssistant', 'Assistente Técnico'], ['other', 'Outro']
  ].map(([id, title]) => ({ id, title })),
  defaultSupplements: { nightMultiplier: 1.5, sundayMultiplier: 1.5, holidayMultiplier: 2, overtimeDayMultiplier: 1.5, overtimeNightMultiplier: 2 },
  option(value = '') { return this.options.find(x => x.id === value || x.title === value.trim()) || this.options.at(-1); },
  profile(value = '') { const profession = this.option(value); return { profession, remunerationIndexes: profession.id === 'nursing' ? RemunerationTable : [], supplements: this.defaultSupplements }; },
  applyProfile(profession, salary, preserveManualBase = true) {
    const p = this.profile(profession); Object.assign(salary, p.supplements);
    if (salary.remunerationMode !== 'publicSector') return salary;
    const option = p.remunerationIndexes.find(x => x.index === Number(salary.remunerationIndex)) || p.remunerationIndexes[0];
    if (option) Object.assign(salary, { remunerationIndex: option.index, baseMonthlySalary: option.baseMonthlySalary, baseRValue: option.rValue });
    else if (!preserveManualBase) Object.assign(salary, { baseMonthlySalary: 0, baseRValue: 0 });
    return salary;
  }
};

export class ShiftType {
  constructor({ code = '', name = '', startHour = 0, startMinute = 0, endHour = 0, endMinute = 0, colorHex = '#007aff', isDayOff = false, isPaid = true, hourlyRate = null, absenceKind = '' } = {}) {
    Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), code: code.trim().toUpperCase(), name, startHour: +startHour, startMinute: +startMinute, endHour: +endHour, endMinute: +endMinute, colorHex, isDayOff, isPaid, hourlyRate, absenceKind });
  }
  get estimatedHours() { if (this.isDayOff) return 0; let a = this.startHour * 60 + this.startMinute, b = this.endHour * 60 + this.endMinute; if (b <= a) b += 1440; return (b - a) / 60; }
}

export class ShiftEntry {
  constructor({ date = new Date(), shiftTypeCode = '', secondShiftTypeCode = '', source = 'manual', extraShiftSlot = '', overtimeWeeklyRest = false, additionalIncomeAmount = 0, additionalIncomeCode = '', additionalIncomeDescription = '', ...rest } = {}) {
    Object.assign(this, { id: crypto.randomUUID?.() || String(Date.now()), date: new Date(date), shiftTypeCode: shiftTypeCode.trim().toUpperCase(), secondShiftTypeCode: secondShiftTypeCode.trim().toUpperCase(), source, primaryShiftSource: shiftTypeCode ? source : '', secondShiftSource: secondShiftTypeCode ? source : '', hasRegularShift: true, extraDayHours: 0, extraNightHours: 0, extraShiftTypeCode: '', extraShiftSlot, overtimeWeeklyRest: !!overtimeWeeklyRest, additionalIncomeAmount: +additionalIncomeAmount || 0, additionalIncomeCode, additionalIncomeDescription, ...rest });
  }
}

export class SalarySettings {
  constructor(values = {}) {
    Object.assign(this, { remunerationMode: 'publicSector', remunerationIndex: 19, baseMonthlySalary: 1657.04, baseRValue: 10.93, weeklyHours: 40, nightMultiplier: 1.5, sundayMultiplier: 1.5, holidayMultiplier: 2, overtimeDayMultiplier: 1.5, overtimeNightMultiplier: 2, irsRatePercent: 0, socialSecurityRatePercent: 11, otherDeductionsMode: 'fixed', otherDeductionsRatePercent: 0, otherMonthlyDeductions: 0, overtimeIrsRatePercent: 0, includeMealAllowance: true, mealAllowancePerWorkday: 0, mealAllowanceBaseDays: 20, mealAllowancePaymentMode: 'cash', vacationDaysDeductedFromMealAllowance: 0, secondJobHourlyRate: 0, secondJobIrsRatePercent: 0, includeVacationSubsidy: false, includeChristmasSubsidy: false, subsidyPaymentMode: 'duodecimos', vacationSubsidyMonth: 6, christmasSubsidyMonth: 11, dayPeriodStartHour: 7, dayPeriodStartMinute: 0, dayPeriodEndHour: 20, dayPeriodEndMinute: 0, privateSupplementStartHour: 20, privateSupplementStartMinute: 0, privateSupplementMajorationPercent: 25, privateWeekendMajorationPercent: 25, privateSaturdayCutoffHour: 13, privateSaturdayCutoffMinute: 0, privateSaturdayUntilMajorationPercent: 25, privateSaturdayAfterMajorationPercent: 50, privateSundayMajorationPercent: 50, privateHolidayMajorationPercent: 100, privateSupplementRulesData: '', secondJobHourPremiumRulesData: '' }, values);
  }
}

export const PrivateSupplementRuleStore = {
  dayKinds: [['weekday', 'Dia de semana'], ['weekend', 'Fim de semana'], ['saturday', 'Sábado'], ['sunday', 'Domingo'], ['holiday', 'Feriado'], ['any', 'Qualquer dia']],
  fallbackRules(s = {}) { return [
    { title: 'Semana', dayKind: 'weekday', startHour: s.privateSupplementStartHour ?? 20, startMinute: s.privateSupplementStartMinute ?? 0, endHour: s.dayPeriodStartHour ?? 7, endMinute: s.dayPeriodStartMinute ?? 0, majorationPercent: s.privateSupplementMajorationPercent ?? 25, isEnabled: true },
    { title: 'Fim de semana', dayKind: 'weekend', startHour: 0, startMinute: 0, endHour: 0, endMinute: 0, majorationPercent: s.privateWeekendMajorationPercent ?? 25, isEnabled: true },
    { title: 'Sábado após limite', dayKind: 'saturday', startHour: s.privateSaturdayCutoffHour ?? 13, startMinute: s.privateSaturdayCutoffMinute ?? 0, endHour: 0, endMinute: 0, majorationPercent: s.privateSaturdayAfterMajorationPercent ?? 50, isEnabled: true },
    { title: 'Domingo', dayKind: 'sunday', startHour: 0, startMinute: 0, endHour: 0, endMinute: 0, majorationPercent: s.privateSundayMajorationPercent ?? 50, isEnabled: true },
    { title: 'Feriado', dayKind: 'holiday', startHour: 0, startMinute: 0, endHour: 0, endMinute: 0, majorationPercent: s.privateHolidayMajorationPercent ?? 100, isEnabled: true }
  ]; },
  rules(s) { try { const r = JSON.parse(s?.privateSupplementRulesData || ''); if (Array.isArray(r)) return r; } catch {} return this.fallbackRules(s); },
  encode(rules) { return JSON.stringify(rules); }
};

export class AppSettings { constructor(values = {}) { Object.assign(this, { displayName: '', profession: 'Enfermagem', mainHospitalName: '', secondJobName: '', municipalHolidayDay: 0, municipalHolidayMonth: 0, hasCompletedOnboarding: false, shiftNotificationsEnabled: false, shiftNotificationLeadMinutes: 60 }, values); } }
