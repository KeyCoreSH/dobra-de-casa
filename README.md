# Dobra de Casa

[![Dobra de Casa · Notícias de família em papel](docs/imagens/familia.jpg)](https://keycoresh.github.io/dobra-de-casa/)

[**Abrir o guia interativo**](https://keycoresh.github.io/dobra-de-casa/) · [Simular a compra das impressoras](https://keycoresh.github.io/dobra-de-casa/#capitulo-04-b5) · [Baixar os materiais](https://keycoresh.github.io/dobra-de-casa/#inicio-b23)

Quanto custa transformar as notícias de uma família em uma revista mensal de 16 páginas e entregá-la em casa? Este estudo reúne 12 capítulos, nove painéis e 145 fontes. A pesquisa tem como referência o Recife em 26 de dezembro de 2026. O nome está em avaliação e os exemplos de famílias são fictícios.

## Explore o estudo

| Decisão | Capítulos |
| --- | --- |
| Quem compraria uma segunda edição? | [Mercado e concorrência](https://keycoresh.github.io/dobra-de-casa/#capitulo-01) · [Produto e marca](https://keycoresh.github.io/dobra-de-casa/#capitulo-02) · [Piloto de 90 dias](https://keycoresh.github.io/dobra-de-casa/#capitulo-09) |
| Como uma edição chega ao leitor? | [Jornada do pedido](https://keycoresh.github.io/dobra-de-casa/#capitulo-03) · [Frete e embalagem](https://keycoresh.github.io/dobra-de-casa/#capitulo-05) · [Produção e ativos](https://keycoresh.github.io/dobra-de-casa/#capitulo-11) |
| Quando comprar as máquinas? | [Impressoras e preços](https://keycoresh.github.io/dobra-de-casa/#capitulo-04) · [Infraestrutura](https://keycoresh.github.io/dobra-de-casa/#capitulo-06) · [Turnos e manutenção](https://keycoresh.github.io/dobra-de-casa/#capitulo-12) |
| Quanto reservar para o primeiro ano? | [Caixa e margem](https://keycoresh.github.io/dobra-de-casa/#capitulo-07) · [Cenários de 12 meses](https://keycoresh.github.io/dobra-de-casa/#inicio-b11) |
| O que falta validar? | [Formalização e privacidade](https://keycoresh.github.io/dobra-de-casa/#capitulo-08) · [Fontes e decisões](https://keycoresh.github.io/dobra-de-casa/#capitulo-10) |

O PDF do plano preserva o levantamento inicial. Para comparar lojas e montar o orçamento da produção, use o [capítulo atualizado de máquinas](https://keycoresh.github.io/dobra-de-casa/#capitulo-04). As projeções dependem das premissas escolhidas. Confirme preços, frete e disponibilidade com os fornecedores antes de investir.

## Usar no computador

O site estático fica em [docs](docs/). Com Python 3, rode estes comandos na raiz do projeto.

```sh
python3 validar.py docs
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abra a porta 8000 no navegador local. O primeiro comando confere as referências internas, a estrutura das páginas, os arquivos de produção e a integridade dos pacotes.

Os painéis usam dados de exemplo. O caderno e as marcações usam o armazenamento do navegador, compartilhado por páginas do mesmo domínio. Use apenas valores agregados ou fictícios e exporte o CSV para preservar uma cópia. Alterar as planilhas baixadas não atualiza os painéis.
