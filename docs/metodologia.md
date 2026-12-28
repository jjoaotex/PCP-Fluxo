# Metodologia

Como o sistema chega aos números, na ordem em que o PCP trabalha. Os exemplos usam valores inventados.

## 1. Previsão de demanda

1. **Base:** só meses completos entram no ajuste.
2. **Tipo de série:** é regular quando vende em pelo menos 75% dos meses e os três meses mais fortes somam menos de 45% do volume. As outras são sazonais.
3. **Picos:** em séries regulares, um mês muito acima da tendência é limitado (mediana + 3 desvios robustos). Se o mesmo mês de outro ano também foi alto, é sazonalidade e fica.
4. **Índice sazonal:** média entre venda e tendência de cada mês do calendário, puxada em direção a 1 quando há poucos anos de histórico.
5. **Métodos:** tendência linear, suavização exponencial (α = 0,3), média de 3 meses e média de 12 meses.
6. **Escolha:** cada método prevê os seis últimos meses usando só o que se sabia antes. Vence o menor WAPE:

   `WAPE = Σ|real − previsto| ÷ Σ real`

7. **Faixa provável:** 80%, calculada com o erro desse teste e mais larga a cada mês à frente.
8. **Produto a produto:** cada item tem o seu nível, e a soma é ajustada para bater com a previsão total.

## 2. Curva ABC

Produtos em ordem de faturamento ou quantidade, com acumulado. A classe A recebe estoque; B e C tendem a ser feitas pelo pedido. A classificação orienta a escolha das cores na OP.

## 3. Plano de produção

Para cada produto e semana:

`necessidade = demanda + estoque de segurança − saldo disponível`

A necessidade é arredondada para o lote mínimo e comparada com a capacidade. O **plano mestre** repete a conta por modelo e distribui pelas próximas semanas, limitado pelo que as mesas conseguem fazer.

## 4. Ordem de produção da montagem

A meta da mesa vem das pessoas e do modelo:

`meta do dia = pessoas × meta por pessoa`

Exemplo: 6 pessoas × 20 caixas = 120 caixas. As cores entram por ordem de necessidade até completar a meta.

A quantidade segue o **maço inteiro**, a unidade em que a peça pintada circula:

`caixas por maço = peso do maço ÷ peso das peças de uma caixa`

Exemplo: maço de 250 g e 30 g por caixa rendem 8,33 caixas. Três maços dão 25 caixas, e não 20 ou 30.

## 5. OPs encadeadas

O produto passa por setores, e cada um consome o que o anterior entrega:

| Setor | Consome | Entrega |
|---|---|---|
| Corte | Papel | Caixas de peças cortadas |
| Destaque | Peças cortadas | Maços brancos |
| Pintura | Maços brancos | Maços pintados |
| Corte de acetato | Bobinas | Caixas e tampas |
| Montagem | Maços, acetato e embalagem | Caixas prontas |

A partir da OP de montagem, o sistema calcula o que falta em cada estoque e sugere as OPs anteriores. Cada apontamento registra a entrada em um estoque e a saída do outro.

## 6. Materiais

- **Consumo:** papel e acetato necessários pelo plano e pela produção recente.
- **Ponto de compra:** `consumo no prazo de entrega + segurança`, em que a segurança depende da variação do consumo semanal.
- **Composição:** a lista do que compõe cada produto. Produto com cadastro incompleto não entra no plano mestre.

## 7. Execução e controle

- **Leitura da produção:** as caixas lidas são distribuídas nas OPs pela mesa, dia, modelo e cor.
- **Eficiência:** `produção ÷ meta`, só nos dias trabalhados.
- **Auditoria da OP:** separa o que foi cumprido, o que faltou e o que foi feito sem pedido. Uma mesa pode bater a meta e ainda descumprir a OP.
- **Metas por função:** saem de cronometragens, com aproveitamento do tempo configurável.

## 8. Custos

`custo = Σ (quantidade × custo unitário) + gastos gerais`

`preço sugerido = custo ÷ (1 − impostos − despesas − comissão − frete − margem)`

## Limitações

- A previsão usa só o histórico: não conhece campanhas nem clientes novos.
- Feriados não são descontados na previsão diária.
- Com poucos meses de venda, a sazonalidade de um produto é estimada, não medida.
- O estoque calculado depende dos apontamentos. A contagem física continua necessária.
