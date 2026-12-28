# Estudo de caso PCP - Empresa fictícia FLUXO

![JavaScript](https://img.shields.io/badge/JavaScript-sem_framework-f0db4f)
![Cloudflare](https://img.shields.io/badge/original-Cloudflare_Pages_+_D1-f38020)
![Dados](https://img.shields.io/badge/dados-100%25_fict%C3%ADcios-2ea44f)
[![Testes](https://github.com/jjoaotex/PCP-Fluxo/actions/workflows/testes.yml/badge.svg)](https://github.com/jjoaotex/PCP-Fluxo/actions/workflows/testes.yml)

**O que produzir, quanto, em que dia e em qual mesa, e o que falta de material para isso acontecer?** Este sistema responde a essas perguntas para uma fábrica de embalagens para doces, do pedido do cliente até a caixa pronta.

Criei o sistema a partir da rotina de PCP de uma fábrica real. Neste estudo de caso ele roda na **FLUXO, uma empresa fictícia**: **clientes, pedidos, pessoas, metas, custos e nomes de produtos são inventados**.

**[Abrir a demonstração](https://jjoaotex.github.io/PCP-Fluxo/demo/)** · [Metodologia](docs/metodologia.md) · [Como foi feito](docs/como-foi-feito.md)

Por **[João Victor Oliveira Teixeira](https://www.linkedin.com/in/jo%C3%A3o-victor-oliveira-teixeira-786aa0258/)**

![Painel geral do sistema](docs/img/01-painel-geral.png)

## O problema

A programação da produção dependia de informações espalhadas: pedidos no ERP, quadro de produção em planilha, folhas impressas e contagens à mão. Para montar o dia era preciso juntar tudo de novo. O sistema reúne essas fontes e segue a ordem em que o PCP trabalha.

## A lógica do sistema

```mermaid
flowchart LR
  A[Pedidos e histórico] --> B[Previsão de demanda]
  B --> C[Plano de produção]
  C --> D[OP de montagem por mesa]
  D --> E[Necessidade de materiais]
  E --> F[OPs de pintura, destaque, corte e acetato]
  F --> G[Estoques do processo]
  G --> D
  D --> H[Leitura da produção]
  H --> I[Indicadores e metas]
  I --> C
```

| Etapa do PCP | Pergunta | Onde está |
|---|---|---|
| Demanda | Quanto vamos vender de cada produto? | Previsão de demanda, Vendas |
| Planejamento | O que produzir em cada semana, e cabe na capacidade? | Plano de produção, Plano mestre |
| Programação | Qual mesa faz o quê hoje? | Montar OP, Programação por setor |
| Materiais | Há papel, acetato e peças pintadas para isso? | Necessidades, Consumo de papel, Compras |
| Execução | O que já foi feito e o que atrasou? | Hub da produção, Leitura da produção |
| Pedidos | O que já dá para separar e faturar? | Quadro de pedidos, Faturamento |
| Controle | A mesa bateu a meta? A OP foi cumprida? | Indicadores, Auditoria das OPs, Metas |
| Custo | Quanto custa e por quanto vender? | Custos |

As contas de cada etapa estão na **[metodologia](docs/metodologia.md)**. O caminho até aqui, com as decisões e os erros, está em **[como foi feito](docs/como-foi-feito.md)**.

## As telas

### Ordens de produção
Cada OP mostra a mesa, o avanço e o atraso. Uma OP de montagem puxa as dos setores anteriores.

![Quadro das ordens de produção](docs/img/03-ordens-de-producao.png)

### Previsão de demanda
Quatro métodos são testados contra os últimos seis meses, e o de menor erro é escolhido.

![Previsão de demanda](docs/img/02-previsao.png)

### Indicadores
Produção comparada com a meta, por mesa e por dia.

![Indicadores de produção](docs/img/05-indicadores.png)

<details>
<summary>Mais telas: plano mestre, pedidos, custos, tema claro e celular</summary>

![Plano mestre](docs/img/06-plano-mestre.png)

![Quadro de pedidos](docs/img/04-quadro-de-pedidos.png)

![Custos](docs/img/07-custos.png)

![Vendas no tema claro](docs/img/08-tema-claro.png)

<img src="docs/img/09-celular.png" alt="Painel geral no celular" width="280">

</details>

## Como executar

Requer [Node.js](https://nodejs.org/) e internet, porque os gráficos e as fontes vêm de uma CDN. No Windows, dois cliques em `iniciar.bat`.

```bash
node servidor.mjs                  # abre em http://localhost:8799
node --test testes/*.test.mjs      # testes da fábrica fictícia
```

O que você gravar fica só no seu navegador e recomeça no dia seguinte.

## Como está organizado

| Arquivo | Papel |
|---|---|
| `demo/index.html` | Telas de demanda, vendas, estoque e plano de produção |
| `demo/central_ops.js` | Ordens de produção, estoques do processo, pedidos, pessoas e indicadores |
| `demo/custos.js`, `metas.js`, `solicitacoes.js`, `inventario.js` | Custos, cronometragem, solicitações e inventário |
| `demo/fabrica_ficticia.js` | Gera a fábrica inventada, com datas relativas a hoje |
| `testes/` | Confere se os dados gerados fecham entre si |
| `docs/` | Metodologia, história do projeto e fotos |

O código em `demo/` é gerado a partir do sistema original: nomes e parâmetros foram trocados e os comentários internos, retirados.

## O que ficou de fora

- Login, perfis de acesso e banco compartilhado. No sistema original eles rodam em Cloudflare Pages, com banco D1 (SQL).
- Leitura das planilhas exportadas do ERP, feita em PowerShell.
- Resultados da fábrica real. Os números das telas não representam nenhuma empresa.

## Meu papel

Defini o problema, as regras de negócio, os cálculos, as telas e as prioridades, e conferi os resultados na rotina da produção. **O código foi escrito com apoio de IA (Claude Code)**, dirigido por mim.

## Direitos

Projeto publicado para portfólio. O código pode ser lido e executado para avaliação; não há licença de uso, cópia ou redistribuição.

## Autor

**João Victor Oliveira Teixeira**, analista de PCP · [LinkedIn](https://www.linkedin.com/in/jo%C3%A3o-victor-oliveira-teixeira-786aa0258/) · [GitHub](https://github.com/jjoaotex)
