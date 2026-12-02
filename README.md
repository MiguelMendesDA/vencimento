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
