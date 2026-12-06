# Vencimento PWA — 1.4

Projeto independente, sem dependências externas. Interface inspirada no SwiftUI e ícone original. Dados guardados em localStorage (não IndexedDB nesta versão). Não há conta, cloud, telemetria nem servidor de dados.

## Executar no Mac
1. Descomprimir o ZIP.
2. Abrir Terminal na pasta Vencimento-PWA.
3. Executar `python3 -m http.server 8080`.
4. Abrir http://localhost:8080 no navegador.

Para instalar no iPhone, publicar os ficheiros estáticos num alojamento HTTPS e abrir o endereço no Safari > Partilhar > Adicionar ao ecrã principal. Não é necessário enviar dados para o alojamento. O service worker guarda os ficheiros para uso offline depois da primeira visita. Exportar cópias JSON regularmente; limpar os dados do navegador pode apagar os registos.

## Estado e limitações
- Horário: dois turnos por dia, seleção de horas extra e descanso semanal, atividades extra, acumulação por emprego e exportação ICS com início/fim e lembretes.
- Finanças: movimentos e objetivos básicos; sem OCR, recorrências, orçamento avançado, avaliações históricas ou agregado completo.
- Definições: perfil e foto, tabela remuneratória de enfermagem do ZIP, valores manuais para outras profissões, setor privado e regras de majoração, subsídios, descontos fixos/percentuais, IRS mensal, período diurno/noturno, empregos, turnos e escalões mensais por emprego ou turno. Os valores da tabela são os do ZIP fornecido, sem atualização automática.
- Recibo: suplementos e horas extra calculados a partir dos turnos, maior regra aplicável no privado, acumulação com escalões mensais progressivos, IRS por mês, feriados móveis e municipais. Ajustes manuais são adicionais aos valores calculados. É uma estimativa, não um recibo oficial.
- Estatística: distribuição e horas básicas, não todos os gráficos originais.
- SIADAP: menções, pontos e progressões básicos, sem validação integral dos ciclos, quotas e objetivos estruturados.
- AI: indicadores descritivos locais, sem motor completo original.
- Não implementados: onboarding completo, StoreKit (módulos acessíveis localmente), notificações em segundo plano, importação de calendário, digitalização de documentos, migração de dados iOS.
- Não é uma réplica visual pixel a pixel. Usa CSS nativo, JavaScript sem framework e localStorage para simplificar esta primeira entrega.
- Notificações: avisos com a app aberta, mediante permissão; para a app fechada, exportação ICS com VALARM para o calendário. Notificações push agendadas sem a app aberta exigem um serviço de agendamento externo, não incluído no alojamento estático.
- Verificação: executar `node tests/calculations.mjs`. Fluxos de gravação, navegação móvel e acumulação testados em Chrome. Safari/iPhone e equivalência integral ao Xcode ainda não verificados.

## IRS Jovem na estimativa mensal
Em Definições → IRS e taxas, o IRS Jovem pode ser ativado separadamente para 2025 e 2026, indicando o ano de rendimentos elegíveis (1–10). Por defeito está desligado; não é aplicado a anos sem configuração ou ainda não suportados. As cópias JSON incluem a configuração.

Usa as taxas efetivas **antes** do benefício, incluindo as substituições por mês: a app não consulta tabelas nem determina elegibilidade. O emprego principal partilha o limite mensal entre remuneração base e rendimentos suplementares proporcionalmente; os subsídios são tratados separadamente, com limite proporcional nos duodécimos. Ajustes manuais de suplementos/horas extra também entram nesse limite. A acumulação conserva as suas taxas e a Segurança Social não é reduzida. Não é um apuramento anual nem um controlo do limite global entre empregadores.

Fontes: [CIRS 99.º-F](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs99f.aspx), [guia AT IRS Jovem](https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf), [IAS 2026 — Portaria 480-A/2025/1](https://diariodarepublica.pt/dr/detalhe/portaria/480-a-2025-993056222). Verificar com `node tests/irs-jovem.mjs`.
