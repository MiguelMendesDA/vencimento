// CIRS 12.º-B e 99.º-F; limite mensal: 55 IAS / 14 (folheto AT IRS Jovem 2025).
// IAS 2026: Portaria 480-A/2025/1. Taxas efetivas são fornecidas pelo utilizador.
export const IRS_JOVEM_IAS = Object.freeze({2025: 522.50, 2026: 537.13});
export function exemptionPercent(year) {
  const y = Number(year);
  return !Number.isInteger(y) || y < 1 || y > 10 ? 0 : y === 1 ? 100 : y <= 4 ? 75 : y <= 7 ? 50 : 25;
}
const amount = value => Math.max(0, Number(value) || 0);
export function youngWithholding({salary, fiscalYear, base = 0, supplemental = 0, vacation = 0, christmas = 0, mainRate = 0, supplementalRate = 0}) {
  const config = salary.irsYoungByYear?.[fiscalYear];
  const percent = exemptionPercent(config?.eligibleYear), ias = IRS_JOVEM_IAS[fiscalYear];
  if (config?.enabled !== true || !percent || !ias) return null;
  const cap = 55 * ias / 14;
  const fraction = percent / 100;
  const regular = amount(base) + amount(supplemental);
  const exemptRegular = Math.min(regular * fraction, cap);
  const taxableRatio = regular > 0 ? (regular - exemptRegular) / regular : 0;
  // Subsídios têm retenção autónoma; duodécimos usam 1/12 do limite.
  const exemptSubsidy = (value, mode) => Math.min(amount(value) * fraction, cap * (mode === 'integral' ? 1 : 1 / 12));
  const exemptVacation = exemptSubsidy(vacation, salary.vacationPaymentMode ?? salary.subsidyPaymentMode);
  const exemptChristmas = exemptSubsidy(christmas, salary.christmasPaymentMode ?? salary.subsidyPaymentMode);
  return {
    percent, fiscalYear, eligibleYear: Number(config.eligibleYear), monthlyCap: cap,
    exemptAmount: exemptRegular + exemptVacation + exemptChristmas,
    main: (amount(base) * taxableRatio + amount(vacation) - exemptVacation + amount(christmas) - exemptChristmas) * amount(mainRate) / 100,
    supplemental: amount(supplemental) * taxableRatio * amount(supplementalRate) / 100
  };
}
export function youngSettings(settings, esc, money) {
  const year = new Date().getFullYear();
  const ias = IRS_JOVEM_IAS[year];
  if (!ias) return '<div class="settings-subsection"><h3>IRS Jovem</h3><p class="notice">As regras do IRS Jovem para este ano ainda não estão disponíveis na app.</p></div>';
  const config = settings.irsYoungByYear?.[year] || {};
  return `<div class="settings-subsection"><h3>IRS Jovem · emprego principal</h3>
    <p class="notice">Ativa apenas se reúnes as condições e a entidade empregadora aplica o benefício. Indica as taxas efetivas de IRS antes do benefício, não as taxas marginais nem taxas já reduzidas. A app não escolhe a taxa nas tabelas oficiais.</p>
    <details open><summary>IRS Jovem ${year}${config.enabled === true ? ' · ativo' : ''}</summary>
      <form data-settings-form data-irs-young-year="${year}"><div class="settings-grid">
      <label>Aplicar na retenção mensal<select name="enabled"><option value="false" ${config.enabled !== true ? 'selected' : ''}>Não</option><option value="true" ${config.enabled === true ? 'selected' : ''}>Sim</option></select></label>
      <label>Ano de rendimentos elegíveis<select name="eligibleYear">${Array.from({length:10}, (_,i) => i+1).map(y => `<option value="${y}" ${Number(config.eligibleYear || 1) === y ? 'selected' : ''}>${y}.º ano · ${exemptionPercent(y)}% de isenção</option>`).join('')}</select></label></div>
      <p class="notice">Limite anual de isenção: ${money(55 * ias)}. Limite mensal: ${money(55 * ias / 14)}. Não contes anos sem rendimentos ou como dependente. Confirma o enquadramento até aos 35 anos.</p>
      <button class="primary" type="submit">Guardar IRS Jovem ${esc(year)}</button></form></details>
    <p class="notice">A configuração aplica-se ao ano atual. A acumulação mantém as taxas próprias; esta estimativa não apura o IRS anual nem verifica a elegibilidade. A Segurança Social mantém-se.</p>
    <p><a href="https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf" target="_blank" rel="noopener">Consultar o guia da Autoridade Tributária</a></p></div>`;
}
