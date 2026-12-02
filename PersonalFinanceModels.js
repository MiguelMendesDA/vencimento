'use strict';

const makeOptions = entries => Object.fromEntries(entries.map(([id, title, systemImage]) => [id, { id, title, systemImage }]));
export const PersonalFinanceCategory = makeOptions([['housing', 'Casa', 'house'], ['groceries', 'Alimentação', 'cart'], ['transport', 'Transportes', 'car'], ['health', 'Saúde', 'cross.case'], ['family', 'Família', 'person.2'], ['leisure', 'Lazer', 'sparkles'], ['telecommunications', 'Telecomunicações', 'antenna'], ['subscriptions', 'Subscrições', 'repeat'], ['savings', 'Poupança', 'banknote'], ['other', 'Outros', 'ellipsis.circle']]);
export const PersonalFinanceSharingScope = makeOptions([['personal', 'Pessoal', 'person'], ['shared', 'Partilhada', 'person.2'], ['privateItem', 'Privada', 'lock']]);
export const PersonalFinanceIncomeVisibility = makeOptions([['privateIncome', 'Privado'], ['householdTotal', 'Incluído no agregado']]);
export const PersonalFinanceTransactionKind = makeOptions([['expense', 'Despesa', 'arrow.up.circle'], ['investment', 'Investimento', 'chart.line.uptrend.xyaxis'], ['savings', 'Poupança', 'banknote']]);
export const PersonalExpensePriority = makeOptions([['essential', 'Imprescindível', 'circle.fill'], ['improvable', 'Pode melhorar', 'triangle.fill'], ['futile', 'Fútil', 'xmark.circle.fill']]);
export const PersonalFinanceGoalKind = makeOptions([['emergencyFund', 'Fundo de emergência', 'shield'], ['investment', 'Investimento', 'chart.line.uptrend.xyaxis'], ['savings', 'Poupança', 'banknote'], ['other', 'Outro', 'target']]);

const id = () => crypto.randomUUID?.() || String(Date.now() + Math.random());
class RecordModel { constructor(defaults, values = {}) { Object.assign(this, { id: id(), ...defaults }, values); } }
export class PersonalFinanceHousehold extends RecordModel { constructor(v = {}) { super({ name: 'Agregado', isSharingEnabled: false, createdAt: new Date().toISOString() }, v); } }
export class PersonalFinanceMember extends RecordModel { constructor(v = {}) { super({ householdID: '', displayName: '', isCurrentUser: false, canSeeIncome: false, createdAt: new Date().toISOString() }, v); } }
export class PersonalExpenseCategory extends RecordModel { constructor(v = {}) { super({ identifier: id(), name: '', systemImage: 'ellipsis.circle', sortOrder: 0, isDefault: false }, v); } }
export class PersonalExpense extends RecordModel { constructor(v = {}) { super({ ownerMemberID: '', householdID: '', sharingScope: 'personal', date: new Date().toISOString().slice(0, 10), title: '', categoryID: 'other', transactionKind: 'expense', financeGoalID: '', priority: 'essential', amount: 0, notes: '', isRecurring: false, isDirectDebit: false, notifyOnPaymentDate: false, createdAt: new Date().toISOString() }, v); } }
export class PersonalMonthlyBudget extends RecordModel { constructor(v = {}) { super({ householdID: '', sharingScope: 'personal', year: new Date().getFullYear(), month: new Date().getMonth() + 1, categoryID: 'other', limitAmount: 0 }, v); } }
export class PersonalMonthlyIncome extends RecordModel { constructor(v = {}) { super({ ownerMemberID: '', householdID: '', visibility: 'privateIncome', year: new Date().getFullYear(), month: new Date().getMonth() + 1, useEstimatedNetIncome: true, confirmedNetIncome: 0 }, v); } }
export class PersonalExtraIncome extends RecordModel { constructor(v = {}) { super({ ownerMemberID: '', householdID: '', visibility: 'privateIncome', date: new Date().toISOString().slice(0, 10), title: '', amount: 0, notes: '', createdAt: new Date().toISOString() }, v); } }
export class PersonalFinanceGoal extends RecordModel { constructor(v = {}) { super({ householdID: '', ownerMemberID: '', kind: 'other', title: '', currentAmount: 0, initialAmount: null, initialDate: null, currentValue: null, currentValueDate: null, targetAmount: 0, notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, v); } }
export class PersonalInvestmentValuation extends RecordModel { constructor(v = {}) { super({ goalID: '', date: new Date().toISOString().slice(0, 10), value: 0, notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, v); } }
