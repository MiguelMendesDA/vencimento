# Vencimento PWA — versão inicial 0.1

Projeto independente, sem dependências externas. Interface inspirada no SwiftUI e ícone original. Dados guardados em localStorage (não IndexedDB nesta versão). Não há conta, cloud, telemetria nem servidor de dados.

## Executar no Mac
1. Descomprimir o ZIP.
2. Abrir Terminal na pasta Vencimento-PWA.
3. Executar `python3 -m http.server 8080`.
4. Abrir http://localhost:8080 no navegador.

Para instalar no iPhone, publicar os ficheiros estáticos num alojamento HTTPS e abrir o endereço no Safari > Partilhar > Adicionar ao ecrã principal. Não é necessário enviar dados para o alojamento. O service worker guarda os ficheiros para uso offline depois da primeira visita. Exportar cópias JSON regularmente; limpar os dados do navegador pode apagar os registos.

## Estado e limitações
- Horário: calendário, dois turnos por dia, gestão de tipos, atividade extra, feriados municipais e exportação ICS de eventos de dia inteiro. Não importa calendário nativo nem dados SwiftData.
- Finanças: movimentos e objetivos básicos; sem OCR, recorrências, orçamento avançado, avaliações históricas ou agregado completo.
- Recibo: adaptação parcial da fórmula de PayslipMonthlyEstimate.swift, com suplementos, horas extra e acumulação manuais. Não reproduz SupplementCalculator.swift, taxas mensais, tabelas profissionais, descontos percentuais ou todas as regras. Não usar como recibo oficial.
- Estatística: distribuição e horas básicas, não todos os gráficos originais.
- SIADAP: menções, pontos e progressões básicos, sem validação integral dos ciclos, quotas e objetivos estruturados.
- AI: indicadores descritivos locais, sem motor completo original.
- Não implementados: onboarding completo, StoreKit (módulos acessíveis localmente), notificações em segundo plano, importação de calendário, digitalização de documentos, migração de dados iOS.
- Não é uma réplica visual pixel a pixel. Usa CSS nativo, JavaScript sem framework e localStorage para simplificar esta primeira entrega.
- Verificação realizada: sintaxe JavaScript com Node. Não foi testada em Safari/iPhone nem comparada com resultados do Xcode. Importação JSON tem validação estrutural básica, não completa.
