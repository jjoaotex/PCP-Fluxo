# Como foi feito

O sistema nasceu de uma pergunta (quanto vamos vender?) e cresceu conforme a rotina mostrava a próxima. O desenvolvimento foi de setembro a dezembro de 2026, com mais de 400 tarefas registradas, cada uma com o pedido, o que mudou e o que foi conferido.

## Linha do tempo

| Quando | Etapa | O que resolveu |
|---|---|---|
| Fim de setembro | Painel de previsão de demanda | Juntar o histórico de pedidos e prever por produto |
| Fim de setembro | Produção e plano semanal | Comparar o previsto com o que a fábrica faz |
| Início de outubro | Publicação com acesso protegido | Sair do computador e ir para a equipe |
| Outubro | Ordens de produção encadeadas | Ligar a montagem aos setores anteriores |
| Outubro | Login, perfis e banco compartilhado | Todos verem a mesma OP, cada um com o seu acesso |
| Outubro | Pedidos, separação e faturamento | Ligar a produção ao que o cliente espera |
| Outubro | Pessoas, células e indicadores | Meta por mesa e por pessoa |
| Outubro | Custos e solicitações | Preço, margem e pedidos à diretoria |
| Novembro | Auditoria das OPs e metas | Medir se foi feito o que foi pedido |
| Dezembro | Plano mestre e compras | Olhar semanas à frente, com capacidade e material |

## Como cada parte foi construída

1. **Partir da rotina.** Cada tela começou em uma dúvida do dia a dia ou em uma planilha já usada.
2. **Escrever a regra antes da tela.** Quem consome o quê, em que unidade e em que momento.
3. **Entregar pequeno e usar.** A versão ia para o uso, e o ajuste seguinte vinha do que aconteceu na prática.
4. **Conferir com a fonte.** Totais comparados com o ERP, as planilhas e a contagem física.
5. **Testar antes de publicar.** Um roteiro automático percorria o sistema com login, em ambiente separado.
6. **Registrar.** Decisões e motivos ficaram escritos.

## Decisões que mudaram o projeto

- **Unidade certa.** A OP em caixas soltas não casava com o material, que circula em maços. Ela passou a sair em maços inteiros.
- **Meta não basta.** Produzir muito da cor errada também bate a meta. Daí veio a auditoria das OPs.
- **Baixa no momento certo.** O material sai do estoque quando a OP é criada, para a mesma peça não ser prometida duas vezes. O que não foi feito volta.
- **Produto novo engana a sazonalidade.** O pico do lançamento parecia sazonal e distorcia a previsão. Séries curtas passaram a ter tratamento próprio.
- **Menos texto na tela.** Ficaram só rótulos, números, avisos e ações.

## O uso de IA

O código foi escrito com o Claude Code. O trabalho humano foi definir o problema, as regras e as prioridades, testar no uso real e apontar o que estava errado. Uma documentação técnica mantida junto do projeto permitiu continuar de uma tarefa para outra sem perder o contexto.

## Esta versão pública

A demonstração não é uma cópia dos dados com os nomes trocados. Os números são gerados do zero por `demo/fabrica_ficticia.js`. Nomes, tabelas e parâmetros que ficavam dentro do código foram substituídos, e o resultado foi comparado com a base original para confirmar que nenhum cliente, vendedor ou produto real aparece.
