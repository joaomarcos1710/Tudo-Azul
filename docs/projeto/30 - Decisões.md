---
tags: [tudo-azul, decisoes]
---
# Decisões tomadas (e por quê)

| Decisão | Motivo |
|---|---|
| Pessoas financeiras da família ficam em `household_people`, separadas de `household_members`; cada linha pertence a um `household_id` e não representa login | Dependentes e pets podem receber classificação de despesas sem e-mail/conta; RLS e FK composta evitam exposição entre famílias |
| "Toda a família" é um escopo analítico especial, nunca uma pessoa cadastrada; despesa sem classificação é diferente de despesa compartilhada | Evitar registro fictício editável/excluível e preservar o significado dos dados; implementado com `person_id=NULL` e `is_shared_expense=true`, enquanto não classificada usa `false` |
| Dinheiro em centavos; front não soma relatório | Evitar erro de arredondamento e divergência entre telas |
| Migration aplicada nunca é editada | Histórico confiável; mudança vira migration nova |
| Banco em produção só por workflow manual (simular → aplicar) | Ninguém mexe no banco real por acidente |
| Merge só com "pode" e trava de commit | Controle do dono; evita merge de código diferente do testado |
| Tailwind 4 em PR separado, com revisão visual | Mudança grande de estilo; não misturar com correção |
| Compra no cartão conta na **data de fechamento**; pagar fatura não é despesa | Evita dupla contagem; bate com a fatura |
| Conta nunca é apagada, só desativada | Preservar histórico e conferência |
| Versão `AAAA.E` | Saber qual edição está rodando; recomeça a cada ano |
| Limite de membros por família (1–10, padrão 2) | Base para planos pagos: 1, 3 e 5–10 já cabem |
| Ocultar valores é só máscara na tela; campos usam função própria | Não correr risco de gravar valor errado |
| Sem Open Finance / IA / app nativo / IR | Foco nos 3 critérios do corte |
| Alerta de vencimento: card "Vencidos" no app; push só se necessário | Custo alto (iPhone exige app instalado e servidor de envio) |
| Importar do Organizze só com CSV de exemplo inventado | Nunca expor dados reais |
| Inspiração de outros apps: só estrutura de ideias | Não copiar marca, texto, tela ou código |
| Documentação do projeto vive no repositório (`docs/projeto/`), atualizada a cada PR; Obsidian é opcional | A máquina de trabalho é temporária; o repositório é o que persiste e tem histórico |
| Períodos financeiros: mês-calendário continua o padrão; ciclo com dia de início 1–31 (ajusta ao último dia do mês curto), nomeado pelo mês em que começa | Quem recebe fora do dia 1 enxerga o mês dele; sem configuração nada muda |
| Período personalizado: no máximo 366 dias contando os dois extremos; datas de 01/01/2000 a 01/01/2100, a mesma faixa (inclusiva) do banco; fora dela, erro explícito, nunca corte | Cabe nos gráficos do banco (`daily_expenses` aceita até 367 inclusivos) sem resultado vazio silencioso |
| Orçamento e projeção continuam mensais; saldo não depende de período; cartão segue as próprias regras | Não misturar intervalos nem mudar regra financeira para totais "parecerem" iguais |
| Ciclo é preferência da família (só o dono altera); sem preferência individual nesta fase | Casais com datas de recebimento diferentes ficam como limitação conhecida |
| Design system: o artefato "Tudo Azul" (claude.ai) é a referência visual, revisado em 28/10/2026 para a identidade de 24/10 (marinho #0B1F46, celeste só na logo) | Uma fonte só para cor, tipo, componentes e regras visuais; o app continua sendo a implementação de verdade |
| Contorno de campo (input/select) em slate-500, não slate-300 | slate-300 dá 1,48:1 sobre branco; controle precisa de 3:1 (WCAG 1.4.11). slate-400 também falha (2,56:1) |
| Painel sem padding é `Card semPadding`, nunca `className="p-0"`; título de mês via `primeiraMaiuscula`, nunca a classe `capitalize` | `p-5 p-0` juntos: o p-5 vence no CSS e a lista ganhava padding dobrado. `capitalize` escreve "Outubro De 2026". Os dois têm teste-trava |
| Toda tela abre com `CabecalhoPagina` (título, descrição de uma linha, ações à direita); em Cartões a ação principal muda com a fatura: "Pagar fatura" se há fatura a pagar, senão "Nova compra" | Mesma estrutura em todas as telas reduz o "onde fica o botão?"; a ação mais provável do momento fica em azul e as demais viram secundárias |
| Ícone e cor de categoria: o app **sugere pelo nome** (calculado na tela, nada gravado); só a escolha da pessoa vai para `icon`/`color`; subcategoria herda da principal; "Sem categoria" é sempre etiqueta cinza | Escolher à mão categoria por categoria fica pela metade; calcular na tela dispensa migration de dados e já cobre categorias futuras. Decidido pelo dono em 28/10/2026 (opção A) |
| Paleta de categoria com **5 cores** (ciano, azul, violeta, rosa e grafite), sem vermelho, verde e âmbar; a cor fica só no círculo do ícone, nunca no valor | Vermelho/verde/âmbar já significam despesa/receita/planejado. Sem eles, só 4 cores ficam distinguíveis entre si no verificador de paleta (a proposta de 8 não passou); para daltônicos azul e violeta ainda se aproximam, por isso ícone e nome sempre acompanham a cor |
| Valor do dia na grade do Calendário será o **resultado do dia** (entrou − saiu), não o saldo das contas | É o que o dono pediu (28/10/2026) e bate com a lista do dia; o saldo no fim do dia é mais pesado no banco e mais fácil de confundir com o saldo das contas. Ainda não implementado |
| Recorrência com frequência: semanal, quinzenal (14 dias, não "duas vezes por mês"), mensal, bimestral, trimestral, semestral, anual e personalizada (a cada 1–4 semanas ou 1–12 meses); sem "a cada X dias" | Cobre PLR/APIP (semestral/anual), salário semanal e contas trimestrais. "Duas vezes por mês" (dias 5 e 20) = duas regras mensais. Dias soltos não têm caso de uso e não acompanham meses de tamanhos diferentes |
| Frequência, dia e início da recorrência não mudam depois de criados; para mudar, encerrar e criar outra | A proteção contra duplicação é o par (regra, data da ocorrência): a série precisa ser sempre a mesma |
| Recorrência com frequência nova e início no passado gera só a partir do dia do cadastro; a mensal continua gerando desde o início | Uma semanal antiga criaria dezenas de planejados atrasados de uma vez; a mensal fica como sempre foi. As três decisões de frequência (opções, imutabilidade, início no passado) foram confirmadas pelo dono em 28/10/2026 |
| Reajustar uma recorrência preserva, campo a campo, o que foi corrigido à mão nos planejados futuros (valor, descrição, categoria) | A conta chega com valor diferente e é corrigida no mês; o reajuste da regra não pode desfazer isso. Sem coluna nova: compara com o valor anterior da regra (migration 015) |
| Menu "Mais" do celular com cartões de atalho (2 colunas, não carrossel) e uma frase em cada tela; sem duplicar telas | Formato escolhido pelo dono em 28/10/2026 (opção A, inspirado no menu de outro app). Carrossel esconde os itens da direita em 320 px; a frase reaproveita o texto de cada cabeçalho. Cartões só para as 4 telas que não ficam na barra de baixo e são as mais usadas |
| Formulário de lançamento em linhas com **controles nativos** (select e data do próprio celular), não folhas próprias por campo | No iPhone o select nativo já abre a roda de opções e o calendário; é acessível e não precisa de código de folha. O valor fica grande no topo, com sinal e cor do tipo; o botão diz a ação. Pedido do dono em 28/10/2026 a partir do formulário de outro app |
| "Conta principal" = **última conta/cartão usados neste aparelho** (guardado no navegador), não uma coluna no banco | Resolve o caso comum sem migration; vale por aparelho. Se a conta lembrada for desativada, volta para a primeira ativa |
| Selo do banco **reconhecido pelo nome da conta** (sigla + cor de referência), nada gravado; logo oficial fica de fora (**superado em 29/10/2026** pelo banco gravado e pelos logos: ver as duas linhas abaixo) | Logo é marca de terceiro e exige arquivo licenciado; reconhecer pelo nome dispensa migration. Limite: o nome precisa citar o banco ("Conta corrente Caixa Econômica" funciona, "Poupança da família" não). Trocar por escolha gravada exigiria coluna nova + migration |
| Subcategoria é ordenada **sob a principal** nos seletores (helper `opcoesDeCategoria`) e nomeada "Principal › Filha" nas listas (`nomesCompletos`) | A ordem alfabética solta do banco (`order('name')`) misturava a filha com outras principais. Só front: o banco não muda |
| Logos de banco ficam em `src/assets/bancos/<chave>.svg` e o app usa o arquivo se existir, senão a sigla colorida | O dono tem muitos bancos; assim ele só joga arquivos baixados da página oficial de cada banco, sem mexer em código nem esperar PR. Arquivos de repositórios de terceiros não entram (sem licença) |
| Logos de banco vindos de `rzmt/logos-bancos-br` (publicados pelos próprios bancos no Open Finance Brasil), só como uso nominativo; Next, Original e Will ficam com a sigla | O repositório declara que o código é MIT mas os logos continuam marcas dos bancos; aqui eles só identificam a instituição ao lado do nome da conta. Origem e ISPB de cada arquivo em `src/assets/bancos/ORIGEM.md`. Logo errado ou pedido de remoção do banco: apagar o arquivo, o app volta à sigla |
| Banco da conta, emissor e bandeira do cartão **gravados** (migration 017), com o nome só como plano B | O nome falha em "Cartão principal" e "Poupança da família" (exemplo do dono, 29/10/2026). Conta e cartão ficam como estão até a pessoa escolher; nada de dinheiro muda. Fora da exportação completa de propósito: é só aparência |
| Finalizar um recorrente = **excluir** (migration 018), sem estado "Encerrado" na tela | Pedido do dono (29/10/2026): não quer arquivo de encerrados. Planejados de hoje em diante vão para a lixeira (restauráveis); pagos, vencidos não pagos e compras de cartão já geradas ficam, sem a marca de recorrente. Efeito colateral aceito: o histórico perde o vínculo com a regra |
| Cartão e conta: **arquivar** (reversível, seção "Arquivados") e **excluir só o que nunca teve movimento** (migration 020); mesma regra para investimentos no futuro | Pedido do dono (30/10/2026): cartão criado não tinha onde excluir nem arquivar. Excluir com histórico apagaria o rastro do dinheiro; arquivar guarda. Dívida arquivada continua em `debt_balances`, então nada some dos totais. Limite conhecido: o banco não recusa lançamento numa dívida arquivada, só a tela não a oferece. |
| Nome do cartão editável (`debt_rename`, migration 021); a recusa de exclusão conta o que existe | Pedido do dono (30/10/2026): não dava para corrigir nome errado, e o "Excluir" recusava um cartão que ele achava sem movimento sem dizer o porquê. Exclusão continua só para o que nunca teve linha nenhuma em fatura, parcela, movimento ou recorrente (inclusive anulados e cancelados), porque o rastro do dinheiro não se apaga. |
| Recorrente em conta: sem data final gera 12 meses; com data final gera até ela (teto 360 meses, semanal 24) (migration 022) | Pedido do dono (30/10/2026): empréstimos de até 120 meses e financiamento de 360 não apareciam além de 2 meses. 360 meses para todo recorrente criaria milhares de linhas inúteis (salário, aluguel). Tela própria de Empréstimos e Financiamentos fica para depois, por decisão do dono. |
| Total das faturas do mês: por **vencimento**, somado no banco (`card_invoices_month`, migration 023), não no front | Pedido do dono (30/10/2026), igual ao "Faturas de Novembro" do Organizze. A regra do projeto proíbe somar dinheiro de relatório no front. O mês de vencimento mostra o que sai do bolso no mês; a tela de Cartões continua rotulando faturas pelo mês do fechamento. |
| Saldo projetado "efetuados + planejados": a fatura do cartão **desconta da conta pagadora no dia do vencimento**, como se já estivesse paga | Decisão do dono (30/10/2026). Por isso o cartão passa a guardar a conta que o paga (`debts.pay_account_id`, migration 024). Cartão sem conta de pagamento só entra no saldo **total**, nunca no saldo por conta. |
| Versão do app = **ano + número da PR** (`2026.98`), em toda PR, em vez da edição (`2026.5`) | Pedido do dono (30/10/2026): mais simples, ninguém precisa decidir quando "fecha uma edição", e a versão de qualquer tela leva direto à PR no GitHub. Quando o ano mudar, vira `2027.xx` e o número da PR segue a sequência. A regra está em `docs/VERSOES.md` e no `CLAUDE.md`. |

| Investimentos terão modelo híbrido: operações manuais como base e cotações automáticas somente quando houver fonte confiável | O módulo precisa funcionar sem integração bancária e nunca inventar valor quando a cotação falhar. |
| Dívidas terão módulo funcional novo, mas o motor `debts`/`debt_events` existente continua como fonte única do saldo | Evitar duplicidade com cartões, pagamentos, amortizações e histórico append-only. |
| Imóveis, veículos e outros bens entram no patrimônio, com avaliações datadas e titularidade/participação | O consolidado deve considerar apenas a fração econômica pertencente à família. |
| Patrimônio será multimoeda, preservando valor original e cotação aplicada; moeda inicial de consolidação BRL e cobertura inicial BRL/USD/EUR | Impedir soma de moedas diferentes e permitir investimentos e bens no exterior sem reescrever lançamentos históricos. |


| Multimoeda em fases (decisão do dono, 04/11/2026): F1 moeda na conta e saldos separados por moeda; F2 receita/despesa em moeda estrangeira e relatórios por moeda; F3 transferência entre moedas (`destination_amount`); F4 cotações PTAX e total convertido; F5 relançar a Nomad pelo extrato. Na F1, conta estrangeira não aceita movimento (bloqueio provisório) e a moeda só se escolhe na criação | Liberar aos poucos, sem nunca somar moedas sem conversão: cada fase muda um pedaço do banco e tem teste próprio. A moeda não muda depois de haver movimento pelo mesmo motivo do ativo de investimento (o histórico já está nela) |
| Multimoeda F2 (escopo autorizado pelo dono, 04/11/2026): conta estrangeira aceita receita, despesa e transferência **na mesma moeda**; relatórios em reais ignoram as contas estrangeiras; o resultado pago de cada outra moeda aparece à parte (`period_summary_by_currency`); orçamento só em reais; cartão, dívida e provento seguem só em reais | Nunca somar moedas sem conversão: um relatório em reais com dólares dentro estaria errado. Transferência entre moedas precisa de dois valores (F3). Orçamento em reais evita limite de categoria misturando moedas |
| Cotação: **PTAX de compra**; **IOF** é lançado separado, como despesa; relatórios antigos **podem mudar** com a multimoeda (decisão do dono, 04/11/2026) | O dono prefere a cotação oficial e simples; IOF como despesa deixa o custo do câmbio visível no mês; aceitar que relatórios passados mudem evita manter duas regras de cálculo |
| Nomad: relançar a partir de **01/01/2026 pelo extrato** (F5); o passado anterior fica em reais; as contas da corretora entram numa segunda rodada; a conta "Nomad Real" continua em BRL (decisão do dono, 04/11/2026) | Recomeçar do extrato evita converter lançamentos antigos que já estão em reais; a corretora tem outro formato e fica para depois |
| A fundação multimoeda deve preceder qualquer conta estrangeira; a fase 1 adiciona catálogo, moeda de consolidação e consulta cambial, mas não habilita moedas estrangeiras nas contas | As RPCs atuais de saldo, projeção, orçamento e relatórios ainda agregam valores em um total único. Só liberar moedas estrangeiras depois de substituí-las por agregações segregadas e conversão explícita no banco. |
| O workflow de produção instala a CLI do Supabase na linha **2.x** (`setup-cli@v3`) e diz o alvo explicitamente (`--linked`); registra a versão no log | Em 02/11/2026 a simulação falhou antes de simular: com `version: latest`, a CLI nova passou a tratar o banco local como padrão e recusou `migration list --password`. A CLI já avisava disso em execuções anteriores. Fixar a linha e explicitar o alvo evita que uma versão nova derrube a entrega ao banco sem aviso. |
| O grupo 50-30-20 é escolhido pela pessoa, categoria a categoria; o app apenas sugere pelo nome e nenhuma categoria existente é classificada em massa (sem backfill). A % usa como base a renda paga do período (regular + eventual) | Classificar por suposição distorceria o relatório sem a pessoa perceber (AGENTS.md §3). Renda eventual entra porque o dinheiro dela também é gasto no mês; revisar se distorcer |
| No Entradas x Saídas, o filtro por conta deixa de fora compras/estornos de cartão e parcelas a vencer, e o filtro por membro deixa de fora as parcelas a vencer; a tela avisa. A semana vai de segunda a domingo. No mensal a tela mostra 12 meses | Cobrança de cartão e parcela não têm conta (e parcela não tem autor): atribuir uma conta por suposição mudaria o relatório sem a pessoa ver. Limites 366 dias (diário) e 10 anos (demais) protegem o banco |
| Macroclasse de investimento é derivada da classe do ativo (sem coluna nova); fundo e "outros" ficam num terceiro grupo; subclasse é texto livre opcional, escolhido pela pessoa, sem preenchimento automático dos ativos existentes | O protótipo tinha macroclasse (fixa/variável) e subclasse como campos soltos. Uma coluna de macroclasse ao lado de `asset_class` poderia divergir dela; e um fundo pode ser de renda fixa ou variável, o que o app não sabe. Dois grupos forçados esconderiam essa dúvida |
| Provento de investimento entra como RECEITA na conta, pelo valor LÍQUIDO (o que caiu na conta); o app não calcula nem registra imposto. O vínculo ativo × lançamento não tem valor próprio. Só ativos em BRL nesta fase | Decisão do dono (02/11/2026). Com o dinheiro só em `transactions`, saldo, extrato, calendário e relatórios já enxergam o provento sem somar duas vezes. JCP tem IR retido na fonte, então o líquido é o que bate com o extrato. As contas ainda são só em reais, então provento de ativo em USD/EUR seria lançado na moeda errada |
| Trocar a categoria de um recorrente vale para todas as ocorrências (pagas, passadas, na lixeira e parcelas de cartão), exceto as que já tinham outra categoria (escolhida à mão). Valor e descrição continuam só nos planejados de hoje em diante | Decisão do dono (02/11/2026). A categoria não mexe em saldo nem em conciliação; a regra "acompanha se for igual à antiga da regra" já era a da migration 015 e evita sobrescrever escolhas individuais. Limite: editar uma ocorrência para a mesma categoria da regra não deixa rastro |
| Simulador de quitação (Snowball/Avalanche) removido da tela de Dívidas; os parâmetros contratuais (taxa e pagamento mínimo) continuam | Pedido do dono (03/11/2026): difícil de ter e não é prioridade agora. Os parâmetros são dado do contrato e ficam. Pode voltar mais tarde com cálculo no banco |
| ~~Extrato mostra só a categoria na linha (sem banco/conta); transferência mostra de qual conta para qual | Pedido do dono (03/11/2026). Custo: o extrato não mostra a conta de cada lançamento; o filtro por conta continua |
| **Revogada em 16/11/2026 (dono):** a linha de despesa e receita volta a mostrar a conta, logo depois da categoria (handoff de Lançamentos "Extrato e Gastos", item a). A transferência continua com "origem → destino" | O design novo pede a conta em cada linha; a decisão de 03/11 está riscada acima |
| Dívidas (empréstimo/financiamento) ganham Renomear reaproveitando `debt_rename` | O erro de grafia relatado ("Financiamenyo") era um nome digitado pelo dono, e a tela não permitia corrigir. Sem migration. Arquivar e excluir ficam para depois, com as regras de saldo e histórico já usadas nos cartões |
| Ativo de investimento: excluir só sem histórico, arquivar o resto (e só sem posição aberta); a moeda do ativo não muda; o ativo zerado fica visível como "Sem posição" e pode ser arquivado | Mesma regra de cartões e contas (migration 020), confirmada pelo dono em 03/11/2026. A moeda não muda porque operações, avaliações e proventos já estão nela. O ativo zerado sumia das posições mas seguia nos cadastrados sem explicação |

## 03/11/2026 — Investimento de liquidez é conta
O dono trata cada investimento de liquidez (CDB, caixinha) como uma conta com saldo para uso (ou não). Decisão: contas passam a ter o tipo **Investimento**, ao lado de corrente e poupança; aplicação e resgate são **transferências** entre contas (não despesa), o rendimento é receita. Motivo: aparece no extrato da conta e no saldo consolidado, pode ser editado e excluído como qualquer lançamento, e não distorce orçamento nem relatórios de despesa. A tela de Investimentos fica para o que tem cota e cotação (FII, ações).

## 03/11/2026 — Conferência fora do Início
O dono pediu para tirar "Conferir" e "Nunca conferida com o extrato" do card Contas do Início: não vê necessidade no dia a dia. A conferência com o extrato continua na tela de Contas (botão Conferir em cada conta), para quando ele quiser bater o saldo.

## 03/11/2026 — Desempenho: só o que foi medido
O dono trouxe uma lista genérica de 31 itens de desempenho. Medição em produção: Brotli e CDN já ativos (Vercel); arquivos do app com `max-age=0` (baixados a cada abertura) e um JS único de 532 kB. Decisão: fazer o que o app sente de verdade (cache do navegador, JS por tela; depois fonte hospedada e skeletons) e **não** fazer o que não se aplica a um app de uma família, sem servidor próprio nem IA: Redis, fila, OpenTelemetry, SSR, várias instâncias, streaming de IA, WebP/AVIF (as imagens são SVG). Motivo: cada peça a mais é custo e risco sem ganho para quem usa.

## 03/11/2026 — Sentry para ver erros reais, sem dado financeiro
Sem monitoramento, um erro no celular do dono passa despercebido. Decisão: Sentry no app, só em produção e só se `VITE_SENTRY_DSN` estiver no Vercel. Por ser app de finanças: `dataCollection` todo desligado (no SDK 11 o padrão coleta cabeçalhos, cookies, query e **corpo** das requisições), sem Replay, sem console, URLs sem query, valores em R$ e e-mails trocados por marcadores antes do envio, e nenhum cabeçalho de rastreio para o Supabase. O SDK é carregado depois da página, num arquivo à parte (54 kB comprimidos), para não desfazer o ganho do #133. Medição de velocidade real em 20% das visitas.

## 03/11/2026 — Parcela de empréstimo/financiamento é despesa do mês
O dono notou que a parcela do imóvel não aparecia em Relatórios nem na exportação: a regra antiga (pensada para o cartão) não contava pagamento de dívida como despesa, e em empréstimo só os juros apareciam. Decisão do dono: **despesa do mês em que é paga**, com o principal numa **categoria escolhida em cada dívida** (vinda da aba Categorias). Motivo: no orçamento da família a parcela é gasto do mês, como um aluguel (assim fazem Organizze e Mobills). Exceções: consignado não conta (o salário já entra líquido); dinheiro recebido do empréstimo não é receita; cartão não muda. Custo aceito: em mês com amortização, o resultado do mês deixa de bater com a variação do patrimônio pelo principal pago.

## 03/11/2026 — Cabeçalho do Início no estilo do Organizze
Ideia do dono a partir de um print do Organizze. Decisão: saudação com até dois nomes, **Receita mensal** e **Despesa mensal** (os mesmos números do banco que já estavam nos cards; nada é somado no front) e os atalhos **Despesa, Receita, Transferência e Compra no cartão**. O nome do app continua "Receita", não "Entrada". O botão "Importar" do Organizze ficou de fora porque o app ainda não importa extrato, e um botão que não faz nada só engana. O bloco antigo de ações rápidas saiu para não repetir os atalhos. O cabeçalho é um componente (`components/ui/CabecalhoInicio.tsx`), porque a regra das telas é não escrever o próprio `<h1>`.

## 04/11/2026 — Início sem número repetido e com "posso gastar?"
O dono apontou números duplicados (receita e despesa no cabeçalho e nos cards; disponível no Patrimônio e no Saldo). Também trouxe uma proposta do Google AI Studio. Decisão: cada número aparece uma vez; receita e despesa ficam só no cabeçalho, com o que ainda vai entrar e sair; o Patrimônio no Início mostra só Bens e Dívida; o saldo vira **Saldo hoje e previsto no fim do mês**, o mesmo cálculo do banco que o Calendário usa. Da proposta, entraram o saldo previsto, o "a receber/a pagar" e os orçamentos no Início. Ficaram de fora: o total que soma dólar, euro e investimentos convertidos (o app não converte câmbio e investimento fica à parte para não contar duas vezes), o banner de relatórios e a página longa. Os vencidos sobem para logo depois do cabeçalho, porque pedem ação.

## 04/11/2026 — Evolução do patrimônio sem tabela de "fotos" diárias
Ao analisar o projeto personal-financial-dashboard (Plaid + Coinbase, só saldos), a ideia aproveitada foi o histórico. Lá, ele guarda uma "foto" do saldo por dia. Aqui não precisa: o banco já calcula patrimônio, saldo, dívida e bens em qualquer data (`net_worth_with_assets(p_as_of)`), então a série é só essa função no fim de cada mês, sem tabela nova nem migration. Patrimônio e saldo ficam em **dois gráficos**, porque têm escalas muito diferentes (centenas de mil × milhares) e num eixo só o saldo ficaria uma linha reta. O eixo segue a faixa dos valores, sem começar no zero, para a variação aparecer. Ficou de fora a ligação com o banco (Plaid praticamente não cobre o Brasil; o equivalente aqui é o Open Finance, um projeto à parte).

## 04/11/2026 — Aviso diário por e-mail, com valores escondidos
Muda a decisão antiga ("push só se necessário"): o dono quer o aviso. Canal: **e-mail** (mais simples e confiável; notificação no celular fica para depois, Telegram não serve porque o dono não usa). **Esconder valores ligado por padrão** (e-mail e tela de bloqueio podem ser vistos por outros). Acesso do servidor: em vez de copiar as regras (duas fontes) ou dividir ~5 funções em duas (inclui a regra das faturas, com risco), `private.is_member` aceita a **service_role**, que só existe nos Secrets da Edge Function e já ignora a RLS: não dá poder novo a ninguém e mantém uma fonte só. Sem nada vencido nem vencendo, o e-mail não sai.

## 04/11/2026 — Lançamento fixo no painel cria a regra, não um lançamento pago
No Organizze, "Lançamento fixo" fica dentro do painel de lançamento. Aqui também, mas ele cria a **regra de recorrente** (a mesma da tela Recorrentes) e as ocorrências entram **planejadas**, inclusive a primeira; quem já pagou marca como pago. Motivo: criar um lançamento pago e mais a regra arriscaria duplicar a primeira ocorrência. Períodos: semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual (o banco já aceitava). Ficam para a próxima PR, com migration: o período em **dias** (pedido do dono) e o **lançamento parcelado** fora do cartão (N parcelas com o valor dividido em centavos exatos, a sobra na primeira).

## 04/11/2026 — Exceção da chave do servidor só para leitura
A auditoria apontou que a exceção da 047 valia para funções que gravam. Decisão: a `is_member` só aceita a service_role com uma marca ligada pela função de leitura do aviso (`daily_digest_service`), durante a chamada. Assim o aviso continua usando as mesmas funções do app, e nenhuma função que grava fica aberta à chave do servidor.

## 04/11/2026 — Reembolso no cartão conta como receita
Pergunta ao dono: reembolso de uma despesa sua (plano de saúde, empresa) deve abater a despesa ou contar como receita? Escolha do dono: **receita** (opção A), mesmo inflando receita e despesa do mês. Vale para o crédito avulso no cartão (próxima PR). Implementado na migration 052: o mês da receita é o do **fechamento da fatura** em que o crédito entra (o mesmo critério da despesa do cartão), para receita e despesa da fatura caírem juntas; o estorno ligado a uma compra continua abatendo a despesa.

## 04/11/2026 — Crédito no cartão: planejado até fechar e limite na hora
Duas perguntas da revisão da migration 052, respondidas pelo dono: (1) o crédito numa fatura que ainda não fechou é **receita planejada** e vira **recebida** no fechamento, igual às compras, que são compromisso até fechar; (2) o **limite** do cartão volta **na data do crédito**, como o banco faz, sem esperar o fechamento. Junto com a revisão: a fatura escolhida vai no máximo 3 faturas depois da aberta (como na compra, migration 051); a trava do início do cartão vale pela data do fechamento (como na 051); chave de repetição de um crédito anulado ou de outro movimento é recusada; cartão com crédito numa fatura aberta não arquiva.

## 04/11/2026 — Excluir ativo com histórico
O dono pediu para tirar a trava. Decisão: a trava do botão comum fica (um toque errado apagaria meses de histórico); quando o ativo tem histórico, o app pede o **nome exato** e então apaga tudo (migration 050). Proventos: a receita na conta fica, porque o dinheiro entrou de verdade.

## 04/11/2026 — Categoria: desativar vira excluir e migrar
Pedido do dono: em vez de desativar, **excluir a categoria e passar os lançamentos, recorrentes e orçamentos para outra categoria escolhida**. Fica para a próxima PR.

## 04/11/2026 — Fatura escolhida e início do cartão
O dono pediu para "desproteger" a data de referência e escolher a fatura (até 3 antes e 3 depois). Decisão: a trava continua contra contar duas vezes, mas agora olha a **data de fechamento da fatura** (o que fecha até o início já está no saldo de referência); para lançar o passado, o início do cartão **recua** por uma função própria. Motivo: o Organizze às vezes põe a compra noutra fatura que a calculada pelo dia de fechamento (218 casos no histórico).

## 04/11/2026 — Ponytail: só as ideias, sem instalar
O dono mandou o link do Ponytail (plugin de agentes de código, licença MIT). Decisão: **não instalar** (traz hooks que rodam na máquina, de autor desconhecido, e os números de ganho são do próprio autor); trazer para o `CLAUDE.md` só quatro regras que somam ao que já temos.

## 04/11/2026 — Sem preview da Vercel nos branches do Claude
O plano gratuito da Vercel permite 100 deploys por dia, e cada push gerava um preview; o limite estourou em 04/11. Decisão do dono: `vercel.json` desliga o deploy automático dos branches `claude/**`. O `main` (produção) continua publicando sozinho; quem testa as PRs é o CI.

## 04/11/2026 — Importação do histórico do Organizze: como entra
- **Parcelas na fatura em que o Organizze cobrou** (opção A), não pela data calculada: assim as faturas fechadas batem com o que foi pago, inclusive quando parcelas foram antecipadas. Efeito: compras com antecipação aparecem divididas em trechos, com outro número de parcelas.
- **"Pagamento Adiantado"** com saída de mesmo valor e data na conta entra como **pagamento adiantado do cartão**, não como receita + despesa (senão os dois lados do relatório ficam inflados).
- **Empréstimo da Funcef** vai para Dívidas (com saldo devedor), não como regra recorrente.
- Recorrentes: seguro residencial não renovado (não cria); seguro de vida encerrado; Light fixa como estimativa; barbearia é gasto do mês sem dia certo (não vira regra).
- Antes de gravar: índice novo (053), porque o histórico deixava o fechamento da fatura acima do limite de 8 s.
- Academia de 191,00 no cartão entra como **reembolso** (crédito), por decisão do dono.

## 04/11/2026 — Depois da revisão do Manus
- **Conferência de saldo** continua em Contas (o dono mantém; a revisão sugeria tirar). *Revista no mesmo dia: ver "Conferência com o extrato sai da experiência" abaixo.*
- **Filtros de Lançamentos** seguem na ordem Conta → Tipo → Categoria (o dono não pediu outra ordem).
- **"De quem é o gasto"** (botão para separar o que é do João, da Mariane e dos animais): ideia guardada, não fazer agora. Categorias e subcategorias já cobrem a maior parte; um campo novo mexe em todos os relatórios.
- **Zerar tudo apaga investimentos, bens e a agenda dos contratos** (migration 054, #158): são dados financeiros da família, como contas e dívidas; deixá-los fazia o patrimônio continuar aparecendo depois de "zerar tudo". **Fica** a configuração do aviso diário (preferência de cada pessoa, não dado financeiro).
- **Exportação completa com investimentos e bens em 2 arquivos** (um de investimentos com ativo, operações, avaliações e proventos; um de bens com avaliações), coluna "Registro" dizendo o tipo da linha: o menor desenho que cobre tudo sem multiplicar downloads. Taxas, proventos e avaliações de bens vão em centavos (`centavos`); quantidade e preço unitário do investimento vão como o banco grava (até 12 e 10 casas), porque arredondar para centavos perderia informação. Operações anuladas entram, marcadas "Anulada".

## 04/11/2026 — Conferência com o extrato sai da experiência (#159)
- **Decisão do dono:** "Eu hoje entendo que essa função é desnecessária. Não vejo motivo pra continuar com ela." Sai do app a tela Conferir (`/contas/:id/conferir`), o botão "Conferir" em Contas, o rótulo "Contas e conferência" no menu (vira **Contas**) e os textos que falavam em conferir com o extrato.
- **Motivo:** o dono não usa (em produção, 0 conferências e 0 lançamentos travados por conferência) e o relatório de experiência apontou a conferência como obrigação extra.
- **Banco fica como está, dormente, sem migration:** tabela `account_reconciliations`, coluna `reconciliation_id`, `reconcile_account`, `reconciliation_undo` e as travas de período continuam no banco e nos testes pgTAP. Sem conferência nova, as travas nunca disparam. Apagar isso é uma migration futura (ver [[40 - Pendências e próximos passos]]), se a decisão se mantiver.
- **Exportação completa:** o arquivo 2 (movimentos por conta) perde a coluna **"Conferido"**, que só fazia sentido com a função; `account_movements` continua devolvendo `reconciled` e o app ignora.
- **Zerar tudo:** a contagem de conferências continua vindo do banco, mas só aparece ("conferências antigas") se sobrou alguma; com 0, a tela não fala mais em conferência.
- **O que se perde:** a trava de períodos conferidos (editar ou excluir lançamento antigo volta a mudar saldos já batidos com o banco, sem aviso) e o diagnóstico de divergência com o extrato (saldo do app × extrato numa data, com a lista de movimentos). Para bater saldo à mão, a exportação completa (movimentos por conta) continua.

## Avisos no topo do Início (05/11/2026, #162)
Pedido e "pode" do dono, a partir dos cartões de aviso do Organizze.
- **Função nova (`home_alerts`, migration 057) em vez de mudar o `daily_digest`:** o aviso diário só olha vencidos e o dia, soma só as saídas e não traz o cartão da fatura; mudar o retorno dele quebraria a Edge Function do e-mail. A regra dos planejados é a mesma dele (lançamentos planejados de contas em reais e parcelas de dívida), e a fatura reaproveita `card_invoices_due` (fonte `card_months`, a mesma da tela de Cartões).
- **Fatura pelo que falta pagar** (`remaining`), como o aviso diário: uma fatura já paga em parte avisa só o saldo; paga inteira, some.
- **Janela de 7 dias inclusive** (de hoje até hoje + 7). **Vencidos separados em "a pagar" e "a receber"**: um total misturando entrada e saída não diz nada. Transferência planejada não entra nos avisos (não é a pagar nem a receber) e continua no card de Vencidos, que fica como estava (o aviso de vencidos leva até ele).
- **Só contas em reais** (regra da multimoeda F1/F2); conta em outra moeda fica para quando o Início tiver bloco por moeda.
- **Minhas contas só com saldo** (pedido do dono): conta ativa com saldo zero sai do bloco do Início; a lista completa fica na aba Contas ("Ver todas as contas"). Conta que ainda não abriu (sem saldo) continua aparecendo, com a data de abertura.

## 05/11/2026 — Cartões: destaque é a fatura atual e ações secundárias no menu "Mais opções" (#163)
- **Pedido do dono:** ver "Fatura a pagar R$ 0,00" em destaque parecia errado (no Organizze o destaque é "Fatura atual (Venc. 28/11) R$ X") e havia botões demais em cada cartão.
- **Destaque:** com fatura fechada e não paga, ela é o destaque ("Fatura fechada a pagar (vence dd/mm)") e a atual fica embaixo, menor; sem fechada, o destaque é a **fatura atual** (a aberta que fecha primeiro), com "aberta — fecha dia N"; sem nada, "Sem fatura em aberto". Os valores são os mesmos de antes, vindos do banco (dívida de `debt_balances`; total da aberta de `card_months`); a tela só escolhe a linha, não soma.
- **Botões:** visíveis só Nova compra, Pagar fatura e Ver faturas; as outras 8 ações vão para o menu "⋯ Mais opções" (Excluir por último, separado, em vermelho). Mantida a regra de qual botão é o principal (Pagar fatura com fatura fechada; Nova compra sem ela) e a regra do pagamento sugerido.
- **Texto do crédito antecipado:** o parágrafo fixo "Não há fatura fechada… vira crédito no cartão" saiu do cartão; a explicação aparece no painel "Pagar fatura" sempre que não há fatura fechada, antes de digitar o valor.
- **Menu novo `MenuAcoes`** (`src/components/ui/MenuAcoes.tsx`), no mesmo jeito do menu "+ Lançamento" (que era local de Lançamentos); unificar os dois fica como pendência.

## Lançamentos: fatura do cartão agrupada no vencimento (05/11/2026, #164)
Pedido do dono: "Nos lançamentos, ao invés do dia 28 ter a soma do cartão, você fez todos os lançamentos do cartão no extrato. Apesar de nos gastos do mês ter que entrar os do cartão, seria melhor no dia do vencimento do cartão ter a soma total."
- **Na lista, uma linha por fatura no dia do vencimento**, com o total do banco (`card_months`, a mesma fonte da tela Cartões) e "Ver compras" para abrir as parcelas (`card_items`). Motivo: pedido do dono, igual ao Organizze; o extrato do mês fica com o que vence, sem dezenas de linhas do cartão.
- **Totais e relatórios não mudam:** a compra no cartão continua sendo despesa no mês do **fechamento** da fatura (`period_summary`, [[20 - Regras do dinheiro]]). Só a apresentação da lista mudou. Efeito conhecido: fatura que fecha em outubro e vence em novembro conta nas despesas de outubro e aparece na lista de novembro.
- **Filtro de categoria mostra as compras uma a uma:** o total da fatura mistura categorias, então uma linha "Fatura" com filtro de Mercado mostraria valor de outras categorias. As compras listadas são as mesmas das faturas que vencem no mês (tirar o filtro só reagrupa as mesmas linhas). Diferença aceita: num mês em que o fechamento e o vencimento caem em meses diferentes, a soma da categoria nos relatórios (mês do fechamento) pode não bater com o que a lista filtrada mostra.
- **Filtro de conta:** a fatura aparece na **conta de pagamento** do cartão (`debts.pay_account_id`), a mesma regra do saldo projetado e da parcela de contrato planejada (que aparece na conta de débito). Cartão sem conta de pagamento não aparece com filtro de conta. A fatura não é movimento da conta; o que mexe no saldo é o "Pagamento da fatura", que continua aparecendo na conta de onde saiu o dinheiro.
- **Tipo:** Despesa mostra as faturas; Receita e Transferência, não.
- **Sem migration:** `card_months` e `card_items` já existem; a lista chama `card_months` uma vez por cartão (a família tem poucos cartões).

## 05/11/2026 — Cartões: melhorias de uso (#166)
Aprovadas pelo dono ("pode") a partir da análise da aba Cartões, sem migration.
- **"Melhor dia de compra" = o próprio dia do fechamento (ajustado ao mês), e não o dia seguinte.** O pedido falava em "dia seguinte ao fechamento", mas a regra do banco (`private.card_first_closing`, a mesma de `fechamentoDaCompra`) manda a compra feita **no dia** do fechamento para a fatura seguinte. O melhor dia é o primeiro que já cai na próxima fatura; mostrar o dia seguinte faria perder um dia sem motivo. Fecha 31 em novembro → "30". No próprio dia do fechamento, hoje é o melhor dia.
- **Abas de fatura abrem na atual** (a do ciclo de hoje; sem compra nela, a próxima que existe), e não na fechada mais antiga. A fechada não paga continua sempre visível (nunca vai para "Ver mais antigas") e tem o selo "Vencida" se passou do vencimento.
- **Ordem dos cartões:** pelo próximo vencimento — o da fatura fechada a pagar (vencida primeiro); sem ela, o da fatura atual; sem ciclo, no fim. Empate pelo nome. Só ordem: nenhuma soma.
- **Resumo da aba** (referência do Mobills enviada pelo dono): "Próxima fatura vence em" é uma **data** (a mais próxima entre os cartões com algo a pagar) e "Faturas que vencem em <mês>" é o total do banco (`card_invoices_month`, mesmo componente do Início). **Limite disponível total** e **valor total** ficaram de fora: são somas de dinheiro e o front não soma; virão da `card_overview` no banco. Visual do app, não o do Mobills.
- **Estorno na linha da compra** usa `debt_refund` (já existia): abate a despesa da compra (não é receita, como o crédito avulso da 052). A tela limita cada estorno ao valor da parcela; o resto é regra do banco.

## Lançamentos: tabela no computador e edição em lote (05/11/2026, #167)
"Pode" do dono, inspirado no Mobills.
- **Tabela só a partir de `lg` (1024px); celular e tablet ficam com a lista por dia.** Motivo: a tabela com 8 colunas não cabe em tela pequena, e a lista do celular já foi ajustada ao uso com o dedo.
- **Edição em lote numa função do banco, tudo ou nada**, em vez de N chamadas da tela: uma falha no meio deixaria metade alterada. As funções são SECURITY INVOKER e só fazem o UPDATE que a tela já fazia, para que as guardas existentes (período, conta, moeda, tipo da categoria) valham sem cópia. Limite de 500 por chamada (um mês tem bem menos).
- **A confirmação mostra só a quantidade**, não o total em reais: o front não soma dinheiro, e pedir o total ao banco para uma confirmação não compensava uma função a mais.
- **Marcar pago em lote não pede valor**: com vários itens não há como informar o valor real de cada um; quem pagou outro valor usa o "Marcar pago" daquele lançamento.
- **Desfazer por 10 segundos.** Para isso entraram duas funções além das três pedidas: `transactions_bulk_mark_planned` (volta a planejado na data de cada um, numa chamada só) e `transactions_bulk_restore` (restaura da lixeira numa chamada só). O desfazer de categoria usa a mesma `transactions_bulk_set_category`, uma chamada por categoria antiga (atalho: não é uma operação só; se uma falhar, o aviso mostra o erro e dá para tentar de novo).
- **Fatura, compra de cartão, crédito, contrato e pagamento de cartão/dívida ficam fora da seleção**: não são `transactions`; cada um tem a sua tela.
## 05/11/2026 — Análises em barras, "Fim do mês" por conta e Calendário enxuto (#168)
Com o "pode" do dono, inspirado no painel do Mobills.
- **Barras horizontais em vez de rosca** para despesas por categoria: comparar tamanhos é o trabalho do gráfico, e comprimento numa base comum se lê com precisão; ângulo e área de fatia, não. Com 7 linhas (6 maiores + "Outros"), o nome e o valor cabem ao lado de cada barra e o gráfico não precisa de legenda. Uma cor só (uma série; quem identifica é o nome). "Outros" vem do banco (`expenses_by_category` já tinha `p_top`): sem migration.
- **Barras agrupadas, sem curva suavizada,** para o balanço de 6 meses: receita e despesa são valores de cada mês (não um contínuo), então barra; curva suavizada inventaria valores entre os meses. Eixo começa no zero (barra mede tamanho). O resultado de cada mês é o `balance` do `cash_flow_report` (passo mês), não uma subtração na tela. Cores azul (receita) e laranja (despesa), aprovadas no validador de paleta da skill de dataviz no fundo branco; verde × vermelho foi evitado porque é o par que o daltônico mais confunde. O sinal do resultado vem em texto (+/−), nunca só na cor.
- **Só reais** nos dois gráficos (regra da multimoeda): com conta em outra moeda, o balanço avisa que ela fica fora; o resultado do mês em outras moedas já aparece no topo de Análises.
- **Calendário sem a lista de saldo por conta** (o dono achou redundante): fica só a linha do saldo total previsto na data escolhida, a única informação daquele bloco que não está em outra tela; o saldo por conta ("Hoje · Fim do mês") fica em Minhas contas, no Início.
- **Calendário já mostrava entradas e saídas por dia** (marcas verde/vermelha na grade e a lista do dia com valores): não foi mexido. Um total por dia não foi acrescentado porque não existe função do banco com a regra do calendário (pagamento da fatura no dia em que sai da conta); o `cash_flow_report` diário põe a compra do cartão no fechamento e não bateria com a lista do dia.


## 05/11/2026 — Troca dos dias do cartão vale a partir do ciclo seguinte (migration 061, #169)
O dono mandou corrigir o limite achado no teste 58 (troca de dias com dois fechamentos no mesmo mês: duas faturas fundidas e vencimento de nenhum dos ciclos) e pediu que o coordenador escolhesse entre as opções.
- **Escolhida (b): a troca vale a partir do ciclo seguinte ao da fatura aberta hoje**, e o banco recusa, com mensagem clara e as datas, a troca que ainda assim deixaria dois fechamentos no mesmo mês (ex.: parcelas de uma compra parcelada no ciclo atual). Faturas, parcelas e créditos já gravados não mudam.
- **Descartada (a): identificar a fatura por (cartão, data de fechamento)** em vez de (cartão, mês). Mexeria em `card_months`, `card_bill_due`, `debt_invoices` (rótulo e chave única de faturas já gravadas), `card_items`, pagamento de fatura, `card_invoices_*` e na tela, para um caso raro (o dono troca os dias poucas vezes na vida do cartão).
- **Custo aceito:** cartão com compra parcelada em andamento só troca os dias depois que a última parcela do ciclo atual estiver na fatura aberta (a mensagem diz a data).
## 05/11/2026 — Base dos gastos de cartão só nos relatórios por categoria (#170)
Com o "pode" do dono, inspirado no Organizze ("Gastos de cartão com base na: data da fatura / data da compra / data da parcela").
- **O seletor fica só no relatório por categoria** (hoje, o gráfico de Análises; Relatórios não tem relatório por categoria). Motivo: totais do mês, orçamento, saldo e resultado precisam fechar com a fatura que sai da conta; se mudassem de base, o resultado do mês e o orçamento deixariam de bater com o extrato e com a tela Cartões. A base só muda a pergunta "em que mês essa compra pesou nesta categoria".
- **Padrão fatura** (a regra de sempre); a escolha fica no aparelho (como os widgets do Início), não na família: é preferência de leitura, não regra de dinheiro.
- **Compra e parcela contam a parcela mesmo com a fatura aberta** (a compra já foi feita); a fatura conta só o cobrado. É o comportamento esperado de "data da compra"; no mês corrente as bases podem somar valores diferentes.
- **Assinatura de cartão fica pela fatura nas três bases**: cada cobrança é uma "compra" do mês; mover para a data da ocorrência só trocaria o dia, não o mês, e confundiria com a projeção.
- **Função nova, sem mexer na antiga**: `expenses_by_category` continua igual (outras telas e o gráfico na base da fatura a chamam), e o front só chama a nova nas bases compra/parcela — assim o gráfico não quebra se o front sair antes da 062 ser aplicada.

## 05/11/2026 — Relatórios e exportação redesenhados (#171)
A pedido do dono ("muito feia e muito ruim", prints do iPad em retrato), com a referência do Balanço do Organizze.
- **Filtros numa folha com "Aplicar"**, e na tela só a linha-resumo: o muro de 21 caixas de conta empurrava a tabela para baixo. Mudar vários filtros e aplicar uma vez também evita uma consulta ao banco a cada toque.
- **Contas arquivadas escondidas por padrão** (atrás de "Mostrar arquivadas"): quase nunca são filtro do relatório e eram metade da lista. Arquivada já escolhida continua à vista.
- **Acumulado vira opção** ("Mostrar acumulado", com o rótulo "soma dos resultados desde <primeiro período>. Não é saldo"): somava desde o começo da janela de 12 meses e parecia saldo. No lugar, a coluna **Saldo** = saldo total das contas em reais no último dia de cada período, de `balance_totals_projected` (uma chamada por período: 5 a 31; com "Todos", inclui planejados e faturas a pagar, como no Calendário). O front não soma nada.
- **Saldo só sem filtro de conta e de autor**: a função do banco não filtra por conta, e somar o saldo das contas escolhidas na tela quebraria a regra do dinheiro; a tela explica numa linha. Filtrar o saldo por conta fica para uma função nova do banco (Pendências).
- **Saldo num gráfico de linha à parte, reto, abaixo das barras** (o Organizze sobrepõe uma curva suavizada): dois eixos no mesmo gráfico misturam escalas, e a curva inventa valores entre os períodos. Cor aqua (3º passo da paleta, validada com azul e laranja em todos os pares); como o contraste dela no branco é 2,82:1, o último valor vai escrito na ponta e a tabela fica logo abaixo.
- **Gráficos na largura real da tela** (`useLargura`, também no Balanço de Análises): com a largura fixa de 640, no iPad em retrato o texto do gráfico encolhia para ~8px.
- **Folha nova (`ui/Folha`) em vez de reaproveitar o painel de Lançamentos**: aquele é local de `Lancamentos.tsx` e não prende o foco; unificar os dois fica em Pendências.

## 05/11/2026 — Créditos do cartão dentro da fatura e linha da lista em 2 linhas (#172)
Pedido do dono (prints do iPad em retrato, ~820px).
- **Crédito avulso do cartão fica dentro da linha "Fatura <cartão>"**, no grupo "Créditos e reembolsos" de "Ver compras", e não solto no fechamento. Motivo: desde a #164 a compra fica dentro da fatura; o crédito solto, num dia (fechamento) diferente do da fatura (vencimento), parecia outra receita. O total da linha é o do banco (`card_months.total`, que já desconta `credits`); a tela não soma. A fatura que só tem crédito (sem compra, total zero) passa a virar linha, senão o crédito sumiria.
- **Filtros**: sem filtro, só dentro da fatura. **Tipo Receita**: a fatura não aparece em Receita, então o crédito aparece solto no dia do **fechamento** (o dia em que conta como receita nos totais) — sem duplicar. **Categoria** (sem tipo): os créditos daquela categoria, das **mesmas faturas** do mês, saem soltos no dia do **vencimento**, como as compras por categoria (#164): tirar o filtro só os devolve para dentro da fatura. Receita + categoria segue a regra da Receita (fechamento). Conta: a fatura segue a conta de pagamento do cartão; o crédito vai junto (dentro dela ou solto por categoria). Totais do topo não mudam (`period_summary`).
- **Lista (abaixo de 1024px) em grade**: ícone | texto | valor numa coluna própria (`whitespace-nowrap`, `tabular-nums`), nunca por cima do texto. No máximo 2 linhas de texto: título (até 2 linhas, com reticências) e metadados numa linha (categoria · etiquetas · detalhe, cortando o detalhe primeiro).
- **Categoria mostra só a folha** ("Habitação"): o ícone e a cor já dizem o grupo; o caminho inteiro fica no `title` e no texto do leitor de tela (lista e tabela). O formulário e o filtro continuam com a árvore.
- **Ações**: Marcar pago, Editar e Excluir no menu ⋯ (`MenuAcoes`); a ação principal, **Marcar pago**, fica também num botão ✓ de 44×44 ao lado do ⋯, embaixo do valor. Motivo: é a ação do dia a dia (pagar a conta do mês) e cabe sem tirar largura do texto (a coluna já tem a largura do valor). Linhas só de leitura têm um link curto ("Cartões", "Baixar") com o nome inteiro no rótulo acessível.
- **Fatura na lista**: a própria linha abre e fecha (▸/▾, `aria-expanded`); metadados "Aberta · fecha dd/mm" (fechada → "vence", vencida → "venceu", paga → só o selo), sem ano e sem "N compras"; "Ver em Cartões" fica dentro da área aberta.
- **Explicações acima da lista**: uma linha com (i) e o texto inteiro num `<details>` (teclado e leitor de tela sem código extra).

## 05/11/2026 — Recorrentes agrupados e equivalente mensal (#173)
Pedido do dono (print da tela Recorrentes no iPad): separar por frequência e por meio, e saber quanto sai por mês no cartão e na conta.
- **Equivalente mensal com arredondamento por regra** (`round(x, 2)` e depois soma): o total do grupo bate com a soma do que cada recorrente mostraria sozinho; arredondar só no fim daria R$ 100,00 para três trimestrais de R$ 100,00, mas cada um "vale" R$ 33,33. Diferença de no máximo meio centavo por regra, aceita.
- **"Por ocorrência" sempre ao lado** do equivalente mensal: o IPVA anual de R$ 1.800 vira R$ 150 no mensal, e mostrar só isso surpreenderia.
- **Uma função só, em níveis (`GROUPING SETS`)**, em vez de várias: os totais do topo, por cartão/conta e por grupo saem da mesma base, e a tela não soma nada (regra do dinheiro).
- **Frequências**: semanal e quinzenal juntas em "Semanais / quinzenais"; diária e a cada N dias juntas em "Diários"; a cada 4, 5, 7–11 meses em "Personalizados".
- **Outra moeda fora dos totais**, não convertida (a lista mostra o item com o valor na moeda dele e um aviso). **Transferência à parte**, fora dos gastos. **Data final passada fora** (aparece em "Já terminaram", só para excluir).
- **Item compacto como em Lançamentos**: valor em coluna própria, só a subcategoria visível (caminho completo no `title` e para leitor de tela), Editar e Excluir no menu ⋯. A explicação longa foi para trás de um (i).



## 05/11/2026 — Fatura de cartão paga fica travada (migration 064, #174)
O dono viu na tela Cartões, olhando faturas passadas "Paga", o "Pagar fatura" do destaque parecendo ser da fatura escolhida e as ações Reabrir, Anular, Editar, Excluir e Estornar disponíveis: "se uma fatura já está fechada [e paga], não pode mudar o que já foi pago no cartão".
- **Regra:** fatura fechada (fechamento até hoje) e paga (pago ≥ total, os números de `card_months`, a mesma regra da tela) é **só leitura**, na tela e no banco. A guarda do banco compara total e pago de cada fatura travada antes e depois da operação: pega também o efeito indireto (anular um adiantamento ou uma antecipação que quitou a fatura). Revoga a decisão 3 de 24/10/2026 ("fatura paga: para mexer, reabre-se a fatura").
- **Fatura fechada e ainda não paga: continua corrigível** (pagar, crédito, estorno, editar o valor da parcela, excluir compra). A sugestão era proibir editar/excluir compra já cobrada; não foi seguida porque é justamente nessa fase que a pessoa confere a fatura com o extrato do banco (arredondamento de parcela, compra lançada duas vezes) — o motivo da edição de parcela da decisão de 24/10. A trava começa quando a fatura é paga.
- **Anular o próprio pagamento: só o último do cartão, lançado há menos de 24 horas** e ligado a uma fatura; só a fatura dele é liberada (as outras travadas continuam conferidas). Motivo: pagamento digitado errado (valor, cartão, conta) não tem outro caminho de correção — sem crédito sobrando, não há "devolução" possível — e, logo depois de lançado, ainda é correção de digitação. Depois de 24 h, ou se já há pagamento posterior, a correção fica manual (ver Pendências).
- **Fatura de R$ 0,00 fechada também trava** (a tela já a mostra como "Paga"); o crédito dela não se anula.
- **Custo aceito:** estorno de compra que estava numa fatura já paga não entra mais como estorno daquela compra; só como crédito avulso (receita) na fatura atual, ou estornando parcelas ainda não cobradas. Ver Pendências.
- **Botão do destaque** passa a dizer a fatura: "Pagar fatura de outubro (vence 25/10)" (a fechada mais antiga não paga) ou, sem dívida, a atual ("Pagar fatura de novembro (vence 25/11)"); "Pagar fatura fechada" quando a dívida é só o saldo de referência.

## 05/11/2026 — Resumo de todos os cartões numa chamada (migration 065, #175)
"Pode seguir com os cartões" do dono: o lote de pendências da #166 (limite e valor total no resumo, seletor de mês, referência do Mobills) e de desempenho (N+1 de `card_months`).
- **Uma função do banco por família (`card_overview`)**, e não somas na tela: limite total, disponível total, valor total das faturas e assinaturas previstas são somas de dinheiro (regra 2). A função não reescreve regra: lê `card_months`, `card_limits` e `card_pending_subscriptions` por dentro, para os números serem os mesmos que a tela já mostrava (o teste compara cartão a cartão).
- **O mês do resumo é o mês da fatura (o do fechamento, o rótulo AAAA-MM)**, como nas abas e no botão "Pagar fatura de novembro". Começa no mês de hoje. Consequência aceita: um cartão que fecha cedo (dia 3) já mostra em "novembro" a fatura fechada em 03/11 (fechada ou paga), e a atual dele (dezembro) segue no destaque do cartão. O Início continua com "Faturas que vencem em <mês>" (mês do **vencimento**, `card_invoices_month`); por isso esse bloco saiu de Cartões, para não haver dois totais de "novembro" diferentes na mesma tela. Sem `p_month`, a função devolve a fatura atual de cada cartão (o destaque usa sempre essas colunas).
- **"inclui R$ X de assinaturas previstas"**: a fatura real não inclui a assinatura ainda não cobrada (migration 058). O texto mostra "Prevista até o fechamento: R$ (atual + previstas)", somado no banco (`current_with_subscriptions`), e diz quanto disso é previsto; o valor grande continua o da fatura real.
- **Limites totais só dos cartões com limite**; o disponível total pode ficar negativo (cartão que passou do limite entra com o negativo dele). Cartão arquivado fica fora de tudo.
- **Banco ainda sem a 065** (o front publica no merge e a migration é aplicada depois pelo workflow): a tela volta ao caminho antigo (`card_months` por cartão e `card_invoices_month`). Atalho com prazo: sai quando a 065 estiver aplicada (Pendências).
- **Carrossel de mês** é o dos Relatórios (#171), movido para `ui/SeletorMes` e usado nas duas telas (o rótulo do grupo muda).

## 05/11/2026 — Cartões: cadeados, mês dentro do resumo e "Ver fatura" (#181)
Pedido do dono, com print do iPad em retrato ("olha que estética feia").
- **Cadeado no lugar do selo de texto**, no resumo: aberto = fatura aberta (cinza), fechado = fechada (âmbar, "a pagar"), fechado com ✓ = paga (verde), fechado com ! = vencida (vermelho). A **forma** muda em cada situação, então não depende só da cor; cada cadeado tem rótulo acessível ("Fatura vencida"), e o botão da linha diz a situação em texto. O vermelho fica só para a vencida (antes a "Fechada" já era vermelha, e a vencida não se distinguia no resumo). As abas da fatura **mantêm** o selo de texto: ali há espaço e o texto é mais claro.
- **"Ver fatura" no cartão e "Pagar fatura" dentro da fatura**, na mesma pílula azul (variante `pilula` do `Button`, nova; texto azul da marca em fundo azul-claro, contraste ≈ 4,7:1). O "Ver fatura" abre a fatura que o antigo "Pagar fatura de <mês>" indicava. O "Pagar fatura" só aparece na fatura que o pagamento quita, pela mesma regra do `FormPagar` (sem mudar a regra): com dívida, a fechada mais antiga não paga; sem dívida, qualquer fatura não paga (vira adiantamento); paga, nunca. Motivo: botão de pagar numa fatura que não é a quitada faria parecer que paga a escolhida (o problema que a #174 resolveu com o texto do botão).
- **Seletor do resumo próprio de Cartões** (`MesDoResumo` em `Cartoes.tsx`), não o `ui/SeletorMes`: este sempre mostra os meses vizinhos e não tem prop para escondê-los, e outra PR mexe nele (Relatórios) ao mesmo tempo.
- **Cortes de texto repetido** (nenhum valor de dinheiro saiu): a nota "A fatura de cada cartão que fecha em <mês>" foi para o título ("Faturas que fecham em <mês>"); "de R$ Y" saiu da nota do limite total (está no título da barra); o selo "Vencida" saiu de "Fatura vencida desde"; "Cartão Cartão X" virou "Cartão X".
- **Custo aceito:** se a leitura das faturas do cartão falhar, não há "Pagar fatura" (antes o botão do cartão abria o pagamento); com dívida, o próprio formulário já bloqueava nesse caso.

## 05/11/2026 — Início: Minhas contas só com o saldo de hoje (#178)
- O "Hoje · Fim do mês" por conta (da #168) sai do Início: o dono achou poluído (duas informações por conta, quebrando linha no iPad). Fica só o saldo de hoje. O previsto do mês por conta pode voltar em outra tela (ex.: Contas); o dono ainda não decidiu onde.

## 05/11/2026 — Relatório Entradas x Saídas: período escolhido, regime de caixa e cores (migration 066, #179)
Pedidos do dono, com base no Relatório do Organizze: "notei que no Tudo Azul o período fica aumentando e diminuindo por mês; esperava que, como no Organizze, só aparecesse o período solicitado"; "você não está considerando o valor do cartão de crédito no dia do pagamento dele"; "Uma coisa é o fechamento, outra coisa é o vencimento. Os valores a pagar dos cartões ficam no vencimento."; "queria também ver os anos 2026, 2025…"; "quero que as cores ajudem: o verde no Organizze, mas no nosso Tudo Azul como o nome do projeto, e vermelho para negativo".
- **O período manda e a divisão só fatia.** Sai o "mensal = 12 meses até o mês escolhido". Nada fora do período entra nos valores; a 1ª e a última semana (e o mês, num período livre) mostram o rótulo inteiro, mas contam só os dias do período (a tela diz isso), para o total das linhas ser o do período. Anos: "Este ano" e as setas ("‹ 2025 · 2026 ›").
- **Mensal num mês só fica apagado** (em vez de mostrar uma linha igual ao acumulado), como no Organizze; Semanal numa semana só também. **Diário só até 62 dias** (dois meses cheios): acima disso a tabela vira rolagem sem fim no celular; o banco aceita até 366. A divisão apagada é um botão com `aria-disabled` e o motivo (não some, para a pessoa saber que existe).
- **Acumulado = o período inteiro numa linha** (o do Organizze). O antigo "Mostrar acumulado" (coluna de soma corrida, da #171) sai: com a coluna Saldo ele repetia a informação e confundia com a divisão de mesmo nome.
- **Regime de caixa só em Entradas x Saídas** (o relatório mostra o dinheiro saindo da conta e tem a coluna Saldo): fatura paga entra na **data do pagamento** (quando o dinheiro saiu, é o que o saldo da conta mostra); fatura a pagar, no **vencimento** (com "Pagos e não pagos"); paga em parte, o pago na data do pagamento e o que falta no vencimento. A compra no cartão não é saída no fechamento: compra **ou** pagamento, nunca os dois. Estorno e crédito do cartão já estão no total da fatura. Empréstimo segue na data do pagamento. **Totais do mês, orçamento, despesas por categoria (062), `period_summary`, `cash_flow_report` (Balanço do Início/Análises) e projeções continuam pela data da fatura.** O Saldo de cada linha é `balance_totals_projected`, que já desconta a fatura a pagar a partir do vencimento: o saldo e o resultado andam juntos (teste S2.4). Consequência: em Relatórios, o mês de uma compra no cartão pode ter saída diferente da do Início (que é pela fatura); a linha (i) da tela explica.
- **Uma função nova (`cash_flow_series`) em vez de um parâmetro em `cash_flow_report`**: a de sempre continua servindo o Início sem mudar nada; a nova lê as mesmas fontes, troca só o cartão e devolve o saldo junto (uma chamada).
- **Cores: azul nos relatórios, sem trocar o token `positivo`.** `text-positivo` (verde) é usado em ~40 lugares, inclusive no aviso de sucesso e nas receitas de Lançamentos; trocar o token mudaria o app inteiro sem o dono ver. Em Entradas x Saídas: entrada/positivo `text-azul` (#2563EB, 5,2:1), saída e negativo `text-negativo` (#B91C1C, 6,5:1) com "−", zero `slate-500` (4,8:1; o cinza claro do Organizze, slate-400, tem 2,6:1 e reprova no AA). Barras: azul `#2a78d6` e vermelha `#dc2626` (4,8:1); azul × vermelho separa bem para daltonismo. Receitas em azul no resto do app e o laranja do Balanço do Início ficam para o dono decidir (Pendências).
- **Saldo como área ao fundo, com escala própria e sem eixo** (como no Organizze): é contexto; o eixo é o das barras e o valor de cada saldo está no toque e na tabela. No acumulado, só as duas barras.
- **Celular sem "R$" nas células** ("Valores em R$." acima): é o jeito de as 5 colunas caberem em 375px sem rolar para o lado; do `sm` para cima o "R$" volta.
- **O CSV de lançamentos começa no período do relatório** (e pode ser mudado à mão); a tabela em si ainda não tem exportação própria.

## 05/11/2026 — Relatórios › Contas e previstos em Entradas x Saídas (migration 068, #184)
Pedidos do dono: a aba "Contas" do Organizze como primeira aba nova; e, sobre a diferença de R$ 1.120,69 em 28/11 (14.774,72 no Tudo Azul × 15.895,41 no Organizze, as assinaturas do cartão ainda não geradas): "sim — lançamentos fixos mensais".
- **Assinatura prevista no vencimento da fatura, uma vez só.** Reaproveita `private.card_recurrence_pending` (a regra de que ocorrência ainda não virou parcela e em que fatura cai fica nela); depois de gerada, a assinatura sai da previsão e já está no total da fatura (`card_months`).
- **Lançamentos fixos de conta também.** `recurrence_materialize` gera os de conta só até o fim do mês daqui a 12 meses (e só quando roda); um relatório mais à frente não os via. Agora os não gerados entram como planejados (só com "não pagos"), sem duplicar o gerado, o pago nem o excluído. As condições de conta repetem as de `recurrence_materialize` (atalho anotado em Pendências).
- **`balance_totals_projected` não muda.** Quem a chama: Calendário (saldo do dia), `saldoProjetado` (saldo previsto em Contas/Início), `daily_digest` (aviso diário) e `cash_flow_series`. Mudá-la mudaria essas telas sem o dono ver e quebraria testes que conferem os números delas. O ajuste fica dentro de `cash_flow_series` (e de `account_flow_report`), no padrão de desempenho da 067 (#182): **uma** chamada de saldo por chamada da função, em p_from − 1, menos as assinaturas previstas que venceram antes do período e mais os fixos não gerados antes dele; dentro do período os previstos já estão no resultado e entram no acumulado, sem chamada extra. Na aba Contas, também **uma** chamada (`account_balances_projected` em p_from − 1) e saldo final = inicial + entradas − saídas, nunca saldo por conta em laço. Medido num banco local com volume inventado (10.229 lançamentos, 5.522 parcelas de cartão, 5.078 eventos): uma chamada de saldo leva ~1,1 s; Entradas x Saídas de novembro diário 0,8 s (só pagos) e 1,3 s (não pagos); Contas de novembro 0,7 s e 1,0 s; os testes P2.2 e C4 conferem o saldo contra o cálculo à parte no fim de cada linha. Consequência aceita: com "não pagos", o saldo de Entradas x Saídas pode ficar abaixo do saldo previsto do Calendário pelo valor das assinaturas previstas (pendência para alinhar).
- **Contas = extrato de cada conta.** A identidade saldo inicial + entradas − saídas = saldo final vale por construção e é testada; por isso entram todos os movimentos que mudam o saldo da conta (`account_movements`), inclusive crédito de empréstimo e devolução em dinheiro do cartão. O cartão segue a regra da 066 (pagamento ou vencimento).
- **Transferência aparece na conta, não no total.** Cada linha conta a transferência como entrada ou saída; o total da família tira as transferências (o dinheiro só mudou de conta) e a tela mostra que elas somam R$ 0,00. A linha também diz quanto de transferência entrou/saiu.
- **Um período para todas as abas**, guardado na página. Só a aba aberta fica montada (e consulta o banco); por isso os filtros e a divisão de Entradas x Saídas voltam ao padrão ao trocar de aba. Mais simples do que manter as duas montadas e consultar em dobro.
- **Contagem de contas em outra moeda vem da lista de contas** (contar contas não é somar dinheiro), como em Recorrentes.

## 05/11/2026 — Exportação em Conta, Relatórios só com relatórios (#180)
- Pedido do dono: a exportação ocupava metade da tela de Relatórios sem ser relatório. Vai para **Conta › Exportar dados** (`/exportar`), junto de Família, porque é cuidado com os dados da conta (arquivo, conferência), não análise. O espaço liberado em Relatórios fica para relatórios novos (ex.: Categorias e Contas, como as abas do Organizze).
- O CSV de lançamentos passa a começar no **mês de hoje** (antes seguia o período escolhido no relatório, que não está mais na mesma tela).

## 05/11/2026 — Saldo dos relatórios: uma chamada só (#182, migration 067)
- Função de relatório não chama `balance_totals_projected` (ou outra função de saldo) uma vez por linha: com os dados reais, cada chamada custa ~0,3 s e o banco corta em 8 s. Regra: saldo de abertura uma vez + resultado acumulado no SQL. Teste de guarda no pgTAP (67).
- Os testes locais não pegaram porque o banco de teste tem poucos dados: antes de aplicar função de relatório nova, medir o tempo em produção numa transação desfeita (como foi feito aqui).

## 05/11/2026 — Sistema de cores do app (#183)
- **Pedido do dono, nas palavras dele:** "azul para a gente fica como padrão de perfeito, lucro / vermelho prejuízo / amarelo atenção / verde para agendado / outras cores?". Substitui a decisão da #179 de "não trocar o token `positivo`".
- **Regra:** azul (`lucro`) = positivo, lucro, entrada, receita, saldo positivo, pago, "está tudo certo"; vermelho (`prejuizo`) = negativo, prejuízo, saída, despesa, saldo negativo, vencida; âmbar (`atencao`) = atenção (fatura fechada a pagar, prazo perto, orçamento estourando, recebimento atrasado); verde (`agendado`) = agendado/planejado (selo "Planejado", próxima ocorrência do recorrente, fatura aberta a pagar no futuro, contas a receber).
- **Resposta ao "outras cores?" (proposta, adotada nesta PR):** cinza (`neutro`) = zero, neutro, inativo, arquivado, valor que não mexe no saldo agora (compra no cartão listada em Lançamentos); marinho (`transferencia`) = transferência entre contas, que não é ganho nem perda (já era a cor da marca; antes a transferência aparecia em cinza em algumas telas).
- **Vermelho e laranja juntos:** o app tinha laranja (`#eb6834`) na despesa do Balanço do Início/Análises e vermelho (`#dc2626`) na saída dos Relatórios — a mesma coisa em dois tons. Unificado no vermelho do prejuízo. Não sobra laranja com significado de dinheiro (laranja só nas marcas de banco, como Itaú e Inter).
- **Aviso crítico:** verde para "agendado" é o **oposto do costume** dos bancos e do Organizze, onde verde é "entrou". Quem vem de lá vai ler um valor verde como recebido. Por isso: o verde nunca aparece sozinho — vem sempre com a palavra ("Planejado", "Planejado (ainda não aconteceu)" na legenda do Calendário, "próxima dd/mm", "A cobrar", "Aberta"); o **valor** de um lançamento planejado continua com a cor do tipo (receita azul, despesa vermelha) e só o selo de situação é verde. Se o dono ou a família estranharem, a saída é trocar só o tom de `agendado` em `src/lib/cores.ts` (por exemplo, um violeta), sem mexer nas telas.
- **Pago = azul** ("está tudo certo"), não verde: sobra um verde só para agendado. Erros de formulário e ações destrutivas (Excluir) continuam no vermelho, com o nome de interface `negativo` (o mesmo tom de `prejuizo`); os Relatórios (#179) já usavam `text-azul`/`text-negativo`, que são exatamente esses tons, e não mudaram.
- **Uma fonte só:** `src/lib/cores.ts` (o `tailwind.config.js` importa dela, os gráficos também). Cada tom tem `DEFAULT` (texto, ≥ 4,5:1 no branco, no fundo do app e no fundo do selo), `fundo` (selo) e `marca` (barra, ponto, ícone sem texto, ≥ 3:1). Verde e âmbar claros reprovam em texto, então ficam só como fundo de selo; o texto usa os escuros (emerald-700 `#047857`, amber-700 `#B45309`). O teste `cores.test.ts` mede os contrastes e recusa token antigo, paleta crua do Tailwind e hex solto nas telas.
- **Não depende só da cor:** "−" e "+", "⇄" na transferência, rótulos ("Planejado", "Vencida", "Atenção: …"), ícones e cadeados com forma diferente continuam.

## 05/11/2026 — Lista de compras da fatura em grade (#183)
- Mesmo desenho da lista de Lançamentos depois da #172: ícone | título (2 linhas) e categoria | valor numa coluna própria; ações no ⋯ (`MenuAcoes`). Motivo: em 640–1024px os três botões de texto (Estornar · Editar · Excluir) dividiam a linha com o valor, que encostava na descrição ("Supermercad−R$ 534,56"). Fatura paga (064) continua sem ação nenhuma, nem o ⋯.
- Resumo da fatura: empilhar (nome à esquerda, valor à direita) quando 3 colunas não cabem, em vez de deixar o valor quebrar. Sem container query (Tailwind 3 sem plugin), os pontos de troca seguem a largura da tela: 3 colunas em `sm` (fatura sozinha na linha) e em `xl` (ao lado do cabeçalho); empilhado no resto.

## 05/11/2026 — O previsto em todo o app inclui as assinaturas e os lançamentos fixos (migration 069, #185)
Pedido do dono: "Alinha o Calendário e o Início com as assinaturas." Em novembro, com não pagos, os Relatórios terminavam em −R$ 261,74 e o Calendário/Início mostravam ~R$ 1.120 a mais (as assinaturas previstas). Isto substitui o item "`balance_totals_projected` não muda" da #184.
- **Corrigir na fonte (opção A), não em cada tela.** `balance_totals_projected` e `account_balances_projected`, com planejados, passam a descontar as assinaturas previstas (no vencimento da fatura) e a contar os fixos ainda não gerados até a data, por conta e no total, só contas em reais (como a 068). Motivo: todos os que pedem "saldo previsto" (Calendário, "Saldo hoje e previsto" do Início, aviso diário `daily_digest`, saldo inicial de `cash_flow_series` e `account_flow_report`) herdam o mesmo número sem código novo no front; remendar só Calendário e Início (opção B) deixaria o aviso diário e o previsto por conta com o número antigo e duas regras para manter.
- **Os Relatórios não mudam de número.** O ajuste manual que a 068 fazia no saldo de abertura (`cash_flow_series`) e no "antes" (`account_flow_report`) saiu, porque agora o saldo previsto já o traz; os previstos do período continuam nos itens. Teste 69 compara com os valores da 068; no volume de teste (10 mil lançamentos), os relatórios deram exatamente o mesmo resultado (md5 igual) antes e depois.
- **Só efetuados: nada muda** (`p_include_planned = false` não lê os previstos).
- **Desempenho:** os previstos entram com uma leitura de cada auxiliar por chamada (nada por dia ou por conta). Para caber no orçamento, os dois auxiliares da 068 ganharam a mesma regra com os filtros em outra ordem (a ocorrência já gerada sai primeiro, por índice): `account_recurrence_pending` caiu de ~0,39 s para ~0,01 s e `card_pending_by_due` de ~0,12 s para ~0,08 s no volume de teste.
- **O aviso diário (service_role) executa os auxiliares privados** que o saldo previsto agora chama (antes eram só do `authenticated`); são INVOKER e a service_role só passa em `is_member` durante `daily_digest_service` (049).
- **Fora:** `home_alerts` (contas a pagar/receber e faturas dos próximos 7 dias, sem saldo previsto), `card_overview`, `month_projection` e `budget_projection` (estes dois já contavam as assinaturas desde a 058) não usam o saldo previsto e não mudam. Conta em outra moeda continua sem os fixos previstos (pendência).

## 06/11/2026 — "Este e os próximos" reancora a mesma regra (#194, migration 074)
- **Pedido do dono:** ao editar a data e o valor de um lançamento recorrente, perguntar como o Organizze ("Atualizar apenas este" · "Este e os próximos" · "Cancelar").
- **Quando pergunta:** só se mudou o que a regra tem (valor, data, descrição, categoria) e o tipo continua o mesmo. Situação, observação e conta valem só para este, sem pergunta. **Marcar pago não pergunta**: ali a data e o valor são os do pagamento real daquele mês (pago dia 12 por causa do fim de semana não deve mudar o dia da conta) — se o dono quiser a pergunta também lá, é uma linha.
- **Mesma regra, reancorada, em vez de encerrar a antiga e criar outra.** Motivos: `recurrence_end` (031) apaga a regra e manda para a lixeira todos os planejados depois da data, inclusive os corrigidos à mão (o pedido diz que esses não mudam), e desfaz o vínculo do histórico pago; uma segunda regra viraria mais um card em Recorrentes; e o resumo (063) e os previstos (068/069) já leem a regra viva, então mudar a regra os corrige sem tocar neles. O preço: a data de início da regra passa a ser a da ocorrência editada (as anteriores continuam ligadas a ela, com as datas antigas).
- **"Editado à mão" = diferente da regra** (a mesma marca implícita da 015/036, sem coluna nova): data fora da série, valor, descrição ou categoria diferentes. Quem foi corrigido à mão não acompanha em nada (nem a data). Pagas e excluídas também não; só trocam a chave interna, para a geração não criar outra no mesmo mês nem trazer a excluída de volta.
- **A categoria não volta para o passado** (diferente de editar em Recorrentes, que vale para todos os meses, 036): "este e os próximos" é daqui em diante. Consequência: um reajuste posterior em Recorrentes trata as ocorrências antigas (com a categoria velha) como corrigidas à mão.
- **Só recorrente em conta.** Assinatura de cartão vira parcela da fatura (imutável), não lançamento; continua editada em Recorrentes.
- ~~Duas chamadas no front~~ (revisão, mesmo dia): situação, observação e conta passaram para dentro da RPC — uma chamada, tudo ou nada. Com duas, uma recusa na segunda (período conciliado, conta desativada) deixava a regra e as próximas já mudadas.
- **Trocar de período não é "este e os próximos"** (decisão do dono, revisão de 06/11): a nova data fica **estritamente entre a ocorrência anterior e a seguinte** (datas reais, não só as chaves — cobre a anterior movida à mão) e, no mensal, dentro do mês da ocorrência; fora disso o banco recusa e manda usar "Atualizar apenas este". **Motivo:** mover a de janeiro para 25/12 deixava dezembro com duas despesas e janeiro vazio (ou "empurrava" a série um mês), e o relatório mensal e o previsto passavam a mostrar isso como se fosse real.
- **Ocorrência antes do começo atual da série é recusada** (revisão de 06/11): depois de um "este e os próximos" com data nova mais adiante, a regra só conhece a grade nova. Recalcular as anteriores numa grade só criava ocorrências em dobro (semanal: +50; a cada 10 dias: +16; bimestral virava mensal) ou mudava a data das próximas sem pedido (mensal). Reancorar na anterior também não fecha: a regra não guarda duas grades, e as próximas (ou as ainda não geradas) mudariam de data. A mensagem diz a data a partir da qual editar; antes dela, "Atualizar apenas este".
- **Esperada do mês fechado pelas ocorrências, não pela regra** (revisão B1, 06/11): "este e os próximos" reancora a regra (começo e valor), então recalcular o passado por ela mudava outubro depois de editar novembro. O lançamento guarda o que o mês era; a regra só cobre as ocorrências ainda não geradas. Consequência aceita: um mês corrigido à mão (pago 4.800 de 5.000) espera 4.800, e a ocorrência na lixeira não conta.
- **Encerrar usa a data pedida** (revisão I1, 06/11): `recurrence_end` deixa de limitar a data ao começo da regra (`greatest`), que depois de reancorar no futuro deixava planejados vivos de uma regra apagada.
- **Tudo ou nada por ocorrência** (revisão M1): diferente de Recorrentes (campo a campo), porque aqui a data também se move.
- **Receita/despesa sem categoria é recusada** (o formulário exige "Escolha a categoria"); antes virava a da regra sem avisar. Categoria desativada só entra se a regra já a tem (o formulário oferece a atual).

## 06/11/2026 — Tipos fixos + etiquetas livres nas contas (#189, migration 072)
- **Decisão do dono:** os 7 tipos de conta da 070 continuam **fixos** (saldo por tipo, indicadores e, no futuro, a vinculação com Investimentos dependem deles). Em cima disso, cada família cria, renomeia e apaga as **próprias etiquetas** ("Reserva de emergência", "Conjunta", "PJ", "Viagem 2027") e marca quantas quiser (até 10) em cada conta. **Motivo:** pensando em um dia vender o app, cada usuário precisa organizar as contas do jeito dele **sem quebrar os indicadores**; deixar o tipo livre quebraria os cálculos.
- **Etiqueta não entra em cálculo nem em relatório** nesta PR: só organiza a lista de Contas (selos e filtro). Com filtro, os subtotais por tipo somem em vez de a tela somar (regra: o front não soma dinheiro). Filtrar relatórios por etiqueta fica em [[40 - Pendências e próximos passos]].
- **Sem cor** na etiqueta, embora categorias tenham cor: selo neutro (borda cinza, texto `slate-700` sobre branco) garante contraste e não pede seletor de cor agora. Cor fica como pendência se o dono pedir.
- **Limites** 50 por família e 10 por conta (trigger), nome de 1 a 30 caracteres, único sem olhar maiúscula: o bastante para organizar sem virar lixo; ajustáveis com migration nova.
- **"Zerar tudo" mantém as etiquetas** (como as categorias: são a organização da família, não dado financeiro); as marcações somem com as contas. Por isso `reset_household` não foi recriado.
- **Troca das etiquetas de uma conta por função** (`account_tags_set`, SECURITY INVOKER) em vez de apagar e inserir pelo front: uma transação só, sem meio-termo se falhar no meio.

## 05/11/2026 — Tipos de conta: onde o dinheiro está (#186, migration 070)
- **Decisão do dono:** a conta passa a ter 7 tipos, "para podermos entender onde está o dinheiro… no futuro fazer a vinculação correta". Exemplo dele: na XP há a "conta corrente onde entra a transferência e a conta investimento onde coloco o dinheiro antes de aplicar, mas ela não rende" — daí o tipo **Corretora (saldo a aplicar)**, separado de Renda fixa, Renda variável e Cripto. No futuro, a corretora é a custódia dos ativos de Investimentos (a vinculação).
- **Tipos:** Conta corrente (`checking`), Poupança / reserva (`savings`), Corretora (saldo a aplicar) (`brokerage`), Renda fixa (`fixed_income`), Renda variável (`variable_income`), Cripto (`crypto`), Dinheiro (carteira) (`cash`). **A moeda continua separada** (`currency_code`) e não vira tipo: uma conta de ações em dólar é Renda variável em USD.
- **`savings` mantido** como chave de "Poupança / reserva" em vez de criar `reserve`: muda só o rótulo, nenhuma conta precisa converter e os testes e dados antigos continuam valendo.
- **`investment` → `fixed_income`** na conversão. Motivo: a 044 criou o tipo para "investimento de liquidez (CDB, caixinha)", que é renda fixa. É genérico (pelo tipo, nunca pelo nome da conta): a conta da XP que "não rende" vai virar Renda fixa e o dono troca para Corretora; ações ou cripto que estavam como Investimento também precisam de ajuste. Alternativa considerada: `variable_income` (sugerida no pedido); não escolhida porque o uso registrado do tipo era renda fixa.
- **`other` → `checking`**: o tipo padrão do formulário; "Outra" não existe mais.
- **`investment` e `other` não são mais aceitos** (nem em conta nova nem na edição): o banco recusa (23514).
- O tipo **só agrupa**; não muda saldo, relatório nem o que a conta aceita.

## 06/11/2026 — Faixa de indicadores no topo do Início (#188, migration 071)
Pedido do dono: o dashboard deve responder a quatro perguntas — "quanto tenho, quanto entra e sai, quanto devo, e se estou avançando" — com 7 indicadores que **substituem** o que se repetia no topo, sem empilhar cards novos ("informação demais").
- **Uma função no banco, uma chamada** (`home_indicators`): a tela não soma nem divide dinheiro; as faixas de cor também vêm do banco, para a regra ficar num lugar só e ter teste. Cada fonte é lida uma vez; os totais de contas e o patrimônio saem de uma leitura de `account_balances`/`debt_balances` em vez de chamar `balance_totals_by_type` + `net_worth_with_assets` + `debt_balances` (que leriam cada uma duas vezes); o pgTAP confere que os números são os mesmos dessas funções.
- **Disponível desconta só a fatura fechada a pagar** (recomendação do pedido, aceita): a aberta ainda muda até fechar e não foi cobrada; descontá-la mostraria "falta dinheiro" no começo do ciclo. O (i) diz "a fatura aberta só entra quando fechar"; ela continua no card Cartões.
- **Patrimônio total inclui os investimentos cadastrados** (pedido do dono). Muda a decisão de 04/11 ("investimento fica à parte para não contar duas vezes"): se o mesmo dinheiro estiver numa conta Renda fixa/variável **e** num ativo de Investimentos, conta duas vezes (o app ainda não liga conta e ativo; ver Pendências). Previdência e FGTS não existem no app: o (i) diz que ainda não entram.
- **Cobertura da reserva só com contas Poupança / reserva** (o tipo `savings` da 070) e **média dos meses fechados que já existiam** (até 6): uma família com 2 meses de app dividiria por 6 e mostraria uma reserva 3× maior que a real ("Saudável" falso).
- **Comprometimento usa a renda regular recebida no mês** (`income_regularity`, a mesma "Renda regular" de Análises): o 13º, PLR e outras receitas eventuais não diluem a parcela. Limite conhecido: no começo do mês, antes do salário cair, a renda é zero ("—") ou pequena (% alta). As parcelas são as de **contrato** do mês (agenda de empréstimo, financiamento e consignado; pagas ou a pagar). O **consignado entra** (é parcela de dívida, embora o salário já venha líquido: a % fica um pouco acima da que o banco calcularia sobre a renda bruta). **Cartão fica fora**, inclusive a compra parcelada: é consumo e já está nas despesas; somá-la contaria a mesma compra como gasto e como dívida. Empréstimo sem contrato (sem agenda) não entra.
- **Faixas sobre o valor arredondado** (o que a tela mostra), nos limites do pedido: poupança vermelha < 0 ≤ âmbar < 10 ≤ azul; reserva vermelha < 3 ≤ âmbar < 6 ≤ azul; comprometimento azul ≤ 30 < âmbar ≤ 40 < vermelho. A cor nunca é a única pista: rótulo curto (Positivo/Negativo/Zerado, Saudável/Atenção, Negativa/Baixa/Alto, Sem receita/Sem despesa/Sem renda, Em aberto/Nenhuma) e o (i).
- **O que saiu do Início e por quê:** os 3 widgets personalizáveis (Patrimônio líquido → Patrimônio total; Resultado do mês → o da faixa; Saldo hoje e previsto → o saldo de hoje está nas contas e no Disponível, e o **previsto** do fim do mês virou uma linha de Minhas contas) e com eles o "Personalizar painel" (com 7 números fixos não há o que escolher; a preferência salva no aparelho fica ignorada); a nota "Patrimônio = …" (está no (i)); o card Saldo de investimentos (os em reais estão no Patrimônio total; a carteira e as outras moedas, em Investimentos). O cabeçalho (receita e despesa com a receber/a pagar) fica: são as parcelas do resultado e o "posso gastar?" do dia.
- **A faixa fica logo abaixo do cabeçalho, antes do card Vencidos** ("no topo", pedido do dono). Muda a ordem de 04/11 ("os vencidos sobem para logo depois do cabeçalho"); os avisos do alto da tela continuam primeiro e já mostram os vencidos. Se o dono preferir os vencidos antes, é trocar um bloco de lugar.
- **Desempenho:** `jit=off` na função (a compilação JIT levava ~600 ms dos ~870 ms) e `net_worth_with_assets` lendo `debt_balances` uma vez. Resultado ~250 ms no volume de teste.

## 06/11/2026 — Indicadores do Início sem números enganosos e a marca "Não conta como consumo" (#188, migration 071)
Na conferência da `home_indicators` em produção (transação desfeita), Disponível, Patrimônio e Dívidas bateram, mas três números enganavam: taxa de poupança de 71,6% (o mês tinha 6 dias e o salário ainda não tinha caído), comprometimento de 73,7% (a parcela do mês dividida pela renda regular recebida até hoje) e cobertura da reserva de 0,0 (a "despesa média dos 6 meses" deu R$ 52 mil/mês por causa de receita de empréstimo, de uma quitação e de repasses de família). O dono aprovou três mudanças:
- **Taxa de poupança e comprometimento usam o último mês fechado** (em 06/11, outubro); o rótulo diz o mês ("Outubro"). O **Resultado do mês continua o do mês corrente**, com "Até hoje" no rótulo (é o mesmo número do cabeçalho).
- **Renda do comprometimento = renda regular esperada do mês fechado**: as ocorrências das recorrentes de receita regular (nem eventual, nem "não é consumo"), ou a renda regular recebida no mês fechado — vale **a maior das duas**, e o (i) diz qual. Motivo da "maior": a recorrente pode cobrir só parte da renda (um salário cadastrado, outro não) e a recorrente encerrada some do banco (`recurrence_end` apaga a regra), então olhar só a esperada subestimaria; olhar só a recebida perderia o salário que atrasou.
- **Cobertura da reserva usa a despesa típica**: a **mediana** da despesa mensal dos meses fechados (até 6), sem as categorias "não conta como consumo"; o (i) mostra o valor mensal usado.
- **Marca por categoria "Não conta como consumo"** (`categories.non_consumption`, padrão false, editável em Categorias com explicação curta; ninguém vem marcado — o dono marca). Com ela, a categoria sai da taxa de poupança, da despesa típica da reserva e da renda/despesa usadas nos indicadores. O tipo (receita/despesa) não muda. **Não muda** `period_summary`, Relatórios, Análises, orçamento nem o Resultado do mês nesta PR (próximo passo em Pendências). "Sem categoria" não pode ser marcada (tiraria tudo o que não foi classificado).
- **A marca vale só para a categoria marcada; não passa para as subcategorias.** Nas palavras do dono: "numa categoria-mãe pode haver lançamentos de quitação que não são consumo, enquanto as subcategorias dela (parcelas mensais de empréstimo, financiamento) são consumo de verdade". Cada categoria é marcada sozinha, e a tela Categorias diz isso. (Diferente de "eventual", que a subcategoria herda.)

## Cor do orçamento por faixa (06/11/2026, #190)
- Pedido do dono: 50% azul claro, 70% amarelo, 90% vermelho claro, 100% ou mais vermelho; abaixo de 50% fica o azul normal ("tudo certo").
- Os tons claros (`lucro.claro`, `prejuizo.claro`) ficam abaixo de 3:1 no branco. Motivo para aceitar: a barra sempre vem com o percentual escrito e o texto da situação; a cor não é a única informação.
- A faixa é calculada com o **gasto pago** (o mesmo da barra), não com o projetado, comparando centavos inteiros (50% = gasto×2 ≥ limite) para não errar por vírgula.

## 06/11/2026 — Correções da auditoria de dinheiro (#191, migration 073)
Auditoria dos números do app (todos os achados reproduzidos no banco local antes de corrigir).
- **Saldo de Entradas x Saídas = saldo das contas no fim da linha, sempre** (crítico). O Saldo era "saldo de abertura + resultado acumulado" (067), mas o saldo das contas também muda pelo **crédito de empréstimo na conta** e pelo **saldo inicial de conta aberta no período**, que não são entrada nem saída nessa tela. Correção na fonte (`cash_flow_series`): essas variações entram só no acumulado do Saldo, com uma chamada de saldo só (regra de desempenho). **Entradas, saídas e resultado não mudam**: o crédito de empréstimo continuar fora de Entradas x Saídas é decisão do dono (migration 046: "o dinheiro recebido ao pegar o empréstimo não é receita"). Ficou registrado em 40 que no Relatório › Contas (extrato) ele é entrada — diferença para o dono decidir.
- **Recorrente em conta arquivada não conta** no resumo dos recorrentes nem na renda esperada do Início. Motivo: a geração e o previsto (`account_recurrence_pending`) já pulam a conta inativa; contar no resumo prometia um gasto/renda que nunca acontece. Assinatura de cartão não muda (cartão com recorrente ativo não arquiva).
- **"Resultado do mês — Até hoje" vai só até hoje**: o pago com data futura (ex.: salário lançado como pago no dia 20) não entra. O cabeçalho do Início continua o mês inteiro (receita e despesa do mês, com "a receber"/"a pagar"); os dois só diferem quando há pago com data depois de hoje.
- **Orçamento exatamente no limite**: continua vermelho (100% = estourou, decisão do dono de #190) e o texto passa a ser "Chegou ao limite." (antes "Ainda dentro do limite: sobram R$ 0,00", que soava como folga). A comparação é dos centavos que vêm do banco, sem conta na tela. A barra do Início passa a usar as mesmas faixas (`faixaOrcamento`/`BARRA_ORCAMENTO`), que antes seguia a regra antiga (só vermelho acima do limite e âmbar pela projeção).

## Auditoria de design: verde sempre com rótulo (06/11/2026, #192)
- Em Cartões, "A cobrar (atual + futuras)", "Prevista até o fechamento" e "Ainda vai entrar nesta fatura" estavam em verde sem rótulo. **Decisão: manter o verde e acrescentar o selo "Agendado"** (em vez de trocar para cinza). Motivo: os três são exatamente o que a regra #183 chama de agendado (compra que ainda vai ser cobrada; fatura aberta = verde); trocar para neutro faria o mesmo tipo de valor ter duas cores no app. O selo cumpre a regra "todo verde vem com o rótulo" e evita a leitura de banco ("verde = entrou").
- **Planejado com data passada é "Vencido" (vermelho) em todas as telas** — tabela, lista do celular, Calendário e Início —, pela mesma função `situacaoDoLancamento` (`src/lib/lancamentos.ts`), com o corte `data < hoje` (hojeSP). No Calendário o vencido tem traço **vazado** vermelho para não ser confundido com "Saiu" (traço cheio).
- **Foco dos diálogos num hook só** (`src/components/ui/useFocoPreso.ts`), usado pela Folha e pelo painel de Lançamentos. O Esc fecha só o diálogo de cima por uma pilha de diálogos abertos (não pela ordem dos ouvintes no `document`), o que também resolve a Folha aberta por cima do painel.
- **Ação destrutiva solta** (Excluir conta, Remover orçamento) usa o vermelho do menu ⋯ (`Button` variante `perigoTexto`), com a confirmação depois.

## Evolução do patrimônio em fila no front (#193, 06/11/2026)
- **Concorrência limitada no front, como paliativo**: a evolução de 12 meses de Análises faz no máximo 2 chamadas de `net_worth_with_assets` ao mesmo tempo e só começa depois das outras consultas da tela. Motivo: 12 chamadas em paralelo, somadas às ~25 da tela, esgotavam o pool do banco (65 de 125 chamadas com HTTP 500 em 05–06/11), e a função leva 0,56 s sozinha. Com fila de 2, a série leva ~3–4 s, mas não derruba o banco nem as outras consultas. Sem migration nesta PR (só front).
- **A RPC única de série (`net_worth_series`) fica como pendência**: é a solução certa (uma chamada, o banco calcula os 12 pontos), mas exige migration nova, teste pgTAP e aplicação em produção pelo workflow com o "pode" do dono; o paliativo resolve o 500 já.
- **Mês que falha fica de fora, nunca vira zero nem é estimado**: dinheiro vem do banco; a tela mostra os meses que vieram e diz quais faltaram, com "Tentar de novo". O gráfico liga os pontos vizinhos (não desenha buraco); a tabela e o aviso dizem qual mês falta.
- **Falha de consulta opcional vai ao Sentry**: só o nome da consulta (o nome da função do front, ou `net_worth_with_assets` na evolução) e o código do erro (Postgres/PostgREST, status HTTP ou tipo do erro) — sem mensagem, valor, data nem id. O SDK é carregado sob demanda, como no `main.tsx`.

## Segurança dos workflows (06/11/2026, #195)
- **Segredo de produção só no passo que usa.** `SUPABASE_ACCESS_TOKEN` e `SUPABASE_DB_PASSWORD` ficam no `env:` de cada passo que fala com o Supabase, nunca no `env:` do job. Motivo: no `env` do job o segredo fica no ambiente de **todos** os passos, inclusive no código de terceiros (o checkout e a action que instala a CLI, que roda `npm install`); se uma dessas for comprometida, leva a senha do banco de produção. No passo, só o nosso comando e a própria CLI do Supabase o veem.
- **Checkout sem guardar credencial** (`persist-credentials: false`): nenhum workflow faz `git push`, então o token do GitHub não precisa ficar gravado no `.git/config` do runner, onde qualquer passo seguinte poderia lê-lo.
- **Actions por SHA de commit, com a tag no comentário** (`uses: dono/action@<sha40> # vX.Y.Z`). Motivo: tag e branch podem ser movidas por quem controla o repositório da action (foi assim no ataque ao `tj-actions/changed-files`, em 2025); o SHA não muda. O Dependabot (`.github/dependabot.yml`, semanal, com 7 dias de espera depois do lançamento) propõe as atualizações em PR, que passa pelo CI e pelo "pode" do dono como qualquer outra. Os SHAs vieram de `git ls-remote` das tags no repositório oficial de cada action (todas tags leves, então o SHA é o do commit). O mesmo major de antes (checkout, setup-node e upload-artifact v4; setup-cli v3).
- **CLI do Supabase com versão fixa nos testes do banco** (2.122.1, a última 2.x estável, dist-tag `v2.stable` do npm), em vez de `latest`. Motivo: a `latest` virou a 3.0.0 em 02/11/2026 e mudou o padrão de alvo (a quebra do workflow de produção daquele dia); teste cuja ferramenta muda sozinha não prova nada, e assim os testes usam a mesma linha da produção. O workflow de produção continua em `2.x` (faixa que resolve para a 2.x mais nova). A input `version` não é atualizada pelo Dependabot: subir a CLI é PR própria.
- **Diagnóstico em produção só com tempos, contagens e booleanos, nunca valores.** Mensagem que sai do banco de produção para um log (ex.: `raise exception` numa simulação dentro de transação desfeita, `raise notice`, saída de workflow) leva só duração, quantidade de linhas e verdadeiro/falso; nunca valor em dinheiro, descrição, nome, e-mail, data de lançamento nem id. Motivo: o log do GitHub Actions e o do Supabase não são lugar de dado da família, e ficam guardados.

## Um patrimônio só no app (#196, migration 075, 06/11/2026)
- **O Patrimônio total do Início é o de Análises** (`net_worth_with_assets`: contas em reais + crédito a receber no cartão + bens − dívidas) e **não soma a carteira de Investimentos** (decisão do dono). Motivo: desde a 070 as contas de Renda fixa, Renda variável e Cripto já entram em "todas as contas"; a 071 somava também `investment_totals`, então o mesmo ativo cadastrado como conta e na carteira contava duas vezes (a carteira não movimenta contas, aviso que já estava na migration de investimentos). Com um número só, Início e Análises não se contradizem.
- **A carteira continua visível à parte**: `home_indicators` ainda devolve `investments` e o (i) do card mostra o valor, dizendo que fica fora da soma. A ligação conta ↔ ativo (custódia) continua pendente.
- **O Disponível não mudou** nesta PR (outra decisão pendente: tirar ou não renda fixa/variável/cripto do disponível).
- **Tabela `public."Teste1"` apagada** (criada à mão no painel de produção, vazia, com RLS e sem policies, fora das migrations): o banco só muda por migration; `drop table if exists` para a migration passar no CI/local, onde ela não existe.

## Disponível só com o dinheiro de uso no mesmo dia (#200, migration 076, 06/11/2026)
- **O Disponível do Início conta só Conta corrente, Poupança / reserva, Dinheiro (carteira) e Corretora (saldo a aplicar)**, ativas e em reais, menos as faturas de cartão fechadas a pagar (decisão do dono: "sim, pode mudar o Disponível"). Motivo: Renda fixa, Renda variável e Cripto precisam ser vendidas ou resgatadas, o que leva dias e pode dar perda; contá-las no Disponível dizia que havia dinheiro para gastar hoje que não há. Elas continuam no Patrimônio total (que não muda).
- **Os nomes dos campos não mudam** (`accounts_active`, `available`): o front e os testes continuam lendo os mesmos campos; `accounts_active` passa a significar "contas líquidas ativas" (documentado na migration e em `src/lib/indicadores.ts`). Renomear quebraria o front publicado antes da migration.
- **A Poupança / reserva fica no Disponível**: resgata no mesmo dia. A Cobertura da reserva continua usando só `savings`.

## Trocar a categoria de um crédito de cartão, mesmo em fatura paga (#202, migration 077, 06/11/2026)
- **A categoria de um crédito/reembolso de cartão (`income_credit`) pode ser trocada depois de lançado, inclusive em fatura paga e travada.** Pedido do dono: 31 créditos "Estorno de IOF" em "Outras receitas" precisavam ir para a subcategoria "Estorno de IOF" (não conta como consumo), e 14 estão em faturas pagas. Motivo para a fatura paga não impedir: a trava da 064 existe para o **total e o pago** da fatura não mudarem depois de conferidos com o banco (valores e datas); a categoria é só **classificação** — não entra em `card_months`, no saldo do cartão nem em `period_summary` — então trocá-la não quebra nada que a trava protege.
- **Só a categoria, e só por RPC.** O evento continua imutável para tudo o mais (valor, data, fatura, descrição, tipo): a brecha no guard é uma coluna, um tipo de evento e uma marca de sessão ligada só dentro de `card_credit_set_category` — o mesmo padrão que já existia para o valor da parcela (`app.card_edit`) e a âncora da dívida (`app.debt_anchor_edit`). Não se abriu grant de UPDATE na tabela para o cliente.
- **Em lote e tudo ou nada**, como `transactions_bulk_set_category`: a tela hoje troca um de cada vez (o ⋯ da linha), mas a RPC aceita a lista para os 31 de uma vez, se o dono preferir (com o "pode" dele, pela tela ou por chamada no painel; nunca por migration com dado real).
- **Só categoria de receita ativa da família.** "Sem categoria" de receita não é proibida (a mesma regra de `card_credit_income`).

## Cartões: uma página por cartão e por fatura (#203, 06/11/2026)
- **Cada cartão é uma página (`/cartoes/:id`) e cada fatura é outra (`/cartoes/:id/fatura/:mes`); a aba `/cartoes` é só a lista.** Decisão do dono: "cada cartão podia ser a sua própria página porque se não fica o extrato do cartão e lá embaixo os outros. Tinha que ser abrir fatura, ia direto pra fatura separado." Motivo: com o extrato aberto dentro do card, os outros cartões iam parar lá embaixo e o celular virava uma rolagem só; com endereço próprio, o voltar do navegador, o link direto e o título da aba passam a fazer sentido.
- **O extrato da fatura tem três blocos, nesta ordem: Pagamentos, Entradas (estornos e reembolsos), Saídas.** Pedido literal do dono: "separar pagamento quando realizasse na parte de cima, aí embaixo entradas ou estorno/reembolso, e embaixo saídas normais". O total das entradas continua vindo do banco (`card_months.creditos`); a tela não soma.
- **"Abrir fatura" leva à fatura que o pagamento quita** (a fechada mais antiga não paga) e, sem dívida, à atual — a mesma regra do "Ver fatura" da #181 (decisão do dono de 05/11). Mês sem linha em `card_months` cai na fatura mais próxima (regra da fileira de antes), e sem fatura nenhuma volta ao cartão: um link nunca abre uma página vazia.
- **Nenhum cálculo mudou**: as três páginas leem as mesmas funções (`card_overview`, `card_months`, `card_items`, créditos e pagamentos) que a tela única lia; a mudança é só de endereço e disposição.

## 07/11/2026 — Marca separada da transferência (#211)
- **Pedido do dono:** opção A da revisão de uma paleta proposta por terceiros: o marinho fica só na camada de marca (logo, títulos, cabeçalhos, boas-vindas e login). Status financeiro e transferência ficam como estão, pela #183.
- **O que foi achado antes de mexer:** o `text-marinho` do Tailwind lia `CORES.transferencia.DEFAULT`. Títulos e cabeçalhos já usavam a cor da transferência, e trocar a marca trocaria também a transferência. Não havia um "marinho de marca" próprio.
- **Decisão:** token `MARCA` (marinho `#0B1F46`, celeste `#48B5FF`) em `src/lib/cores.ts`, lido pelo `tailwind.config.js` e pela logo (`components/layout/Marca.tsx`). Os hex são os mesmos de antes: nenhuma tela muda de cor.
- **Motivo:** a cor da marca e a cor de "dinheiro que muda de conta" são coisas diferentes e precisam poder evoluir separadas. Com um token só, qualquer ajuste de identidade mexia no significado de transferência.
- **Não feito:** a paleta proposta (marinho `#0A1F44`, azul `#1E5EFF`, vermelho `#C1121F`, verde `#0B7A55`, fundo `#F6F8FC`) não foi aplicada. Os tons de status seguem a #183. O modo escuro não existe e não foi criado.
- **Testes:** `cores.test.ts` confere que o Tailwind lê `MARCA`, que o marinho passa 4,5:1 no branco e no fundo do app, que branco passa 4,5:1 sobre o marinho (barra lateral) e que o celeste passa 3:1 sobre o marinho (losango da logo).
- **Atenção:** `public/favicon.svg` repete os mesmos hex à mão (o SVG não importa código). Se a marca mudar, mudar lá também.


## 08/11/2026 — Minha Carteira, Fase 1 (em PR)
- **Decisão:** evoluir o Início para a experiência **Minha Carteira** em etapas pequenas, mantendo as rotas e os módulos completos existentes.
- **Fase 1:** cabeçalho com o título Minha Carteira, chips horizontais que navegam por âncoras locais e pontos de entrada para Contas, Cartões, Investimentos e Dívidas. A navegação usa links nativos, rolagem suave e respeita `prefers-reduced-motion`.
- **Privacidade:** reutilizar o estado global já existente em `src/lib/privacidade.ts` e o botão do `AppShell`. Não criar um estado paralelo nem duplicar o botão no cabeçalho da página.
- **Dados:** não adicionar consultas, cálculos ou migrations na Fase 1. As próximas fases devem reutilizar as RPCs e serviços existentes, com PostgreSQL como fonte de verdade.
- **Estado:** implementação em PR; ainda não integrada à `main` nem publicada em produção.

## 09/11/2026 — Funções SECURITY DEFINER executáveis por authenticated (Security Advisor)
- **Contexto:** o Security Advisor de produção aponta 69 funções `SECURITY DEFINER` executáveis pelo papel `authenticated`.
- **Decisão:** manter as 69 como estão, sem revogar `EXECUTE` e sem trocar para `SECURITY INVOKER`.
- **Motivo:** 56 são chamadas pelo app. As 13 restantes (`card_set_start`, `create_debt_installments`, `create_debt_invoice`, `debt_anticipate`, `debt_bill`, `debt_loan_event`, `debt_return`, `delete_household`, `leave_household`, `reconcile_account`, `reconciliation_undo`, `recurrence_end`, `remove_member`) aparecem em testes pgTAP que as chamam como usuário autenticado, e a lista esperada do `00_audit` as trata como API. `leave_household` é chamada por `remove_member`, e `delete_household` é a exclusão da família. Revogar exigiria mudar testes e o `00_audit` no mesmo PR.
- **Reavaliar** se alguma delas deixar de ter teste ou de ser exposta a usuários.

## 10/11/2026 — Recorrência no cartão (dono)
- Ocorrências de cartão devem aparecer na fatura "enquanto eu não cancelar" (janela móvel, como a conta) e, ao mudar o dia ou cancelar, perguntar "só esta" ou "esta e as próximas", como o Organizze. Motivo: hoje só viram item no dia e o dono não consegue ajustar antes. Plano em `28 - Recorrência no cartão estilo Organizze (plano).md`; falta decidir se o item futuro ocupa o limite.

## 10/11/2026 — Recorrência no cartão: itens agendados (dono)
- As recorrências de cartão ficam lançadas nas faturas futuras e entram no total da fatura; só ocupam o limite quando a fatura anterior fecha (só recorrência; parcelado segue ocupando desde a compra). Motivo: é como o Organizze faz e o dono planeja pela fatura futura. Horizonte de 12 meses renovando, sem botão "Lançar", cancelar "esta e as próximas" mantém o que já virou parcela. Em aberto: editar o dia depois de virar parcela ("talvez"). Provisório: fatura paga travada empurra para a seguinte ("vamos testar"). Desenho: tabela `card_scheduled_items` (doc 28).

## 10/11/2026 — Barra lateral com as telas frequentes (dono)
- Recorrentes, Contas, Categorias, Dívidas, Reservas e Bens voltam para a barra lateral do computador; o menu do perfil fica só com o que é raro (Família, Exportar, Preferências, Sair). Motivo: o dono não achava onde lançar assinatura de cartão porque Recorrentes estava escondida no menu do perfil. Substitui a decisão do "acesso rápido" com 8 itens.

## 10/11/2026 — Cache das consultas com TanStack Query, só no Início (dono)
- **Adotar `@tanstack/react-query`**, contido no Início e em Análises por enquanto. Motivo: mostrar o valor guardado enquanto revalida, evitar pedidos repetidos e cancelar pedido em voo, feito à mão, vira um mini-framework frágil. As outras telas seguem como estão até validarmos.
- **Cache só em memória.** Nada de saldo, dívida ou fatura gravado no aparelho (navegador compartilhado ou inspecionado exporia o patrimônio da família). F5 ou aba nova mostra "Carregando…"; navegar pelo app e voltar ao Início é instantâneo. Persistir no aparelho fica para depois, se o dono decidir.
- **`staleTime: 0`**: o guardado aparece na hora, mas toda volta à tela revalida no banco. Número financeiro não fica congelado.
- **Chave com seção, família, mês e dia**; ao sair da conta o cache é limpo.
- **Tarefas automáticas**: falha continua virando aviso na tela; se gravaram algo, chamam `invalidarDadosHome`.
- O cache não resolve a primeira carga: a função `get_home_decision_month` (7,7 s de média) precisa de `EXPLAIN (ANALYZE, BUFFERS)` e correção no banco (ver "40 - Pendências").

## 10/11/2026 — Desempenho do Início: cortar trabalho repetido antes de reescrever a conta do cartão (dono)

O dono autorizou o `EXPLAIN (ANALYZE, BUFFERS)` em produção e a investigação. Resultado (uma execução, cache quente, com RLS): `get_home_decision_month` levou 3,75 s lendo ~527 mil páginas, tudo da memória, num banco com ~4 mil lançamentos. Não é disco nem índice: é trabalho repetido.

- **Feito agora (sem mudar regra de valor):** (A) a matriz chama a conta de faturas uma vez por cartão e por data de corte distinta; (B) o Início usa os indicadores que `get_home_decision_month` já devolve em `treasury` quando a data de corte é hoje, em vez de chamar `home_indicators` de novo; se a decisão falhar ou o corte for outro, pede à parte como antes.
- **Adiado de propósito:** reescrever `private.card_months_as_of` (3 subconsultas por parcela, ~120 ms por cartão). É a conta oficial da fatura e acabou de passar pelas 4 etapas da recorrência; só com medição por dentro e comparação linha a linha.
- **Corrida corrigida junto:** `invalidarDadosHome` durante a primeira carga não refazia a leitura (o TanStack reaproveita a busca em curso quando ainda não há dado). Agora cancela a primeira carga em andamento e lê de novo.

## 10/11/2026 — Conta da fatura: reescrever a soma antes de mexer na política de segurança (dono)

O perfil de `card_months_as_of` (cartão com ~4,7 mil parcelas) mostrou que o custo é quase todo das 3 buscas por parcela (~13,5 mil por chamada), com a política de linha (`is_member` por linha) encarecendo cada uma. Em banco local: reescrever a soma corta ~50%; trocar só a política corta ~50%; juntas, ~90%.

- **Feito:** a reescrita da soma (migration `20261110070000`), por ser verificável por comparação de saída com a função antiga e não mexer em segurança.
- **Adiado de propósito:** reescrever as políticas de `debt_events`/`debt_installments` (`household_id in (select private.my_households())`). Mexe em segurança entre famílias, o padrão se repete em ~60 políticas e o ganho adicional só vale a pena se, depois de aplicar a reescrita, o Início ainda estiver lento. O protótipo local manteve o isolamento (A, B e quem não é da família veem o esperado; membro removido deixa de ver na hora), mas não testou o ramo `service_read`.

## 10/11/2026 — Início enxuto; o resto vai para Análises (dono)

Pedido do dono, com prazo de uso em 20/11/2026: o Início fica só com **Minha Carteira** (ele escolheu manter o topo inteiro: cabeçalho, Dinheiro Livre, atalhos e os 7 indicadores), **Minhas contas**, **Meus cartões**, **Maiores gastos**, **Receitas a receber** e **Despesas a pagar** ("receitas a pagar" lido como despesas a pagar). "O restante realoca": ele escolheu **Análises** como destino.

- **Foram para Análises:** os avisos do topo, "Vencidos e precisam de atenção", "Orçamentos do mês" e "Últimos lançamentos". Análises passa a consultar o que eles precisam (contas para nomear as pontas de transferência, lançamentos, categorias, vencidos, orçamentos e avisos), cada consulta opcional: se uma falhar, só o bloco dela some, e o aviso de vencidos indisponíveis continua.
- **Saíram sem destino:** "Meus investimentos" e "Empréstimos e dívidas" do Início, que eram só um texto "será integrado nas próximas etapas" e um link para a tela completa (os dois estão na barra lateral). Os atalhos de Investimentos e Dívidas do topo saíram junto (apontavam para esses cartões).
- **Despesas a pagar também saiu do Início** (pedido do dono logo depois, 10/11/2026: "o card contas a pagar pode sair"); o Início deixa de consultar as saídas planejadas. Ele também disse que Últimos lançamentos, Meus investimentos e Empréstimos e dívidas "podem sair": os dois últimos já saíram; Últimos lançamentos ficou em Análises (leitura mais estreita de "dashboard" = Início), a confirmar.
- **Risco aceito:** os avisos de vencidos e de faturas deixam de estar na primeira tela que o dono vê. Se ele sentir falta, a alternativa barata é voltar só a faixa de avisos ao Início.
- **Efeito colateral bom:** o Início deixa de fazer 4 consultas (vencidos, avisos, orçamentos e lançamentos), inclusive `home_alerts`, uma das mais pesadas.

## 10/11/2026 — A faixa de avisos e os Últimos lançamentos saem de vez (dono)

O dono viu em produção a faixa "Contas a pagar — Você tem 1 conta a pagar no total de R$ 60,00 nos próximos 7 dias" e pediu que saísse, e repetiu que "Últimos lançamentos também pode sair". Na #265 eu os tinha movido para Análises em vez de apagá-los; ele queria fora do app (Lançamentos continua listando tudo).

- **Removidos** do Início e de Análises: a faixa de avisos (`AvisosInicio`, `avisosDoInicio`) e o card Últimos lançamentos. Análises deixa de consultar lançamentos e `home_alerts`.
- **Mantidos:** Vencidos e Orçamentos do mês em Análises (ele não pediu para tirar); a RPC `home_alerts` continua no banco porque `get_home_decision_month` a usa por dentro.
- **Risco aceito:** sem a faixa, nada avisa de conta a pagar nos próximos 7 dias, de fatura perto de vencer nem de receita a receber; só os Vencidos de Análises (itens que já passaram da data). Se ele sentir falta, a faixa pode voltar com outro formato.

## 10/11/2026 — Lançamentos no visual do Organizze, em três etapas (dono)

Pedido do dono, com prints do "Fluxo de caixa" do Organizze: página limpa com os lançamentos separados por dia, botão de filtrar em cima, separar o período, selecionar lançamentos, botão para lançar e rodapé com o que entrou e saiu.

- **Computador:** lista por dia, igual ao celular (a tabela sai), com seleção em massa (etapa 2).
- **Rodapé em regime de caixa**, como no Organizze: a fatura conta no vencimento, igual à linha da fatura na lista e ao Relatório Entradas x Saídas com "Pagos e não pagos". Os números vêm de `cash_flow_series` (uma linha "total" do mês, com e sem os não pagos); o front não soma nada. Isso troca o critério dos totais desta tela: antes eram os de `period_summary` (compra no fechamento da fatura).
- **Período livre já** (etapa 3), além do mês.
- Etapa 1 (#268): topo com Filtrar, botão "+" flutuante e rodapé. O rodapé segue só o filtro de conta (o banco não filtra por tipo/categoria nessa função; com filtro de conta não devolve saldo); com tipo ou categoria, avisa em vez de mostrar um número que não seria o filtrado.
- Regra 50-30-20 sai do app (#275, dono, 10/11/2026: "acabar com isso"): só 22 de 132 categorias de despesa tinham grupo, e o relatório depende de classificar uma a uma. Sai a tela; a coluna e a função ficam no banco, sem migration, para não perder a classificação e poder voltar sem custo. Orçamentos cobre o "quanto posso gastar".
- Contas (#274): o seletor "Filtrar por etiqueta" vai para a tela de filtros compartilhada, ao vivo, porque só esconde contas da lista.
- Categorias com linha limpa (#278, dono, 10/11/2026): as ações saem da linha e vão para a folha de edição. "Não conta como consumo" quase nunca se usa (quitação, empréstimo, repasse) e, num botão em cada linha, só ocupava espaço e confundia.
- Seletor de categoria em folha (#276, dono, 10/11/2026, print do Organizze): um componente só (`SeletorCategoria`) troca o seletor nativo nos formulários de lançamento, compra no cartão, cobrança agendada, crédito do cartão e recorrente. "Criar categoria" entra (resposta do dono) só onde o formulário consegue acrescentar a categoria nova à sua lista (lançamento, compra no cartão, recorrente); cria só categoria principal. A ordem é a mesma do seletor antigo (`opcoesDeCategoria`). Orçamentos continua com o seletor nativo.
- Investimentos (#273): os dois seletores (Macroclasse e Subclasse) vão para a tela de filtros compartilhada, ao vivo como Lançamentos, porque só filtram a lista na tela.
- Tela de filtros compartilhada (#272): a casca, os chips e os cartões de filtro saíram de Lançamentos para `components/ui/TelaFiltros.tsx`, usada também no Entradas x Saídas. O Entradas x Saídas continua em rascunho (Aplicar), porque cada toque ali consulta o banco; Lançamentos segue ao vivo.
- Filtros em tela cheia (#271): a tela de filtros é tela inteira, como no Organizze, com as cores do app. Cartão de crédito não tem lançamento próprio (a compra vive na fatura), então filtrar por cartão mostra só as faturas dele; situação, fixos e parcelados valem só para lançamentos (fatura, dívida e contrato somem com eles). O rodapé segue só o filtro de conta e avisa dos outros.
- Etapa 3 (#270): o período da lista é o mesmo seletor do relatório (`SeletorPeriodo`), não um seletor de mês novo: um só jeito de escolher período no app. As consultas de lançamentos, faturas, créditos e dívidas passaram a receber o intervalo (`*NoPeriodo`); as versões por mês continuam para o Calendário e não mudam.
- Etapa 2 (#269): a tabela do computador saiu; a seleção mora num modo ligado pelo ⋯ do topo ("Selecionar lançamentos"), com a caixa no lugar do ícone e sem o ⋯ de cada linha enquanto ligado (evita tocar a ação errada). Ficou de fora o que só a tabela tinha: ordenar por valor e a coluna Conta. Fatura, compra de cartão, dívida e contrato continuam sem caixa (não são `transactions`).


## 10/11/2026 — Investimentos: três baldes por liquidez (opção C, dono)
- **Decidido:** o dinheiro da família passa a ser lido em três baldes, com a liquidez dita em cada item: **Disponível** (conta corrente, poupança, dinheiro, saldo na corretora), **Investimentos líquidos** (renda fixa resgatável, renda variável, cripto, moeda) e **Restrito** (previdência, FGTS). O Patrimônio é a soma dos três, com a quebra à vista.
- **Motivo:** previdência e FGTS não viram dinheiro rápido; somados ao disponível dão falsa expectativa de saldo. É também o que `docs/ARQUITETURA-PATRIMONIO.md` já pedia (liquidez explícita por produto).
- **Regra contra dupla contagem:** cada aplicação vive numa conta **ou** num ativo da carteira, nunca nos dois.
- **Referência de tela:** o dono quer a página Investimentos no formato de um painel de carteira (total, investido, lucro em aberto, proventos, alocação por classe, tabela de posições).
- **Primeiro passo (#279), sem mexer em número:** "Disponível" de Análises virou "Contas (todas)" e "Patrimônio em <moeda>" da carteira virou "Valor de mercado em <moeda>".
- **Ainda não decidido:** o destino das contas antigas de investimento, a moeda das contas em dólar e euro e a lista real de ativos (ver `40 - Pendências`).

## 10/11/2026 — O Patrimônio volta a somar a carteira (revoga a #196, dono)
- **Decidido:** Patrimônio = contas + crédito no cartão + bens + **carteira de investimentos em reais** − dívidas, no Início e em Análises (migration 099). O Disponível não muda.
- **Motivo:** com os investimentos saindo das contas e indo para a carteira (opção C), o patrimônio encolheria se a carteira ficasse de fora.
- **O que se perde:** a proteção da 075 contra dupla contagem. A mesma aplicação cadastrada como conta e como ativo conta duas vezes; o banco não tem como saber. A regra passa a ser de uso (conta **ou** carteira) e o (i) do Patrimônio avisa.
- **Liquidez:** atributo atual do ativo (`liquid` ou `restricted`), sem histórico. Restrito conta no patrimônio e nunca no Disponível.
- **Respostas do dono no mesmo dia:** as contas Nomad em dólar e euro têm o saldo digitado em moeda estrangeira (hoje aparecem como reais: recriar na moeda certa); a carteira começa da posição de hoje, sem importar histórico; cotação automática antes de 20/11 só se couber; as contas antigas migram depois da regra nova.
- **Conta arquivada continua no patrimônio** (o saldo segue lá). Migrar para a carteira exige zerar o saldo da conta, não só arquivar.

## 10/11/2026 — Contas Nomad em dólar e euro: ficam em reais por enquanto (dono)
- **Fato conferido:** as transferências do BB, Caixa, Inter e Nubank para a Nomad Dólar e a Nomad Euro foram lançadas em **reais** (o dono conferiu uma de 2.518,37 no extrato). O saldo dessas contas é o **custo em reais** do que foi enviado, não o valor em dólar ou euro. As contas de origem estão certas.
- **Decidido (opção A, agora):** o dono troca o tipo das duas contas de Conta corrente para **Renda variável**, na tela de Contas. Saem do Disponível e ficam no Patrimônio pelo custo em reais. Sem código.
- **Depois (opção B):** dólar e euro viram ativos da carteira (quantidade em moeda × cotação do dia, cotação pela PTAX do Banco Central), o que exige mover o saldo de uma conta para a carteira sem virar despesa; a mesma peça resolve as contas antigas de investimento.
- **Por que não recriar em USD/EUR já:** o banco recusa transferência entre moedas diferentes (056) até existir cotação, e o histórico de transferências ficaria sem par.

## 10/11/2026 — Carteira como conta interna (dono)
- **Decidido:** aporte e resgate são transferências para uma conta interna "Carteira de investimentos", fora de todas as somas; contas antigas de investimento vão para a carteira por "Mover para a carteira" (cria o ativo, zera a conta sem despesa e arquiva). Detalhes em `27 - Investimentos vinculados a conta`.
- **Motivo:** com o patrimônio somando a carteira (099), mandar o dinheiro para uma corretora comum contaria duas vezes; transferência já é o caminho que nunca vira receita nem despesa.
- **Escolhas do dono:** conta na compra é opcional; operações antigas não mudam; corretora segue no Disponível; só reais na primeira versão.

## 10/11/2026 — Tracejado do orçamento: "fatura a fechar", não "não pago"
- **Pedido do dono:** mostrar na barra do orçamento os gastos de cartão já lançados e ainda não pagos, tracejados.
- **O que o banco permite sem mudar número nenhum:** o orçamento conta o cartão pelo fechamento da fatura. Fatura fechada (paga ou não) já está no gasto. O tracejado mostra o cartão lançado em fatura que ainda não fechou; por isso o rótulo é "Cartão lançado, fatura a fechar".
- **Se o dono quiser literalmente "não pago"** (fatura fechada e não paga também tracejada), é preciso partir o gasto pelo pagamento da fatura, o que muda números e telas: decisão à parte.
## 10/11/2026 — Investimentos na barra de baixo, no lugar de Orçamentos (dono)
- **Decidido:** no celular, a barra de baixo fica Início, Lançamentos, Cartões, Investimentos e Mais. Orçamentos vira um dos 4 atalhos do "Mais", no lugar de Categorias (que segue na lista).
- **Também decidido (a partir de prints da XP):** a tela de Investimentos ganha o topo "Investido / Parado na corretora / Investir / Resgatar" e o bloco "Minha carteira" (Classe, Liquidez, Ativos). Ficaram de fora, de propósito: rentabilidade e variação por classe (sem histórico completo, sairiam enganosas, como no próprio print da XP), proventos como se fossem classe e um total investido + corretora somado na tela (os dois números vêm do banco e aparecem lado a lado).

## 10/11/2026 — Dívidas: tela enxuta e amortização com FGTS (dono)
- **Tela:** cada dívida numa linha, como a lista de contratos do banco (print do dono): nome, tipo, credor e forma; saldo devedor; parcela, restam e próxima; "Confirmar parcela"; ações no ⋯; o resto em Detalhes; a agenda completa recolhida.
- **FGTS:** amortização extra pode ser registrada sem conta ("Nenhuma (FGTS ou fora do app)"): só a dívida cai. Com conta, o principal pago continua contando como despesa do mês (regra da 046); sem conta, não, porque o dinheiro não passou pelas contas do app.
- **Cadastro feito pelo assistente a pedido do dono (10/11/2026):** Consignado Caixa e Financiamento imóvel, pelas mesmas funções do banco da tela de Dívidas, com o usuário do dono. Valores tirados do contrato e da planilha de evolução da Caixa.

## 10/11/2026 — Proteção contra senha vazada fica desligada (risco aceito)
- **Fato:** o Supabase só liga a checagem no HaveIBeenPwned no plano Pro; o painel recusou no plano gratuito ("available on Pro Plans and up").
- **Decidido:** não pagar o Pro só por isso. O app é usado só pela família; o ganho é pequeno perto do custo mensal.
- **Compensação:** senha mínima de 12 caracteres com maiúsculas, minúsculas, números e símbolos (configuração gratuita, na mesma tela), senha única por pessoa, guardada num gerenciador de senhas.
- **Consequência:** o aviso `auth_leaked_password_protection` continua no Security Advisor de propósito, como os SECURITY DEFINER da #234. Rever se o projeto mudar para o Pro.

## 10/11/2026 — Amortização extra: o dono informa se reduziu o prazo ou a parcela (dono)
- **Pedido:** em todos os contratos a amortização pode ser abatida no prazo (mesma parcela) ou na parcela (mesmo prazo).
- **Decidido (opção A):** o app **não calcula**. Depois da amortização o formulário pergunta "reduziu o prazo" ou "reduziu a parcela" e pede o número novo, tirado do extrato ou da simulação da Caixa; o banco só grava e refaz as parcelas futuras (migration 103). Sem escolha padrão: o dono marca a que o banco usou.
- **Motivo:** o financiamento é SAC (parcela cai todo mês) e há seguros, tarifas e TR; uma fórmula do app divergiria do banco.
- **Limite conhecido:** a agenda do app usa parcela fixa; na SAC a parcela real cai todo mês. Corrigir ao confirmar cada parcela (já está em `40 - Pendências`).

## 10/11/2026 — Conta é só a conta corrente; o que rende é investimento, mesmo que se use (dono)
- **Decidido pelo dono:** nas contas ficam a conta corrente e a carteira; cofrinho, CDB, reserva, corretora e previdência são investimento, mesmo quando o dinheiro vai e volta toda semana.
- **Como o app sustenta isso sem contar duas vezes:** aporte e resgate são transferências com a conta interna "Carteira de investimentos" (migration 100), fora de todas as somas. Rendimento entra por "Registrar avaliação", não por receita.
- **O que faltava (migration 104):** aporte e resgate só pelo valor. O banco converte reais em unidades pelo valor atual do ativo, como a cota de um fundo; quem usa nunca vê unidade nem preço em ativo sem ticker.
- **Regra de tela que saiu da revisão de dinheiro:** ativo sem ticker é só por valor; com ticker, quantidade e preço (podendo usar valor). Motivo: num ativo sem cota, "1 × R$ 500" depois de uma avaliação vira o preço da avaliação e o patrimônio sobe num número que ninguém digitou.
- **Preço da escolha, avisado ao dono:** o Disponível passa a mostrar só as contas correntes; o dinheiro "à mão" é Disponível + investimentos líquidos (já aparecem separados). O rendimento só aparece quando a avaliação é registrada.
- **Ordem combinada:** (1) esta função; (2) "Aporte" e "Resgate" no Novo lançamento; (3) instituição por ativo (XP, Mercado Pago), para ver a corretora separada por ativos; (4) arrumar as contas: arquivar as zeradas e mover para a carteira as que têm saldo, uma a uma com o "pode" do dono.

## 10/11/2026 — Investimentos em cartões e tabela; instituição é um campo do ativo (dono, #297)
- **Pedido do dono**, com um desenho: cartões Carteira, Aportado, Rendimento e Proventos no mês, e uma tabela "Posições" com aportado, valor atual e rendimento, e "classe · instituição" embaixo do nome.
- **Decidido pelo dono:** o cartão e a linha de proventos **somem quando não há provento** no mês (renda fixa não paga provento mensal: o juro fica no valor do título).
- **Instituição é texto livre no ativo**, não um cadastro à parte nem a conta da corretora: o cofrinho e a previdência não têm conta no app, e um cadastro de instituições seria uma tela a mais para manter. Preço da escolha: grafias diferentes ("XP" e "xp") viram duas linhas; a tela sugere as já usadas.
- **"Aportado" é o custo de aquisição do que ainda está investido** (custo médio, que o banco já calculava); "Rendimento" é valor de hoje menos esse custo. **Não é "quanto saiu do bolso"**, como dizia o desenho: pôs 1.000, passou a valer 1.100, resgatou 550 → a tela mostra aportado 500 e rendimento 50 (a outra metade do ganho saiu no resgate). A revisão de dinheiro da #297 pegou o rótulo errado antes do merge; a tela agora diz "custo do que está investido". Mostrar o total que já saiu do bolso e o ganho já resgatado pede função nova no banco e fica como decisão do dono (ver `40 - Pendências`). O percentual ao lado é rendimento ÷ aportado e leva sempre o rótulo "sobre o aportado": não é rentabilidade (não considera datas dos aportes) e não se compara com CDI.
- **Todos os totais vêm do banco** (migration 106 para proventos por moeda e valor por instituição); a linha Total da tabela some com filtro, porque o total do banco é da carteira inteira.
- **Categoria no cadastro do ativo (pedido do dono, mesma data):** a lista é a que o dono mandou (Ativos Brasil, CDB/LCI/LCA/LC/RDB, Tesouro Direto, Fundo de Investimento, Internacionais, Criptomoedas, Debêntures). Ela é só o jeito de escolher: grava a classe que o banco já tem e sugere a subclasse, sem migration e sem mudar alocação, macroclasse nem filtros. "Outros (previdência, FGTS)" foi acrescentado porque a previdência já está na carteira e não cabia em nenhuma das sete; o dono pode mandar tirar. **Na #299 o dono completou a lista com Moedas e Ativos Personalizados:** "Outros" saiu, e previdência e FGTS viraram tipos de Ativos Personalizados (o padrão é "Personalizado", sem subclasse). As duas gravam a classe "Outros" do banco.
- **Mapa que o app usa:** Ação e BDR → Ações (classe); ETF → ETFs; FII e FI Agro → FIIs / REITs; FIDC e fundo → Fundos; CDB, LCI, LCA, LC, RDB, Tesouro e debênture → Renda fixa; cripto → Criptoativos. FI Agro como FII e FIDC como fundo são escolhas minhas (do assistente), não do dono.

## 10/11/2026 — Outros desenhos do dono (Contas e Lançamentos): o que vale (dono)
- **Cor:** segue a regra do app (#183): ganho em azul, verde só para planejado. Os desenhos usavam verde no rendimento.
- **Proventos mensais em Tesouro e CDB** nos desenhos eram simulação; a tela só mostra provento que existe.
- **Investimento continua fora de Contas** (decisão de 10/11 mantida): o "saldo consolidado" do desenho não soma a carteira.
- **Total convertido em reais (dólar e euro):** o dono quer o app preparado para isso. Depende da cotação PTAX (multimoeda F4); até lá, cada moeda aparece com o seu total.
- **Ainda sem resposta do dono:** filtros de Lançamentos (tela cheia, como ele pediu na #271, ou na própria tela, como no desenho) e se Contas e Cartões viram uma tela só.

## 10/11/2026 — Filtros: tela cheia só no celular (dono, #300)
- **O dono reclamou** que em Relatórios o filtro "fica enorme": no computador a tela de filtros ocupava o monitor inteiro para dois grupos de opções.
- **Decidido:** no computador os filtros abrem num painel no centro, do tamanho do conteúdo, como a Folha. No celular e no iPad em retrato continua a tela cheia que o dono pediu na #271 ("como no Organizze").
- **Vale para os quatro filtros** (Relatórios, Lançamentos, Contas, Investimentos): é o mesmo componente, e tratar só Relatórios deixaria os outros três com o mesmo problema.

## 10/11/2026 — "Aportado" é o que pôs menos o que tirou; "Rendimento" conta o que já resgatou (dono, #298)
- **Decidido pelo dono** ("pode fazer em PR separada"), depois de ver que o custo médio fazia o rendimento mostrado cair a cada resgate do cofrinho.
- **Como:** função nova no banco (migration 107) com tudo o que entrou, tudo o que saiu e o ganho total. Carteira = Aportado + Rendimento, no centavo.
- **Por que líquido e não "tudo o que já aportei":** num cofrinho de onde o dinheiro entra e sai toda semana, a soma bruta dos aportes cresce sem parar e não diz nada. O bruto aparece na nota ("Pôs X · tirou Y") quando houve resgate.
- **Preço da escolha, avisado ao dono:** quem resgata mais do que aportou fica com aportado negativo (é verdade: já tirou mais do que pôs). E o percentual some quando há resgate, porque rendimento ÷ aportado líquido deixa de querer dizer alguma coisa; rentabilidade de verdade pede cálculo no tempo e fica para depois.
- **O que não muda:** `investment_portfolio` e `investment_totals` (custo médio) continuam como estão e seguem sendo usados no patrimônio, no gráfico e na alocação.

## 10/11/2026 — Desenho novo de Investimentos: o que entra e o que não (dono, #301)
- **Entra:** botões em cada ativo (abrem as folhas de sempre, já no ativo), alocação em barra por subclasse no lugar da rosca da aba Classe (o mesmo número não aparece duas vezes) e filtros em chips na própria tela. O dono viu as capturas do protótipo e disse "pode".
- **Não entra, e por quê:** cartões por ativo no lugar da tabela (a tabela foi pedida na #297; seria o terceiro estilo da tela em dois dias); "rendimento do dia" (sem cotação automática seria sempre R$ 0,00); "patrimônio financeiro consolidado" (duplica o Patrimônio do Início, e "Patrimônio" fica só no total); ativo vinculado a uma conta (cada aporte já diz de qual conta saiu; vincular voltaria ao modelo de investimento como conta).
- **Cor da barra:** segue a macroclasse (Renda fixa, Renda variável, Fundos e outros), nunca a posição na lista; as subclasses de um grupo têm a mesma cor e se distinguem pela legenda (não há cor validada para cada subclasse).

## 10/11/2026 — Cotação: PTAX do Banco Central, buscada pelo próprio banco de dados (dono, #302)
- **O dono pediu** o "≈ R$" ao lado do dólar e do euro ("nos preparar para esse avanço" e, depois, "sim" para a PTAX).
- **Fonte:** API PTAX do Banco Central (`olinda.bcb.gov.br`), oficial, gratuita e sem chave; cotação de **compra** do boletim de **fechamento** (decisão de 04/11/2026). O Google Finance foi descartado: não tem API pública, e a ajuda do próprio Google diz que os dados da função de planilha não podem ser lidos por API.
- **Quem busca:** o próprio Supabase, com as extensões `http` (chamada web) e `pg_cron` (agendamento), numa migration revisável e testada. A extensão `http` fica num schema próprio (`fx_http`), fechado ao app: no schema `extensions` do Supabase, `anon` e `authenticated` teriam acesso e poderiam mandar o banco chamar qualquer endereço (achado pela revisão de segurança da #302). Um job por moeda, e a busca que falha levanta erro, para o agendamento aparecer como falho em vez de "ok" com zero cotações. Descartados: Edge Function (deploy à parte e segredo); GitHub Actions gravando com a senha do banco (usaria a senha das migrations para gravar dados todo dia); o navegador buscando direto (depende de o BCB aceitar chamadas do site e grava dado vindo do aparelho).
- **Só para mostrar:** o convertido aparece ao lado do valor na moeda original, com a cotação e a data. Nenhum total (Disponível, Patrimônio, relatórios) passa a somar moedas. O total convertido fica para quando o dono decidir onde ele aparece, para não virar mais um número repetido.
- **Ações e FIIs (brapi):** ficam para depois; exigem conta e chave de um serviço de terceiros.

## 11/11/2026 — Cotação de ações e fundos imobiliários pela brapi; câmbio só pela PTAX (dono, #305)
- **Câmbio:** "só pela PTAX" (dono). A proposta de usar outra API para dólar e euro foi descartada: o app já tem a PTAX oficial no banco, e duas fontes dariam dois números na mesma tela.
- **Renda variável brasileira:** brapi.dev ("pode seguir com a brapi"). O Google Finance segue descartado (sem API; os termos proíbem copiar e redistribuir). Plano gratuito da brapi: 15.000 chamadas por mês, 1 código por chamada, atraso de cerca de 30 minutos; o uso previsto é de poucas centenas por mês.
- **Qual preço vale** ("continuar com seu plano"): entre o valor digitado ("Atualizar valor") e a cotação da bolsa, vale o mais recente; no mesmo dia, o digitado. Assim a correção manual continua existindo.
- **A cotação é uma escolha por ativo, não uma dedução pelo código.** Motivo: ativo lançado "só pelo valor" guarda 1 unidade (ou frações) no lugar das cotas; multiplicar isso pelo preço da bolsa faria o valor desabar. Por isso nenhum ativo existente muda sozinho, o banco só deixa ligar em ativo sem fração de cota, e ativo ligado deixa de aceitar "só o valor". No cadastro de ativo novo com código da B3 a opção já vem marcada.
- **Onde fica a chave:** no cofre do Supabase (Vault), segredo `brapi_token`, posta pelo dono no painel. Nunca no chat, no código, em variável do front, em URL ou em log.
- **Falha não é silenciosa:** sem chave, chave recusada ou cota esgotada, a busca levanta erro (o cron mostra "failed") e a tela avisa quando o preço de um ativo ligado fica mais de 4 dias corridos parado.
- **Fica de fora:** proventos automáticos (na brapi são do plano pago), ações e REITs do exterior (outro provedor, a validar) e cotação retroativa (o histórico usa a cotação a partir do dia em que a busca começa).
- **Ativo lançado "só pelo valor" não liga a cotação (opção B, dono, 12/11/2026).** Entre pedir a quantidade de cotas ao ligar (A, recomendada) e só ligar o ativo que nunca teve lançamento só pelo valor (B), o dono escolheu a B. Motivo registrado: o ativo pelo valor guarda cotas escondidas (1 unidade pelo valor, ou frações) e multiplicar pela cotação faria o valor despencar; a B recusa de vez em vez de pedir um número que a pessoa pode errar. Custo aceito: quem quiser a cotação num ativo assim lança de novo com a quantidade real.

## 11/11/2026 — Erro numa busca de cotação não derruba a rodada inteira (revisão da #305)
- **Antes:** um código com resposta estranha, timeout ou 5xx levantava erro e desfazia a rodada toda, inclusive as cotações boas; e um papel digitado por outra família bloqueava todos. **Agora:** erro de um código só conta como erro dele; a rodada segue e o retorno diz quantos deram certo, quantos não tiveram cotação e quantos com erro.
- **Continua parando a rodada inteira:** 401, 403 e 429 (chave recusada ou cota esgotada, em que seguir não adianta), e a rodada em que **nenhum** código deu certo (aí o cron mostra "failed").
- **Teto:** até 200 códigos por rodada, com o que sobrar informado no retorno. O alfabeto deixou de decidir silenciosamente quem fica sem cotação.
## 11/11/2026 — Cartão: mudar a fatura de um pagamento e de parcelas (dono, #306)
- **Pedido:** um pagamento que caiu numa fatura, mas deveria ser na seguinte, e parcelas futuras que o dono quer lançar em outra fatura, sem excluir e lançar de novo.
- **Pagamento: mover, não reabrir.** O mesmo pagamento passa a quitar outra fatura; data, valor e conta não mudam (o extrato continua batendo). A alternativa (reabrir e lançar de novo) foi descartada pelo dono.
- **Fatura paga continua travada.** Nem como origem nem como destino; o dono não quis abrir exceção para reabrir fatura paga (a trava existe desde 05/11 para o histórico bater com o extrato). Consequência aceita: pagamento numa fatura já paga não muda pelo app.
- **Parcelas (próxima etapa):** o dono escolhe parcela por parcela e o destino pode ser qualquer fatura aberta ou futura. Só parcela ainda não cobrada muda; fatura paga continua travada.
- **Pagamento cuja fatura some: corrigir na causa (opção B).** A revisão achou que o pagamento movido para fatura aberta ou futura ficava sem contar se a fatura perdesse as parcelas. Entre (A) limitar o destino a fatura fechada a pagar e (B) corrigir o cálculo das faturas, o dono escolheu B: o pagamento de um mês que sumiu vira adiantamento. Motivo: mantém o destino livre que o dono pediu e conserta também qualquer caso antigo igual.
- **Pagamento cuja fatura some e depois volta: soltar de vez (opção 1, dono, 12/11/2026).** A segunda revisão mostrou que, com só o adiantamento da opção B, o mês podia voltar com uma compra nova e a fatura paga voltava a "a pagar". Escolhido soltar o pagamento da fatura quando ela some (vira adiantamento de vez), em vez de aceitar o caso (2) ou limitar o destino a fatura fechada a pagar (3, que mataria o caso do pagamento no dia do fechamento).
- **"Pagar fatura" depois de mover um pagamento:** sugere o aberto da fatura fechada quando ele é maior que a dívida do cartão (o pagamento movido deixa a dívida menor), e explica a diferença. "Reabrir fatura" em fatura aberta continua como era (comportamento antigo, com teste e confirmação); não foi mudado sem o dono.

## 12/11/2026 — Cartão: a pessoa da despesa muda depois, inclusive em fatura paga (dono, #309)
- **Pedido:** "não consigo alterar os lançamentos passados com quem da família gastou".
- **Apuração:** lançamento de conta já trocava a pessoa pela edição normal (o gatilho de período só recusa o que mexe em saldo); a parcela de cartão não tinha caminho.
- **Compra inteira, não parcela a parcela.** A pessoa é por parcela no banco, mas a classificação é da compra (todas as parcelas do mesmo `plan`), como na criação. Motivo: trocar só uma parcela deixaria a compra dividida e o relatório por pessoa confuso.
- **Fatura paga e travada não impede:** é só classificação analítica (nada entra em `card_months`, saldo ou `period_summary`), a mesma lógica de trocar a categoria de um crédito (077). A trava da 064 protege total e pago, não quem gastou.
- **Pessoa inativa:** só se já for a atual (histórico preservado); nunca para uma nova atribuição (regra da 083).
- **Leitura sem mexer em `card_items`:** a tela lê `person_id`/`is_shared_expense` direto de `debt_installments` (RLS da família) só na página da fatura. Evitou recriar uma função de leitura que outras PRs também mexem.
## 12/11/2026 — Cartão: enviar parcela para a fatura anterior ou próxima (dono, #310)
- **Parcela por parcela, não a compra inteira.** Só parcela ainda não cobrada; fatura paga continua travada (nem origem nem destino, sem reabrir). Destino é a fatura vizinha. Motivo: é o que o Organizze faz e não cria evento nenhum.
- **Muda o mês da despesa:** a despesa conta no mês da fatura, então mandar para outra fatura move a despesa de mês nos relatórios por fatura. É o efeito esperado. Relatórios por data da compra ou da parcela não mudam.
- **Também fechada a pagar é recusada**, não só a paga: a parcela dela já foi ou vai ser cobrada no fechamento.
- **Parcela com estorno ou cancelamento, mesmo parcial, não muda** (como a edição de valor). Mais simples e seguro; se o dono quiser, abre-se depois.
- **Sem confirmação na tela:** não cria lançamento e dá para mandar de volta. A tela avisa para onde a parcela foi.
- **A parcela leva os dias de fechamento e vencimento do mês de destino**, para o vencimento da fatura sair certo depois de uma troca de dias do cartão.

## 12/11/2026 — Recorrentes: campo de natureza próprio (dono, #314)
- **Decisão do dono:** a natureza (custo fixo, assinatura ou app, gasto variável, ressarcimento a receber) é um **campo escolhido por ele**, não derivado do tipo, da categoria ou do cartão. Motivo: derivar erra (um aluguel pago no cartão não é assinatura; categoria não diz se o gasto é fixo ou variável) e o dono quer o agrupamento preciso. Esta PR é só o campo e a classificação; abas e totais por natureza são outra PR.
- **Consistência mínima no banco:** receita só 'reimbursement'; despesa e cartão só fixed, subscription ou variable; transferência nenhuma. Motivo: "ressarcimento a receber" só faz sentido como receita, e um custo fixo em receita ou em transferência sujaria o agrupamento futuro. O check é o último recurso; a RPC dá a mensagem (22023 valor desconhecido, 55000 incompatível com o tipo).
- **Funções novas em vez de mudar as classified:** criar e atualizar com natureza são `recurrence_create_with_nature` e `recurrence_update_with_nature` (chamam as existentes e `recurrence_set_nature` na mesma transação). Motivo: acrescentar um parâmetro com default a `recurrence_create_classified` criaria um segundo overload com a mesma lista de nomes, e a chamada por nome do PostgREST ficaria ambígua; dropar e recriar muda a assinatura que clientes antigos usam. Função nova não quebra nada e se desfaz soltando as três funções. O front só chama as novas quando há natureza a gravar; sem natureza o caminho é o de antes (funciona mesmo em banco sem a migration) e, com natureza escolhida em banco sem a função, o erro aparece em vez de descartar a escolha.
- **Preenchimento do existente:** só o tipo `card` vira 'subscription' (no app esse tipo se chama "Assinatura no cartão"); o resto fica sem classificação. Motivo: o dono escolhe, e adivinhar despesa em conta como fixa ou variável seria inventar dado.

## 12/11/2026 — Composição da carteira: seletor só com as moedas que têm posição (dono, #312, etapa 2)
- **Decisão:** o seletor de moeda lista só BRL, EUR e USD com posição (em vez de todas com estado vazio) e some quando há uma moeda só. Motivo: aba vazia convida ao clique sem nada para mostrar, e o resumo logo acima já mostra só as moedas que existem.
- **Previdência grande na barra:** a visão Liquidez (que já existia) fica a um clique da Classe, com um atalho; nenhum cálculo novo. Mostrar a classe do que é líquido exigiria um número novo do banco: fica em Pendências.
## 12/11/2026 — Parcelas ativas em Recorrentes (dono, #316)
- **Uma função de leitura nova** (`active_installment_plans`) em vez de montar no front: nenhuma RPC entregava n de N, % pago, saldo restante nem status do mês por parcelamento, e o front não soma dinheiro. O que já existia (`card_months_as_of`) é reaproveitado para a fatura.
- **Paga no cartão é por fatura** (fechada e paga), não por parcela: o banco não registra pagamento por parcela. **Parcela do mês pelo vencimento da fatura**, como no Entradas x Saídas (decisão de 05/11).
- **Fora do bloco**: empréstimo, financiamento e consignado (têm a tela Dívidas), receita e transferência parceladas, assinatura de cartão. Parcela cancelada ou estornada inteira não conta no "n de N".
- **Sem "carnê" como tipo**: o banco não distingue; parcelamento em conta cobre.
- **"+ Novo parcelamento"** reaproveita os fluxos existentes (`?novo=cartao`), sem fluxo novo; a despesa parcelada em conta tem link próprio para Nova despesa.

## 12/11/2026 — Cartão: despesas por categoria de uma fatura (dono, #315)
- **O que o banco já tinha:** total por categoria só por PERÍODO (`expenses_by_category*`); por fatura, só a lista de itens (`card_items`) e o total (`card_months`). Como o front não soma dinheiro de relatório, nasceu `card_invoice_categories`, que parte de `card_items` para ter a MESMA definição de parcela da fatura (líquida de cancelamento e estorno).
- **Estorno de compra entra** (abate a categoria da compra), como na fatura. **Crédito/reembolso avulso (`income_credit`) não entra:** é receita (decisão de 04/11/2026), não tem categoria de despesa para abater. Consequência aceita: a soma das categorias pode passar do total que `card_months` mostra, que já desconta esses créditos; a folha avisa no texto. A alternativa (abater o crédito de alguma categoria) inventaria uma regra que o dono não pediu.
- **Assinatura prevista não entra:** ainda não é parcela e `card_months` também não a conta; entra quando a compra é lançada.
- **Categoria raiz**, como Início e Análises (subcategoria soma na mãe). Sem "Outros": a lista mostra todas as categorias da fatura.

## 12/11/2026 — Recorrentes: resumo e filtro por natureza (#318)
- **Totais vêm do banco:** nova função de leitura `recurrence_nature_summary` com a mesma base do `recurrence_summary`. O front só conta itens da lista (não é dinheiro) e mostra o que o banco devolve.
- **Com filtro, somem os totais por card e por frequência:** eles vêm do `recurrence_summary`, que não conhece a natureza; mostrar o total do card inteiro sobre uma lista filtrada enganaria. O total do recorte é a linha da natureza.
- **Transferência fora do filtro e dos totais por natureza:** não tem natureza e não é gasto. **Sem natureza** é um recorte próprio (`none`), para o dono achar o que falta classificar.
- **Chip só das naturezas que existem**, e o filtro só aparece quando há ao menos uma regra classificada.

## 12/11/2026 — Investimentos: gráfico de evolução com valor atual e aportado (#320)
- **Duas linhas, sem rendimento calculado:** o gráfico mostra valor atual e aportado (`valorAtual` e `custoTotal` de `investment_history`). O rendimento é o espaço entre as linhas; a tela não subtrai, porque o front não soma nem calcula dinheiro de relatório.
- **Aportado tracejado e com legenda:** a cor não é a única pista (daltonismo e impressão). Tabela dos mesmos pontos sob "Ver como tabela".
- **Sem seletor de período por enquanto:** segue em 12 meses, como era.

## 12/11/2026 — Investimentos: nova ordem da página e período do gráfico, sem banco (#321)
- **Dono aprovou a proposta de tela** (desenho com dados de exemplo, 12/11/2026): ordem Resumo, Evolução, Composição, Posições, Proventos, Ativos cadastrados. A organização segue as perguntas de quem investe, e não a ordem em que as peças foram sendo criadas.
- **Retorno em % e por ativo já existem na tela** ("sobre o aportado", calculado no front só para exibir, como em #301). Eu tinha dito que precisavam de banco, e estava errado. **Não há função nova de banco nesta fase.** A meta de alocação (que não existe) fica para depois, com banco.
- **24 meses só é lido quando o dono escolhe**, e guardado: a leitura do histórico é a mais cara da tela e não deve dobrar para quem nunca pede 24. 6 meses sai da leitura de 12, sem custo.
- **Linha "Aportado" do gráfico = aporte líquido (pedido do dono, 12/11/2026):** o gráfico de evolução e o resumo passam a falar do mesmo número. Uma função de leitura nova, `investment_contribution_history` (migration 114), calcula o líquido mês a mês no banco com a mesma regra de `investment_contributions`; o front só escolhe de onde vem o número (não soma). O último mês bate com o resumo, e um teste prova isso.
- **Fallback para o custo, com aviso:** sem a migration, a linha usa o custo do histórico e uma nota explica o que ela é (a linha cai a cada resgate). Preferimos mostrar o gráfico com aviso a escondê-lo.
- **Entrou na #321, e não numa PR separada:** só há uma branch autorizada e a #321 ainda era rascunho; o escopo real está na descrição da PR.

## 13/11/2026 — Cartões: corrigir a data da compra e card no meio para todas as ações da compra (dono, #322)
- **Pedido do dono:** uma compra lançada no dia errado não tinha como mudar de data, e o menu ⋯ abria um painel lá em cima; ele quer um card no meio, com as opções.
- **Qual data:** a **data da compra** (confirmado pelo dono). Não é a data do pagamento nem o fechamento/vencimento do cartão (esses seguem como estão).
- **A fatura não muda sozinha com a data.** Mudar a data de uma compra não a leva para outra fatura: isso seria mexer em valor de fatura sem o dono ver. Para trocar de fatura há "Enviar para a fatura anterior/próxima". O card avisa isso.
- **Vale em fatura paga e travada**, como "de quem foi a despesa": a data só ordena a fatura e entra no relatório por categoria com base na data da compra; não mexe em saldo nem em fatura.
- **Assinatura de cartão não muda de data:** a geração das assinaturas confere por essa data, e mudar poderia duplicar a cobrança.
- **Um só jeito de abrir:** o ⋯ e o clique na linha abrem o mesmo card (a folha "Editar compra"), no meio da tela também no celular. O painel inline do topo saiu.

## 13/11/2026 — Recorrentes passa a ser só informativa; "Repetir" nasce no cartão (dono, #325)
- **Decisão do dono:** o recorrente não se cadastra nem se edita em Recorrentes. Cada coisa nasce e muda onde o dinheiro acontece (conta, cartão, investimento) e a página de Recorrentes só **reúne e mostra**: entradas × saídas, conta × cartão × investimento, mensal/bimestral/semestral/anual, em cards limpos, com o total por mês (fixo × variável) e as entradas por mês e por ano. Ordem combinada: (1) "Repetir" no cartão, (2) Recorrentes só de leitura, (3) dividendos.
- **#324 fechada sem merge** (card no meio + "Mudar o dia" em Recorrentes): deixou de fazer sentido com a página só de leitura.
- **Repetir no cartão** (#325): a compra do cartão ganha "Repetir", que cria a assinatura (regra de recorrente de cartão, a mesma de antes) sem parcelas. Sem banco novo.
- **Fixo × variável:** o app **sugere** (o que se repete todo mês com o mesmo valor é fixo); decidido pelo dono. A natureza marcada à mão continua valendo e vence a sugestão. Na tela, a sugestão aparece como sugestão. (próxima PR)
- **Dividendos recorrentes:** só **previsão** (quanto deve entrar, sem lançar nada sozinho); decidido pelo dono. Exige desenho de banco; PR própria depois.

## 13/11/2026 — Recorrentes só informativa e "Parar de repetir" em Lançamentos (dono, #326)
- **Recorrentes não cadastra, edita nem exclui.** Cadastro: "Repetir" em Lançamentos (conta ou cartão, #325). Mudar: o próprio lançamento ("este e os próximos") ou a fatura do cartão ("esta e as próximas"). Encerrar: "Parar de repetir a partir daqui" em Lançamentos (conta) ou "encerrar" na fatura (cartão).
- **Encerrar usa o `recurrence_end` que já existia** (migration 031/074), com a véspera da ocorrência como data final. Sem banco novo.
- **Perdeu-se de propósito:** escolher a natureza (fixo, assinatura, variável) e a pessoa do recorrente direto em Recorrentes. A natureza já marcada continua aparecendo, filtrando e somando. Nova marcação só voltará num formulário de origem, ou pela sugestão automática (PR seguinte).

## 13/11/2026 — Recorrentes: total por ano e fixo × variável sugerido (dono, #327)
- **O app sugere fixo × variável** (decisão do dono). Regra: a natureza marcada vence; sem ela, pelas últimas 6 cobranças efetivadas: valores diferentes = variável; iguais, ou sem histórico = fixo (palpite, avisado na tela como "sugerido").
- **Por ano vem do banco,** valor × ocorrências por ano (exato por regra), nunca 12 × o mensal arredondado.
- **Dividendo recorrente = só previsão** (não lança nada sozinho). PR própria depois; precisa de desenho de banco.

## 13/11/2026 — Dividendo recorrente: previsão pelo provento planejado (dono, #328)
- **Previsão, não lançamento automático** (decisão do dono). Reaproveita o provento planejado que já existia; sem tipo novo de recorrente e sem mexer em `recurrence_materialize`.
- **Limite de 12 meses por vez** (aceito pelo dono): mensal 12, trimestral 4, semestral 2, anual 1; a pessoa renova depois.
- **Separado do total "Vai entrar"**, por enquanto: dividendo depende da empresa pagar. Juntar é uma linha a mais na tela se o dono quiser (anotado em Pendências).
- O valor é o que a pessoa digita; o app não adivinha dividendo pelo histórico do ativo.
- **Assinatura de cartão: acertar o dia (dono, 13/11/2026, mesma PR #328).** O ciclo Recorrentes ↔ cartão foi um erro de revisão meu (Recorrentes virou só consulta e o cartão ainda mandava para lá). Agora o cartão resolve sozinho: o editor da cobrança agendada abre no card no meio com "esta e as próximas" marcado, e "Abrir" de Recorrentes cai na fatura da próxima cobrança. **Cobrança que já virou compra não muda de data** (por desenho); só as próximas.

## 13/11/2026 — Recorrentes em abas e matriz organizada (dono, #330)
- **Pedido do dono:** "Segue com as abas e a matriz" (a partir de uma análise colada de outra ferramenta). Feito só no app, sem banco, e só o que a análise acertou e cabia nas regras do projeto.
- **Não feito, de propósito:** (1) alargar a página (o app inteiro usa `max-w-6xl`; a análise dizia `max-w-2xl`, o que é falso; mexer na largura é decisão do layout de todas as telas); (2) classificar "sem natureza" na linha (contradiz "Recorrentes só informativa"; a sugestão fixo × variável do banco substitui parte da necessidade); (3) o banner "libera R$ X/mês" nas parcelas (é soma de dinheiro: exige função de banco); (4) esconder avulsos **na origem**: a matriz vem do banco com os avulsos dentro; a tela só os agrupa e recolhe.
- **Linhas duplicadas na matriz:** o app já junta por id; a duplicata real vinha de uma assinatura dividida em duas regras (mesmo nome). Isso é unido na tela. Se ainda houver duplicata com ids diferentes e o mesmo nome em outro tipo, é do banco e precisa de um print para investigar.

## 14/11/2026 — Recorrentes: corrigir a natureza e layout refeito vendo a página (dono, #331)
- **Corrigir a natureza (pedido do dono):** é a **única edição** que Recorrentes aceita: só classifica (usa `recurrence_set_nature`), não muda valor, data nem lançamento. Fica como exceção explícita à decisão "só informativa" (#326). Motivo: o app sugere fixo × variável pelo histórico, e a sugestão pode errar; a pessoa precisa poder corrigir.
- **Lição:** as PRs #330 anteriores foram feitas só por testes e **eu nunca tinha visto a página renderizada**. O dono estranhou o resultado com razão. Agora há uma bancada local descartável (Vite com um "Supabase" falso e dados inventados + Playwright, fora do repositório) para olhar a tela em 1280 e 390 px antes de propor mudança de layout. Ela achou dois defeitos que nenhum teste pegava: a página estourar a largura no celular e o cabeçalho dos meses que nunca aparecia na matriz.

## 14/11/2026 — Aviso "parcelamentos que terminam em breve" (dono, #332)
- **Pedido do dono**, vindo da análise colada da tela de Parcelas ativas. Precisou de função de banco porque "libera R$ X/mês" é soma de dinheiro (o app não soma).
- **Regra:** última parcela viva vence em até 60 dias (inclusive o último dia); valor liberado = a última parcela; plano em atraso não conta (o dinheiro ainda não foi liberado); moedas separadas. Reaproveita a definição de "parcelamento ativo" da função que já existia.
- **Consulta opcional:** se falhar ou a migration ainda não estiver aplicada, o aviso some e a lista segue.

## 14/11/2026 — Recorrentes em duas visões: Saídas e Entradas (dono, #333)
- **Eu tinha lido errado** "separado entre entrada e saída" como títulos dentro de uma página só. O dono mandou uma imagem de referência (os valores dela são **só ilustrativos**): um seletor no topo com Gastos × Receitas e, embaixo, cards por tipo que funcionam como filtro. Agora é assim.
- **Cards por natureza no lugar dos chips**, com o total do banco e exemplos. Mapeamento ao nosso modelo: Custos fixos, Assinaturas & apps, Gastos variáveis (despesas) e A ressarcir (**receita**: no nosso banco o ressarcimento só vale em receita); sem natureza vira "Sem natureza".
- **Card "Parcelas & carnês" (14/11/2026, depois):** ficou de fora da #333 por precisar de uma soma no banco; saiu na #338 com a migration 120 (`installment_month_summary`), que só junta as duas funções de Parcelas ativas (sem regra nova). Não é natureza: não filtra a lista, abre a aba Parcelas.
- **Mantidos:** os botões "Novo lançamento" e "+ Parcelamento" da referência **não** entram: Recorrentes continua só consulta (decisão de 13/11, #326); o cadastro é em Lançamentos.
- **Largura da página: de `max-w-6xl` (1152 px) para `max-w-7xl` (1280 px) (14/11/2026, pedido do dono):** o limite fica no `AppShell`, vale para todas as telas e só aparece em tela larga (com o menu lateral de 256 px e o respiro de 64 px, o limite de 1152 só mordia a partir de ~1470 px de tela; o de 1280, a partir de ~1600 px). Num monitor de 1920 px o conteúdo passou de ~1088 px para ~1216 px. **Motivo do passo curto:** é uma linha, reversível, e não estica as linhas de leitura (listas e formulários seguem legíveis); passar de 7xl (`max-w-screen-2xl`) fica para quando o dono disser que ainda sobra espaço. **Não muda:** celular, iPad e a tela de fatura (já `max-w-none`). Visto renderizado só em Recorrentes (1664 px de largura, sem menu); as outras telas não foram vistas.

## 14/11/2026 — Matriz de projeção: uso no celular e total sempre à vista (dono, #341)
- **Pedido:** "segue com a matriz de projeção" (as linhas duplicadas). **Sem o print**, olhei a matriz renderizada na bancada (1280 e 390 px) e li a função do banco (`dashboard_commitment_matrix`, migration 20261110060000). **Não achei duplicata nova:** o banco já junta por id; a única duplicata conhecida (regra dividida ao mudar o dia) a tela já une. O que apareceu foram **três defeitos de uso**, que corrigi (só front, nenhum valor muda):
  1. **No celular a lista tinha rolagem própria** (`max-h-[70vh]` sem prefixo) e cortava linhas no meio; agora a rolagem com altura máxima é só do `md` em diante e no celular a página rola.
  2. **No celular cada item gastava 6 linhas só com os meses**; agora os meses ficam em **3 colunas** (6 meses = 2 linhas, rótulo do mês em cima do valor). A página da matriz com 30 itens ficou bem mais curta.
  3. **O "Total do mês" só aparecia no fim da rolagem**; no computador ele ficou **fixo no pé** da rolagem (sempre visível) e no celular usa a mesma grade de 3 colunas.
  Também: o título do bloco recolhível ("Lançamentos avulsos e ajustes da fatura · 10") quebrava e deixava o "· 10" solto; agora rótulo e contagem ficam juntos.
- **Continua em aberto (precisa de print):** se o dono viu duas linhas do mesmo gasto na matriz, preciso do print da aba Projeção com a linha repetida (nome, tipo "Conta"/"Cartão" e os meses), para ver se o id do banco é diferente (aí é do banco) ou o nome só se parece.

## 14/11/2026 — Linhas duplicadas na matriz: o achado foi outro (dono, #342)
- **Pedido:** "segue com as linhas duplicadas", sem print. **Reproduzi** no Postgres local (assinaturas de cartão com cancelar "só esta", editar "só esta" e "esta e as próximas").
- **Duplicata de verdade, não achei:** a regra dividida vem com ids diferentes e o mesmo nome, mas em **meses diferentes**; o banco devolve uma linha por mês e a tela une as duas. Se o dono ainda vê duas linhas do mesmo gasto, **preciso do print** (nome, tipo e meses).
- **O que achei foi pior:** a matriz **ignorava as exceções das assinaturas de cartão** (cancelada continuava e entrava no total; editada com o valor antigo). Corrigido no banco (migration 121), no mesmo padrão de `private.card_recurrence_pending`, que as outras telas já usavam. **Motivo da correção no banco:** o valor e o total do mês vêm do banco (regra do projeto); a tela não pode "adivinhar" o que foi cancelado.
- **Por que não unir linhas de mesmo nome com meses repetidos na tela:** seria somar dinheiro no front. Se existir esse caso, é real (duas cobranças no mesmo mês) e a matriz deve mostrá-lo.

## 14/11/2026 — Outras telas na largura nova: dois gráficos na largura real (dono, #346)
- **Pedido:** "conferir as outras telas na largura nova" (depois da #340, que passou o conteúdo de 1152 para 1280 px). Fiz uma **revisão estática** (sem resquício de `max-w-6xl`, sem largura fixa em px nas telas) e **renderizei os gráficos** com dados inventados em 1216 px (monitor) e 358 px (celular).
- **Achado:** `LinhaAcumulada` (Início) e `GraficoEvolucao` (Investimentos) desenhavam numa largura **fixa de 640** e esticavam com `w-full h-auto`. No **celular** o texto dos eixos caía para ~6–7 px (ilegível; é o mesmo problema que a decisão dos "gráficos na largura real da tela" já tinha resolvido em `LinhaMensal` e `BalancoMensal`, e esses dois ficaram de fora); no **monitor** crescia para ~18 px e a altura passava de 400 px. A #340 só aumentou isso em ~11%; o problema do celular já existia.
- **Correção:** os dois passam a usar `useLargura` (desenham 1:1 na largura medida da caixa, como os outros), texto dos eixos de 12 px, e os rótulos dos meses de Investimentos com espaço mínimo de ~100 px entre si, sempre terminando no último (a regra antiga "de 3 em 3 mais o último" se sobrepunha com o texto maior). Tooltip e área de toque seguem a mesma conta de antes (só a largura muda). Em jsdom, sem `ResizeObserver`, continuam em 640 (testes antigos intactos).
- **Não visto renderizado:** Lançamentos (tabela), Cartões, Relatórios e as outras telas com dados completos: só a revisão estática. O `RoscaCategorias` e os componentes de barras já eram proporcionais (sem largura fixa em px).

## 14/11/2026 — Aviso de proventos acabando (dono, #347)
- **Pedido:** avisar quando a previsão de proventos está acabando (o "Repetir" cobre 12 meses por vez).
- **Onde:** no card "Proventos previstos" de Recorrentes › Entradas: uma faixa de atenção ("A previsão de N ativo(s) está acabando nos próximos 60 dias... registre de novo com Repetir em Investimentos") e, no ativo certo, o selo "Previsão termina em dd/mm". Só informa: Recorrentes continua de consulta; o "Repetir" fica em Investimentos.
- **Critério (no banco, migration 122):** por ativo, não por série, porque as ocorrências do "Repetir" não têm código de série. Avisa quando o último previsto cai em até 60 dias **e** o ativo tem padrão (2 ou mais proventos nos 12 meses até essa data). Um previsto avulso não avisa. Motivo: sem o padrão, qualquer provento previsto avulso viraria "série acabando" (ruído).
- **Limite conhecido (decisão de não fazer agora):** ativo cuja previsão já acabou não avisa. Se a pessoa esquecer, ele some do card sem alerta. Anotado em Pendências.

## 14/11/2026 — Limpeza dos recorrentes encerrados (dono, #349)
- **Problema:** em Recorrentes, o bloco "Já terminaram" lista toda regra com data final passada e só cresce. Como Recorrentes é só de consulta (#326), não há botão de excluir em lugar nenhum para regra de conta, receita ou transferência (a de cartão se resolve pela fatura).
- **Decisão:** **não excluir** (contradiz "só informativa" e apagaria histórico), mas **tirar do caminho**: o bloco mostra só o que terminou nos **últimos 90 dias** (o dia do limite ainda conta como recente) e o mais antigo fica atrás do botão "Mostrar os N que terminaram há mais de 90 dias" (com "Esconder os mais antigos" para voltar). Se só houver antigos, o bloco diz "Nenhum terminou nos últimos 90 dias." e oferece o botão. Nada é apagado, nenhum total muda (o bloco já ficava fora dos totais) e não há mudança no banco.
- **Por que 90 dias:** dá tempo de ver o que acabou no último trimestre (um seguro ou plano trimestral que terminou); mais que isso é histórico. Constante `DIAS_TERMINADAS_RECENTES` em `Recorrentes.tsx` (uma linha para mudar).
- **Se o dono quiser apagar de verdade:** é outra decisão (um "Excluir" só para regra terminada, com a regra de `recurrence_delete` da 025 e confirmação). Não feito.

## 14/11/2026 — Card "Parcelas & carnês" numa passada só (dono, #350)
- **Pedido:** otimizar o card. A medição em produção (#345) mostrou o resumo do mês em ~0,8 s, o dobro das funções que ele junta.
- **Feito:** a mesma função, reescrita para calcular as parcelas uma vez (migration 123). Sem mudança de tela, de regra nem de resultado. Provado por teste (o 116 já existente + mutantes), por comparação de saída (idêntica) e por contagem de chamadas de `card_months_as_of` (4 → 2 com 2 cartões).
- **Não feito de propósito:** a matriz (Projeção e Início, o maior custo) e as abas de Parcelas. Cada uma seria outra migration; só vale se o dono sentir lentidão.
- **Ganho em tempo:** esperado ~0,4 s a menos; só confirmável depois de aplicar, medindo de novo em produção.

## 15/11/2026 — Data da cobrança de assinatura de cartão pode ser corrigida (dono, #351)
- **Pedido:** ao conciliar a fatura, o dono viu que a cobrança do Claude estava em 12/11 e o banco cobrou em 03/11, e o app recusava mudar a data ("isso é um erro que temos que corrigir").
- **Decidido:** liberar a correção da data para assinatura de cartão. A recusa da 115 temia duplicar a cobrança, mas a geração é por `occurrence_date`, não por `purchase_date`.
- **Não muda:** valor, fatura e a ocorrência da assinatura (a regra continua no dia dela). A **regra** do Claude segue no dia 12; se a cobrança real é todo dia 3, ajustar a regra por "este e os próximos" é outro passo, do dono.
- **Não feito de propósito:** não mexi em `card_scheduled_item_update` nem na regra; só a recusa saiu.

## 15/11/2026 — "Próxima" cobrança real nos recorrentes de conta (dono, #352)
- **Pedido:** a tela mostrava como "próxima" uma cobrança já paga adiantada. Uma sugestão externa propunha uma lista nova de "próximas cobranças"; antes de construir, medi nos dados do dono: 3 de 25 contas divergiam, 0 de 19 cartões, nenhum valor, nenhuma atrasada.
- **Decidido (opção 2 do dono):** corrigir a linha que já existe, com uma leitura nova só de datas no banco (migration 125), em vez de lista nova, contrato novo ou RPC grande. Se o banco falhar, a linha volta para a data da regra.
- **Não feito de propósito:** a lista nova de próximas cobranças, busca, agrupar por e ordenar misturando conta e cartão; só voltam se o dono sentir falta. Cartão continua pela regra.

## 15/11/2026 — Aplicação das migrations 123, 124 e 125 e correção de dados do cartão (dono, #353)
- **Pedido do dono:** "pode aplicar" cada passo (simular, ler o log, aplicar com `APLICAR`), com o "pode" dele em cada um. A 123 e a 124 foram aplicadas juntas, porque o workflow aplica tudo que está pendente (o dono foi avisado antes); a 125 foi aplicada sozinha.
- **Dados do cartão CAIXA (final 8541), fatura aberta 2026-11:** conciliada com os prints do app do banco: 5 compras a mais excluídas, 8 que faltavam lançadas, 4 créditos duplicados ou errados corrigidos e um crédito único de R$ 0,23 para os ajustes de centavos; total R$ 15.105,78 (banco R$ 14.682,81 mais as 4 compras de 13 e 14/11 e o Wellhub de 17/11, lançamento fixo futuro). Feito pelas funções oficiais, numa transação com trava no total.
- **Deixado como está de propósito:** a regra do Claude no dia 12 (a cobrança real é por volta do dia 3): decisão do dono. Os outros cartões e faturas anteriores não foram conferidos.

## 15/11/2026 — Auditoria da Home: decisões do dono sobre o Dinheiro Livre (dono, #354)
- **Decidido:** (1) a despesa atrasada de meses anteriores **reduz** o Dinheiro Livre; (2) o horizonte é o **mês corrente e o mês seguinte** (não três); (3) o **Disponível** não muda (corrente, poupança, dinheiro e corretora, menos faturas fechadas; renda fixa, variável e cripto fora); (4) a Home **volta a mostrar o que está em atraso** (caixa "Em atraso" no card do Dinheiro Livre, sem religar a faixa de avisos do topo).
- **Motivo (da auditoria):** o saldo projetado já descontava o atrasado e o livre não; o livre só olhava o mês, então a fatura aberta que vence no mês seguinte só aparecia depois de fechar.
- **Receita planejada continua fora do livre** (decisão anterior); o livre fica mais conservador (menor) com o horizonte maior.
- **Corrigido na documentação:** a carteira de investimentos **soma** no patrimônio desde a migration 099 (as notas antigas diziam o contrário); aporte com conta reduz o Disponível desde a 100.
- **Ainda pendente do dono:** aporte sem conta de origem (a resposta "sim" foi ambígua entre manter opcional e exigir: segue como está); como corrigir a conta "NOMAD - DOLAR" (cadastrada em BRL, 36 lançamentos, é em dólar; a moeda só muda sem movimento); se XP Ações e XP Fundo Imobiliário (R$ 356,68) estão também dentro dos investimentos.

## 15/11/2026 — Agente `melhorias` (dono, #356)
- **Pedido:** uma especificação externa de um "Agente de Melhorias" (formato de 17 seções, P0 a P3, vários agentes que não existem aqui). O dono autorizou criar a versão enxuta que eu propus.
- **Decidido:** um agente só (`.claude/agents/melhorias.md`, ~30 linhas), somente leitura, em português, com **evidência obrigatória** (código ou dados do dono lidos em consulta de leitura), **três larguras** (celular, iPad em pé com a barra lateral, computador), erro de consulta que não vira "sem dados", formato curto e o longo só quando mexe em dinheiro, e fim com "o que ficou de fora e o risco" (regra do `CLAUDE.md`).
- **O que não entrou de propósito:** os agentes inexistentes da especificação (Arquiteto Financeiro, Guardião de Segurança, UX Mobile, QA Financeiro, Documentador): o dinheiro vai para o `revisor-dinheiro` e o banco para o `testador-banco`, que já existem; e o formato fixo de 17 seções.
- **Risco conhecido:** um agente de melhorias pode virar gerador de ideias; a trava é exigir evidência medida.

## 16/11/2026 — Investimentos: resumo num card só (dono, #375)
- **Pedido:** "Pode seguir com a mudança" (a 1 do handoff, a próxima na ordem). A decisão em aberto era se a linha de EUR/USD mantém Aportado e Rendimento.
- **Decidido por mim (para o dono rever na PR):** **manter tudo** em cada moeda (valor de mercado, "≈ R$ · PTAX", Aportado, Rendimento, "estimado" e a nota de resgate): o parecer do agente `melhorias` avisou que cortar tiraria o rendimento em EUR/USD da tela (só ficaria na linha Total da tabela, que some com filtro). O ganho é de **forma**: um card único "Em outras moedas" ao lado dos reais, em vez de cartões soltos embaixo.
- **Não feito:** a linha "Parado na corretora" na coluna da direita (é saldo de conta, não carteira: o parecer pediu para não colocá-la junto das posições). Segue com os botões Investir e Resgatar, à esquerda.
- **Largura:** lado a lado só de `lg` em diante.

## 16/11/2026 — Investimentos: composição em barras, uma por item (dono, #374)
- **Pedido:** "Pode seguir com a mudança 4" do handoff. A pergunta aberta era se, em Classe, a linha é a macroclasse ou a subclasse; o dono não escolheu.
- **Decidido por mim (para o dono rever na PR):** em Classe, **uma linha por macroclasse com as subclasses embaixo**, cada uma com a sua barra: guarda a hierarquia e todos os números que a barra empilhada mostrava. Alternativa descartada: só subclasses (perderia o total por macroclasse) ou só macroclasses (esconderia a previdência de 99,4%).
- **Limite aceito:** a barra tem **mínimo de 1%** (um item de 0,2% aparece ~5× maior que o real; o % exato está em texto ao lado); a cor deixa de distinguir a macroclasse.
- **Não feito:** "disponível para resgate" na nota do rodapé (não vem do banco; somar na tela não vale). Fica o atalho "Ver por liquidez".

## 16/11/2026 — Investimentos: aviso único de "sem avaliação" e Rendimento "estimado" (#373)
- **O que o dono pediu:** "Continuar" o handoff na ordem do parecer; a mudança 2 vinha com a decisão do texto em aberto.
- **Decidido por mim (para o dono rever na PR):** a contagem do aviso é das posições abertas de **todas as moedas**; o selo "estimado" aparece no Rendimento **da moeda da pendência** (resumo em reais ou cartão da moeda estrangeira; revisão do `revisor-dinheiro` apontou que, só em reais, o aviso aparecia sem selo no cartão de USD); o texto do aviso muda conforme a migration 107 (aportes) ou o modo custo (sem ela, onde o ativo sem avaliação "vale o aportado" e o rendimento dele é zero); o botão solto do título sai e a ação continua em "Atualizar valor" de cada posição.
- **Risco:** o selo "estimado" muda a leitura do Rendimento (não o número). **Revisão de valor:** o `revisor-dinheiro` olha o diff antes do merge.

## 16/11/2026 — Investimentos: "Ativos cadastrados" sai da página (dono, #372)
- **Pedido:** "eu queria tirar Ativos cadastrados… isso tá tão feio na página, como resolver?". Era a mudança 6 do handoff, que o agente `melhorias` marcou como P2 e "só com o pode do dono".
- **Decidido (dono):** tirar a lista da página. **Solução:** botão "Gerenciar ativos (N)" que abre uma folha com a mesma lista e as mesmas ações. O botão fica **sempre visível quando há ativo** (e não só quando há ativo sem posição, como o README do handoff sugeria): sem isso o dono perderia o único caminho de editar um ativo com posição e de reativar um arquivado.
- **Nenhuma ação foi cortada;** a ordem aprovada na #321 passa a terminar em Proventos.
- **Limite aceito:** editar, extrato e subclasse abrem dentro da folha (um painel sobre a página), não numa folha dentro de outra.

## 16/11/2026 — Investimentos: o handoff de design vira PRs, uma mudança por vez (dono, #371)
- **Pedido:** o dono mandou o handoff v2 da tela de Investimentos (seis mudanças de apresentação, sem migration) e disse "fazer", depois do parecer do agente `melhorias`.
- **Decidido (ordem do parecer, uma mudança por PR):** 3 (gráfico de evolução, #371) → 2 (aviso "sem avaliação") → 4 (composição em barras) → 1 (resumo num card) → 5 (tabela única, só se incomodar) → 6 ("Ativos cadastrados" sai, só com "pode" explícito). A 3 foi primeiro por ser defeito real de leitura (a linha saía de zero) e sem dinheiro novo.
- **Pontos abertos que as próximas mudanças precisam de decisão do dono:** texto do aviso nos dois modos (mudança 2); linha de composição por macroclasse ou subclasse (4); se a linha em EUR/USD do resumo mantém Aportado e Rendimento (1); "Gerenciar ativos" sempre visível (6).

## 16/11/2026 — Mês financeiro por pessoa; Limite diário seguro até o próximo salário (dono, #370)
- **Pedido:** o dono recebe no dia 20, então o mês dele é de 20 a 19, e "deveria poder escolher a data" (cada pessoa a sua). Pergunta que levou a isso: por quantos dias dividir o Dinheiro Livre no Limite diário seguro (hoje até o fim do mês-calendário, enquanto o livre já desconta o mês seguinte).
- **Decidido (dono):** **etapa 1** = preferência por pessoa "dia em que o mês começa" (1 a 28) e Limite diário seguro dividindo pelos dias até a véspera do próximo dia D; o **Dinheiro Livre não muda**. **Etapa 2** (trocar o horizonte do livre para "até o dia D−1", sem o mês seguinte inteiro) o dono respondeu "ok" **só como direção**: precisa de decisão e revisão de valor antes (muda o número principal da Home).
- **Por que por pessoa e não por família:** o salário é de cada um; a preferência fica em `user_preferences` e a função lê a de quem pergunta.
- **Limites aceitos:** dia máximo 28 (todo mês tem o dia D). Duas pessoas da mesma família podem ver limites diários diferentes para o mesmo Dinheiro Livre. Enquanto a etapa 2 não vem, o livre guarda compromissos além do dia D−1 e o limite fica conservador (menos dias, o mesmo livre).

## 16/11/2026 — Parcelado: valor informado e despesa nasce "Toda a família" (dono, #369)
- **Pedido:** ao lançar um parcelado, o dono listou o que a tela precisa deixar claro (fixo × parcelado; parcelas + período; "Serão lançadas X parcelas de R$ Y" com a regra da sobra; **o que é o valor informado**) e que **o app sempre presumia a dívida do João, e deveria ser da família**. Os três primeiros itens já existiam; faltavam o quarto e o quinto.
- **Decidido (dono):** (1) o parcelado ganha **"O total" × "O de cada parcela"**; (2) a despesa nova nasce **"Toda a família"**.
- **Alcance do (2), a confirmar com o dono:** valeu para **toda despesa nova** do formulário (à vista, parcelada, cartão, fixa), porque o padrão antigo (a pessoa logada) era o mesmo para todas. Se o dono quiser "família" só no parcelado/cartão, é voltar o padrão das demais.
- **Limite aceito:** lançamentos e regras que já existem **não mudam** (continuam com a pessoa que tinham). Mudar as antigas é por edição, no seletor "Despesa de quem?".

## 15/11/2026 — O nome é "Reservas", não "envelopes" (dono, #368)
- **Pergunta (agente `melhorias`, proposta 4):** o mesmo conceito aparecia como "reservas" no texto do card, "Envelopes comprometidos" no rótulo e "Gerenciar reservas" no link.
- **Decidido (dono):** "Reserva". Trocado o texto visível no Início, na tela Reservas e no menu. Notas antigas do diário que dizem "envelope" ficam como estão (histórico).
- **Não feito (não foi decidido):** mostrar a conta do Dinheiro Livre com "−" e "=" nas três caixas, e remover a duplicidade entre o "Saldo disponível" do card e o "Disponível" da faixa de indicadores.

## 15/11/2026 — Clicar na categoria do gráfico mostra o detalhe do banco (dono, #366)
- **Pergunta:** a barra "Mercado R$ 150" abria Lançamentos sem filtro de categoria. O `revisor-dinheiro` mostrou que um filtro só no front não faz a lista bater com a barra (a barra soma mãe e filhas, põe o cartão no fechamento da fatura e só conta pago em reais; a lista filtra categoria exata, põe o cartão no vencimento e mostra planejados e outras moedas).
- **Decidido (dono: "B"):** uma função nova no banco devolve os **mesmos itens da barra** por dia e categoria, com o total somado no banco (migration 127); o clique abre uma folha com esse detalhe. Descartado: filtrar no front (valor diferente é bug) e deixar sem link.
- **Limite aceito:** sem a descrição de cada compra (atalho em `40`).
- **Risco conhecido:** a migration 127 precisa ser aplicada pelo workflow antes de a tela funcionar; sem ela a folha mostra o aviso de erro com "Tentar de novo".

## 15/11/2026 — Agente `melhorias` também analisa visual e gráficos (dono, #363)
- **Pedido:** o dono mandou uma seção de regras de visual e gráficos para o agente.
- **Decidido:** entrou a seção (objetivo ampliado, regra de ouro "pergunta + decisão + período, moeda e regra, sem misturar realizado, previsto e projetado", tabela de visual por pergunta, regras de cor e acessibilidade, hierarquia do card, formato curto da análise e proibições). As duas listas de perguntas (10 e 12) viraram uma só (10), e o "design system" aponta para o que já existe no repositório (`src/components/ui`, `src/components/graficos`, `src/lib/cores.ts`).
- **Risco conhecido:** o agente cresceu de ~30 para ~85 linhas; instrução longa demais dilui as regras. A trava continua sendo evidência obrigatória e só leitura. Se as análises ficarem genéricas, enxugar.

## 15/11/2026 — Contas e histórico do exterior ficam em reais (dono, #359)
- **Pergunta:** a conta "NOMAD - DOLAR" estava em BRL com 36 lançamentos (R$ 272,50 de saldo) e o dono falou em dólar. O levantamento (só leitura) mostrou um razão **misturado**: despesas "Câmbio" em reais e receitas "Câmbio" em dólar na mesma conta (ex.: R$ 50,00 de despesa e 8,39 de receita com a nota "1 dólar = 5,9563"), royalties e cashback de centavos que só podem ser dólar, e valores grandes sem rótulo.
- **Decidido (dono):** (1) **as contas ficam em reais** (inclusive NOMAD - DOLAR; a moeda só muda com a conta sem movimento, então recriar em USD foi descartado); (2) **o passado que está em reais fica em reais** (nada é reconvertido nem reescrito); (3) **cripto sempre em reais**; (4) o ativo **"Euro"** do módulo de Investimentos (€ 33,14, com cotação) **fica como está**.
- **Consequência:** a NOMAD - DOLAR é um razão em reais; os R$ 272,50 são o equivalente em reais. Patrimônio não muda (as demais contas do exterior estão inativas e zeradas). A "Viagem" de R$ 6.258,90 de 01/11/2026 fica como reais.
- **Limite conhecido:** royalties e cashback em dólar (centavos) ficam sem conversão nesse razão; sem efeito relevante nos totais.
- **Daqui para frente:** o que for do exterior entra pelo módulo de Investimentos na moeda certa, como o "Euro".
- **Feito em 15/11/2026 (dono: "Câmbio não conta como consumo"):** as **duas** categorias "Câmbio" (despesa, 49 lançamentos, e receita, 42) foram marcadas como "não conta como consumo" por uma atualização da configuração da categoria, sem tocar em lançamento (desfazer = desmarcar em Categorias). **Efeito medido no último mês fechado:** despesa de R$ 35.603,75 para R$ 33.973,10; resultado de −R$ 6.701,88 para −R$ 5.071,23; **taxa de poupança de −23,2% para −17,5%**; despesa típica (base da reserva) de R$ 35.473,43 para R$ 34.622,53; receita e renda regular iguais (R$ 28.901,87).
- **O que a marca NÃO faz:** só a função `home_indicators` lê `categories.non_consumption`, então o Câmbio **continua** nos totais de "Despesas do mês" e "Receitas do mês" de Análises e Relatórios. Tirá-lo de lá seria outra decisão e exigiria mudar o banco.
- **Dólar também (15/11/2026):** a categoria "Dólar" (receita, 1 lançamento de R$ 8,93, "Compra de Dólar") é do mesmo tipo de operação; o dono mandou marcar também e a marca foi gravada.


## 16/11/2026 — Início sem os chips "Visão geral · Contas · Cartões" (dono, handoff, mudança 10)
- **O quê:** os três atalhos acima da faixa de indicadores saem, com as âncoras da página.
- **Por quê:** pareciam filtros, mas só rolavam a página; o handoff apontou que não ficava claro o que faziam.
- **Custo aceito:** no celular não há mais atalho para pular até Contas ou Cartões.

## 16/11/2026 — Disponível sai da faixa de indicadores do Início (dono, handoff, mudança 9)
- **O quê:** a faixa do Início passa a ter 6 indicadores; o Disponível fica só no card Dinheiro Livre ("Saldo disponível").
- **Por quê:** era o mesmo número duas vezes na mesma tela (os dois vêm de `home_indicators`, conferido no SQL de `get_home_decision_month`).
- **Salvaguarda:** se o card Dinheiro Livre não carregar, o Disponível continua na faixa, para o número não sumir.

## 16/11/2026 — "Demais categorias" no lugar de "Outros" no gráfico de categorias (handoff do Início, mudança 8)
- **O quê:** o grupo do resto do gráfico de categorias (as que ficam fora das 4 maiores no Início ou das 6 maiores em Análises) passa a aparecer como **"Demais categorias"**.
- **Por quê:** a família pode ter uma categoria de verdade chamada "Outros", e as duas apareciam juntas no mesmo gráfico.
- **Como:** o banco continua devolvendo "Outros" com `category_id` nulo (`expenses_by_category` e `expenses_by_category_basis`, só com junção interna com `categories`, então nulo é sempre o grupo do resto). A troca é feita uma vez, no mapeamento `despesasPorCategoria` (`src/lib/painel.ts`). Nenhuma migration muda, e uma categoria real chamada "Outros" mantém o nome.

## 16/11/2026 — Calendário financeiro: totais do dia vêm do banco e o filtro "Faturas e Parcelas" é estreito
- **O quê:** o Calendário vai mostrar entradas e saídas dentro de cada dia, com um filtro Todos · Entradas · Saídas · Faturas e Parcelas. Os totais do dia vêm de uma função do banco (`calendar_day_totals`), não de soma na tela. "Faturas e Parcelas" é só fatura de cartão e parcela de dívida (com juros e tarifa da parcela); compra parcelada e recorrente ficam fora.
- **Por quê:** o modelo sugerido pelo Gemini somava os valores do dia no front, o que quebra a regra do dinheiro (o front não soma). O dono escolheu o filtro estreito porque recorrente já tem tela própria e misturar deixaria o filtro vago.

## 16/11/2026 — Consignado não é saída do dia no Calendário (o salário entra líquido)
- **O quê:** a parcela de consignado (desconto em folha) aparece na lista do dia, sem sinal e com um aviso, mas não entra nas saídas nem em "Faturas e Parcelas" dos totais (migration 131).
- **Por quê:** o dono lança o salário líquido; a parcela já foi descontada antes de o dinheiro chegar. Contar de novo seria dupla contagem. Os relatórios já tratavam assim.

## 16/11/2026 — Excluir lançamento sem perguntar, com Desfazer que não some sozinho
- **O quê:** "Excluir" em Lançamentos não pede confirmação; a barra "Desfazer" fica fixa embaixo até ser fechada. "Parar de repetir" continua com confirmação.
- **Por quê:** handoff de Lançamentos (item e), aprovado pelo dono. A barra não some sozinha porque não há tela de Lixeira: depois de fechada, só dá para recuperar pelo banco. "Parar de repetir" encerra a regra e não tem desfazer simples.

## 17/11/2026 — Recorrentes agrupado por natureza, com "Sai ≈ / Entra ≈" no topo (#416)
- **O quê:** a lista de Recorrentes passa a ser agrupada por natureza (custos fixos, assinaturas, gastos variáveis, sem natureza; entradas: a ressarcir, sem natureza), do maior valor para o menor, sem as faixas por frequência e sem contadores; a frequência vira selo só fora do mensal. O topo é um card com "Sai ≈" e "Entra ≈" (as abas), a barra e a legenda por natureza (que filtra), "No cartão · Na conta" e as parcelas. Saíram o fixo × variável sugerido, a grade de naturezas e o "Por cartão e por conta".
- **Por quê:** pedido do dono, com a prévia aprovada: "o mais importante é saber o que eu pago mensalmente, fixo e variável, no cartão, na conta… esses 'mensais' com a numeração é que tá me incomodando".
- **Regras que ficaram:** todo total vem do banco (a largura da barra é só desenho, proporcional ao valor); o valor da linha é o de cada vez (sem ≈/mês por item, que seria conta na tela); com a aba Conta ou Cartão o título do grupo fica **sem** total, porque `recurrence_nature_summary` junta conta e cartão; com uma natureza só a legenda não filtra (daria a mesma lista); cores das naturezas em `lib/cores` (`NATUREZA`), fora das cores de status e com ≥ 3:1.

## 17/11/2026 — "Por dia" na fatura: ritmo + barras, compras do ciclo à parte das parcelas antigas (#415)
- **O quê:** a folha mostra as barras do gasto de cada dia do ciclo e o ritmo (média por dia, projeção do fechamento, fatura anterior no mesmo ponto). Parcelas de compras de antes do ciclo (o "3/10") ficam à parte, como "já vinha".
- **Por quê:** o dono escolheu as duas leituras. Barras sozinhas no cartão são irregulares (um dia com compra grande, os outros quase nada); o ritmo responde "estou gastando demais neste mês?". As parcelas antigas no dia da compra original virariam um pico falso fora do ciclo.

## 17/11/2026 — A sobra de uma fatura quita primeiro as faturas anteriores em aberto (#413)
- **O quê:** pagamento ou crédito avulso acima de uma fatura paga, nesta ordem: o saldo de referência do cartão, o que está em aberto nas faturas anteriores (da mais antiga para a mais nova) e, só então, as faturas seguintes (adiantamento). O "saldo anterior" mostrado em cada fatura continua sendo o que estava em aberto antes dos pagamentos dela.
- **Por quê:** o dono pagou "o total a pagar" (fatura + saldo anterior) na fatura mais nova e a anterior continuava vencida com a dívida zerada (achado do `revisor-dinheiro`, reproduzido). Quitar a dívida mais antiga primeiro é como o banco faz; a regra antiga só olhava para frente. "Pode seguir com a PR B" (dono, 17/11/2026). Ajustes depois da revisão: a sobra de crédito avulso só volta para trás se a fatura do crédito já fechou (antes disso o crédito não abateu a dívida); e, por escolha do dono, a exceção das 24 h para anular o último pagamento libera também as faturas anteriores que ele quitou pela sobra (as posteriores continuam como na 064).

## 17/11/2026 — Fatura de antes do cadastro do cartão fica fora da faixa, com aviso (#410)
- **O quê:** o saldo de referência do cartão (a fatura que já existia quando o cartão foi cadastrado no app) não entra na faixa de pendências; a tela diz isso. O vencido fantasma de cartão ativo será corrigido na causa (`card_months`), numa PR própria (PR B).
- **Por quê:** escolha do dono (opção a) depois da revisão do `revisor-dinheiro`: esse saldo é cada vez mais raro e incluí-lo exigiria outra regra de vencimento; avisar custa uma frase.

## 17/11/2026 — Faixa de pendências de Lançamentos (#409)
- **O quê:** no mês atual, quatro números do banco: vencidos a pagar, vencidos a receber, a pagar até o fim do mês e a receber até o fim do mês. Fatura de cartão entra só **fechada**; parcela de empréstimo/financiamento entra, **menos o consignado** (desconto em folha); a faixa **some** em outros meses e quando não há pendência; ignora os filtros da lista (é "o que está pendente hoje").
- **Por quê:** decisões do dono nas quatro perguntas de 17/11/2026 (todas na opção recomendada). Fatura aberta ainda muda a cada compra; o consignado nunca sai da conta (o salário entra líquido, decisão de 16/11); "até o fim do mês" fica coerente com o saldo previsto; em mês passado ou futuro, "pendências de hoje" confundiria. Vencidos a pagar e a receber ficam separados porque somar o que sai com o que entra não diz nada.

## 17/11/2026 — Barra lateral recolhível, só com ícones, e conteúdo em tela cheia (#428)
- **O quê:** um botão "Recolher menu" deixa a barra lateral do computador com 72 px e só os ícones; outro toque expande. A escolha fica no aparelho. Recolhida, a tela de conteúdo usa a largura toda (sem o limite de 80 rem).
- **Por quê:** pedido do dono ("para a tela ficar cheia, deixando no lado só os símbolos"). O botão fica embaixo, perto do nome, e não no topo, onde competiria com o logo e o "olho" de ocultar valores numa barra de 256 px. Recolhida, o menu do ⋮ abre ao lado em posição fixa, porque a barra rola e cortaria um menu posicionado dentro dela.
- **Custo e risco:** em monitor muito largo, sem o limite de largura, listas e cartões esticam; o mesmo já vale na tela da fatura. Se incomodar, volta um limite maior (ex.: 120 rem) só no modo recolhido.

## 17/11/2026 — Barra lateral do computador enxuta, com o resto no menu do nome (#426)
- **O quê:** a barra lateral passa de 15 links em 4 grupos para 9 telas numa lista só (Início, Lançamentos, Calendário, Cartões, Contas, Recorrentes, Orçamentos, Investimentos, Análises). As outras ficam no menu do ⋮ do nome, em "Mais telas". A tela atual, se for uma dessas, aparece marcada no fim da barra.
- **Por quê:** pedido do dono ("hoje tem muitas coisas; só as mais importantes"). A lista das nove foi a recomendada e escolhida por ele (a alternativa era uma barra de 6 telas). Sem títulos de grupo porque com nove itens eles pesavam mais do que ajudavam (dois grupos ficariam com um item só). A tela atual marcada evita o custo de uma barra enxuta: abrir "Relatórios" e não ver onde se está.
- **Custo:** as telas de "Mais telas" exigem um toque a mais (o ⋮ e a tela). O menu do celular não mudou.
## 17/11/2026 — Sobra deste mês depois das parcelas, com a mesma base do card de parcelas (#427)
- **O quê:** além da "sobra por mês" dos recorrentes, o topo de Recorrentes mostra "Este mês, depois das parcelas: Sobra/Falta ≈ R$ X", que é a sobra dos recorrentes menos as parcelas de compras (cartão) e carnês que vencem no mês, pagas ou não, em reais. Só aparece quando há parcela no mês.
- **Por quê:** a sobra dos recorrentes é maior do que a real, porque as parcelas ficam de fora (ressalva registrada na #423). O dono pediu o segundo número sabendo que ele varia de mês para mês ("sobra deste mês", não "todo mês"). A conta é do banco e usa `installment_month_summary`, a mesma fonte do card "Parcelas e carnês" logo abaixo: os números fecham com ele.
- **Fica de fora (e a tela diz):** empréstimos e financiamentos (parcelas de contrato de dívida). O consignado já sai do salário líquido; os outros contratos poderiam entrar, mas somar duas fontes com regras diferentes pedia outra decisão. Parcela em dólar não entra.
- **Achado da revisão (corrigido na migration 142):** o resumo de parcelas do mês (`installment_month_summary`) descartava o parcelamento quitado: pagar a última parcela fazia a parcela do mês sumir do total. Corrigido na raiz, e não só dentro da função nova, para o card "Parcelas e carnês" e a sobra mostrarem o mesmo número. É uma correção de valor que mexe num card que já estava em produção: o total do mês de quem quitou um parcelamento neste mês passa a incluí-lo.

## 17/11/2026 — Projeção e Parcelas viram a tela "Compromissos", fora de Recorrentes (#425)
- **O quê:** a Projeção de compromissos (matriz dos próximos meses) e as Parcelas ativas, que eram abas de Recorrentes, passam para uma tela própria, "Compromissos", no menu Planejamento. Recorrentes fica com a lista, os totais e a sobra.
- **Por quê:** o dono estranhou o lugar ("lá tem projeção de tudo"). Conferido: a projeção tem blocos de parcelamentos, financiamentos e lançamentos avulsos, que não se repetem; Parcelas também não é recorrente. Duas abas de "o que já está comprometido" ao lado de "o que se repete" misturavam dois assuntos. Das três opções (tela nova, dentro do Calendário, só renomear), o dono escolheu a tela nova.
- **Custo:** o menu ganha um item (de 14 para 15 telas). Aceito: é a divisão mais clara.
- **Não mudou:** nenhum cálculo nem consulta; as duas abas continuam carregando só quando abrem.

## 17/11/2026 — Recorrentes: sobra por mês só dos recorrentes, feita no banco (#423)
- **O quê:** o topo de Recorrentes ganha "Sobra ≈ R$ X por mês · R$ Y por ano" (ou "Falta"), entra menos sai. Conta só recorrentes vigentes em reais, a mesma base do "Sai ≈" e do "Entra ≈". Parcelas, proventos previstos e gastos avulsos ficam fora, e a tela diz isso ao lado do número.
- **Por quê:** pendência da #416 (pedido do dono). A subtração é do banco (`recurrence_net`, sobre `recurrence_overview`) porque a tela não soma nem subtrai dinheiro de relatório, e assim o número fecha com os dois de cima por construção.
- **Ponto de atenção (crítica):** como parcelas ficam fora, a "sobra" é **maior** do que o que realmente sobra no mês. Ela mede o que se repete, não o orçamento inteiro. Se o dono quiser a sobra "depois das parcelas", é outra conta (parcelas do mês variam) e precisa de decisão.

## 17/11/2026 — Listas de Lançamentos lidas por página, na raiz (#422)
- **O quê:** `listarLancamentosNoPeriodo` (a lista) e `buscarNoPeriodo` (os ids da busca) pedem 1000 linhas por vez, em ordem total (data, criação e id; a busca, por id), até um teto de 50 mil. O corte de 1000 do servidor (`max_rows`) deixou de esconder lançamentos em período longo. Os movimentos de dívida já faziam assim.
- **Por quê:** o revisor de dinheiro achou na #418 que o total da busca podia somar o que a lista não mostrava, porque a lista vinha cortada nas 1000 mais recentes. Avisar era um paliativo; ler tudo corrige a causa uma vez, no código comum (também no Calendário). Ordem total é obrigatória: sem ela as páginas repetem ou perdem linhas.
- **Custo:** um ano inteiro vira várias consultas em fila e a busca refaz a consulta do banco a cada página. Aceito por ser raro e correto; melhorar se ficar lento.

## 17/11/2026 — Lançamentos: "Pagar" com a folha, lista no computador e Extrato / Gastos adiado (#421)
- **O quê:** (1) marcar um planejado como pago continua abrindo a folha com data e valor (já preenchidos com o planejado); (2) Lançamentos é lista também no computador, sem voltar a tabela (saiu na #269); (3) a visão "Extrato / Gastos" (PR 4 do handoff) não será feita agora.
- **Por quê:** as três recomendadas e escolhidas pelo dono. A data real do pagamento muda o dia em que o dinheiro sai da conta (regime de caixa): um toque só gravaria a data planejada. A lista é a mesma tela nos três tamanhos e já recebeu observação, logo do banco e total do filtro; uma tabela seria outra tela a manter e testar. O Extrato / Gastos é uma tela nova e grande: melhor esperar o uso das melhorias de hoje.
- **Reavaliar:** o "Pagar" de um toque, com "Desfazer" fixo, se a folha incomodar no dia a dia.

## 17/11/2026 — Total do rodapé com filtro: lançamentos e compras do cartão, pagos e previstos juntos (#420)
- **O quê:** com filtro de tipo, categoria, situação, cartão, fixos ou parcelados, o rodapé mostra o total do filtro (itens, entradas e saídas), somado no banco com a mesma regra da busca. Juros, tarifa, parcelas de empréstimo e pagamento de fatura aparecem na lista, mas não entram no total, e uma nota diz isso.
- **Por quê:** escolha do dono (17/11/2026), as duas recomendadas. Somar todas as fontes da lista (quatro, com regras de data diferentes) era bem mais trabalho e risco de valor errado; reusar a função da busca, já testada e em produção, entrega o número com uma regra só. Pagos e previstos juntos porque uma compra de cartão não é "paga" por si, só pela fatura.
- **Fica de fora:** o total separado em pagos e previstos com filtro; incluir juros, tarifa e parcelas de empréstimo.

## 17/11/2026 — Busca em Lançamentos: no período, com os filtros e com o cartão (#418)
- **O quê:** a busca procura na descrição e na observação, sem maiúscula nem acento, só no período que está na tela e respeitando os outros filtros; as compras do cartão entram junto com os lançamentos (cada parcela no vencimento da fatura do período); o rodapé mostra quantos achou e o total de entradas e saídas, somado no banco e por moeda.
- **Por quê:** escolhas do dono (17/11/2026), todas as recomendadas. Período da tela em vez de todo o histórico: consulta curta, sem paginação, e "achar algo antigo" é trocar o período. O total vem do banco somando a mesma lista que a tela mostra (`ledger_search_totals` sobre `ledger_search`), para os dois não divergirem.
- **Fica de fora:** pagamento de fatura, parcelas de empréstimo e créditos do cartão; busca pelo valor.

## 17/11/2026 — Rodapé de Lançamentos não mostra total com filtro que ele não segue (#406)
- **O quê:** com filtro de tipo, categoria, situação, cartão, fixos ou parcelados, o rodapé troca os números pela frase "Sem total com este filtro: o total só segue o filtro de conta." Com filtro só de conta, os totais continuam (e o saldo vira "—").
- **Por quê:** handoff de Lançamentos (PR 3). Antes o rodapé mostrava o total do mês inteiro com um aviso pequeno embaixo; com "Despesa" ligado, "entradas R$ 8.000" ao lado de uma lista só de despesas engana. O total certo do filtro precisa de função nova no banco (o front não soma dinheiro de relatório).

## 17/11/2026 — Despesa vermelha na lista de Lançamentos (#405)
- **O quê:** na lista de Lançamentos, todo valor de saída fica vermelho (`text-prejuizo`): despesa, compra no cartão (solta e dentro da fatura), total da fatura, parcela planejada de contrato e saída de cartão/dívida. Receita azul, transferência marinho e crédito de cartão azul não mudam. O cabeçalho do Início continua neutro.
- **Por quê:** decisão do dono de 16/11/2026 (seguir o design "Extrato"), que é a regra #183 (vermelho = despesa, saída). Substitui o trecho da #183 que deixava compra no cartão e parcela de contrato em cinza: na mesma lista, duas cores para saída confundiam. Custo: a parcela planejada e a compra no cartão parecem tão "pesadas" quanto uma despesa paga; o selo (Planejado, No cartão) é que diferencia.

## 17/11/2026 — Corrigir saldo de empréstimo pelo extrato: só o saldo, não é gasto
- **O quê:** em Dívidas, "Corrigir saldo pelo extrato" grava a diferença entre o saldo do app e o do banco como ajuste (migration 132). Não entra como despesa nem receita e não mexe em conta.
- **Por quê:** o app não calcula juros diários, então os dois saldos se afastam. Contar os juros como gasto no consignado seria contar duas vezes, porque eles já saem do salário líquido.

## 18/11/2026 — Recorrentes: filtros só escondem linhas, totais somem enquanto filtra (#429)
- **O quê:** busca por nome, "valor a partir de" e dois chips de data em Recorrentes. Combinam (E), vão na URL e só escondem linhas.
- **Por quê:** o dono pediu para achar um recorrente por nome, valor e data. Os totais por grupo vêm do banco (a tela não soma dinheiro): como o banco não conhece o recorte, o total do grupo some enquanto há filtro, e a tela diz isso. Mostrar o total do banco ao lado de uma lista filtrada daria um número que não fecha com o que se vê.
- **Atalho:** o valor filtrado é o de cada vez, em centavos da moeda da conta, sem converter (um recorrente em outra moeda compara em centavos dela).

## 18/11/2026 — Categoria: lista embaixo do campo no computador, folha no celular (#432)
- **O quê:** no computador (a partir de 1024 px) o seletor de categoria abre uma lista embaixo do campo, em vez da folha por cima do formulário. No celular e no iPad em retrato a folha continua. Vale para os três formulários que usam o seletor (cartão, lançamento, recorrente).
- **Por quê:** o dono achou ruim o pop-up por cima do formulário do cartão ("não seria melhor usar igual o Mobills?"). Das três opções (só o cartão, todos, só computador) ele escolheu a 3. A folha do #276 (decisão de 10/11, "como no Organizze") fica no celular, onde a lista embaixo apertaria.
- **Como:** a lista é `position: fixed` com a posição do campo na tela, porque o formulário em volta rola e cortaria uma lista presa dentro dele (visto na bancada: a lista subia e a busca ficava escondida atrás do cabeçalho). Abre para baixo se couber pelo menos 220 px; senão, sobe se houver mais espaço em cima; a altura é limitada ao espaço (mínimo 120 px).
- **Custo:** rolar o formulário ou mudar o tamanho da janela com a lista aberta fecha a lista (ela não acompanha o campo).

## 18/11/2026 — Cobrança de assinatura de cartão que já aconteceu vira compra, não edição de data (#433)
- **O quê:** a ação **Já foi cobrada…** transforma uma cobrança agendada em compra na data real (hoje ou antes).
- **Por quê:** caso do dono: o Meli+ estava agendado para 24/11 e o cartão cobrou em 17/11. A regra de que a cobrança AGENDADA só tem data futura está certa (o que já aconteceu é compra), mas não existia o caminho "já cobrou"; o app só recusava a data de hoje. A assinatura cobra a cada ~30 dias, não no mesmo dia do mês, então a data cadastrada (24) estava errada desde o início.
- **Fica de fora:** acertar o dia das próximas cobranças continua sendo Editar › Esta e as próximas; o botão converte só a cobrança escolhida.

## 18/11/2026 — Assinatura que cobra a cada 30 dias: nova opção de frequência, sem migration (#436)
- **O quê:** a opção **A cada 30 dias** em "Repetir" (frequência em dias, `day` / 30).
- **Por quê:** o Meli+ cobra de 30 em 30 dias (um dia a menos por mês); a regra mensal por dia do mês (24, 17…) errava de novo em ~2 meses e o dono precisava reajustar o dia. O banco já aceitava recorrência em dias (migration 048); só faltava a tela.
- **Fica de fora:** trocar a frequência de uma assinatura existente (a frequência, o dia e o início não mudam depois de criados; é encerrar e criar outra, regra da migration 016). A opção livre "a cada N dias" também não entrou: só 30, que é o caso real.

## 18/11/2026 — Meli+ fica mensal no dia 17, não a cada 30 dias (#438)
- **O quê:** a assinatura Meli+ (R$ 39,90, cartão) continua como regra **mensal, dia 17**, a partir de 17/12/2026, que o dono criou depois de usar o "Já foi cobrada…" (cobrança de 17/11).
- **Por quê:** o Meli+ cobra de ~30 em 30 dias (um dia a menos por mês), mas a diferença para o mensal é de 1 a 2 dias por mês e some a cada ~ano; o dono preferiu a regra simples e reajusta o dia se o Mercado Livre se afastar.
- **Fica de fora:** a opção **A cada 30 dias** (#436) existe e serve se ele mudar de ideia (encerrar a regra e criar outra, porque a frequência não muda depois de criada). Ela ainda não foi vista no app real.

## 18/11/2026 — Limpeza das pendências, seção "Achados da análise da aba Cartões" (#439)
- **O quê:** (1) 15 itens que são atalhos ou limites conhecidos saem dos pendentes e vão para uma lista "Limites conhecidos", sem caixa e com o mesmo texto; (2) o plano de **apagar a conferência do banco** (`account_reconciliations`, travas de período conciliado) é **descartado**; (3) multimoeda (F3, F4, F5, cotações históricas) e as ideias antigas (metas, importar extrato, Melhoria_2/_3, "inclui R$ X de assinaturas previstas", base do cartão em relatórios) **ficam como pendentes**.
- **Por quê:** (1) eram "melhorar se incomodar", não tarefas, e inflavam a contagem; (2) em produção há **0 conferências** (conferido em 18/11/2026) e apagar seria uma migration grande, com risco e sem ganho; a função fica no banco, sem uso; (3) o dono quis manter.
- **Como:** só texto, nada apagado; cada item fechado leva a prova na própria linha.

## 19/11/2026 — Renda fixa, renda variável e cripto criam o ativo, não a conta (dono, #440)
- **Pedido:** "se eu escolher uma opção de investimento ou reserva ao criar a conta, ele atualiza lá nos Investimentos e Reservas e vice-versa".
- **Análise:** o app já tinha decidido (10/11) que conta é só a conta corrente e que o que rende é investimento, e que a mesma aplicação como conta **e** como ativo conta duas vezes no patrimônio (o banco não consegue saber). Ligar conta e ativo para se atualizarem seria justamente isso. A saída segura é ter **um registro só**.
- **Decidido (dono):** (1) **Renda fixa, Renda variável e Cripto**, em reais, na Nova conta **criam o ativo em Investimentos** (com o valor inicial como aporte pelo valor, sem conta) em vez de uma conta; (2) **Poupança / reserva** continua só conta. Corretora (saldo a aplicar), Dinheiro e contas em outra moeda seguem como conta (decisões de 10/11).
- **"Vice-versa":** não se aplica. Investimentos já cria só o ativo; a conta de investimento deixa de ser criada. **Reservas** são metas (valor alvo, aportes), não um tipo de conta: não é criada junto da Poupança, para não reservar de novo o dinheiro que já está numa conta.
- **Custo:** o ativo e o aporte são duas chamadas, não uma (não existe função única). Se a segunda falhar, o ativo fica criado sem valor e a tela avisa para lançar o aporte em Investimentos. Data futura e valor negativo são recusados antes. Contas antigas desses tipos seguem como estão (use "Mover para a carteira").

## 19/11/2026 — Orçamento pelo ciclo do dia em que o mês começa (dono, #445)
- **Pedido:** "o orçamento poderia ser também até a data escolhida", com o ciclo do salário (20 a 19). O dono escolheu essa leitura entre quatro (limite com data final e "gasto até uma data" ficaram de fora).
- **Regra:** o ciclo vai do dia D de um mês ao dia D−1 do seguinte, com D = "Dia em que o seu mês começa" das Preferências; a chave do orçamento é o mês em que o ciclo começa (20/11 a 19/12 = Novembro). Dia 1 = mês de calendário.
- **Escopo (limite aceito):** só o Orçamento. O Início (barra de orçamentos e Dinheiro Livre), Lançamentos, Relatórios e Calendário seguem no mês de calendário, então o Orçamento não bate com os totais dessas telas para quem usa o dia 20. Ir por etapas custa essa diferença; fazer tudo de uma vez é outro plano, com revisão de dinheiro por tela.
- **Quem vê o quê:** vale o dia de quem está olhando (preferência pessoal), como já é no Limite diário seguro. Duas pessoas da mesma família com dias diferentes veem o mesmo limite com gastos de janelas diferentes.
- **Virada:** em 19/11 o ciclo atual (20/10 a 19/11) acaba; em 20/11 abre o de novembro, com limites a copiar do mês anterior.

## 20/11/2026 — Campo de valor com os centavos entrando da direita (dono, #450)
- **Pedido:** "na hora que eu coloco o valor não entra vírgula, não entra ponto". O teclado numérico do iPad não tem vírgula nem ponto.
- **Decidido:** nos campos de dinheiro só os dígitos contam e eles preenchem os centavos primeiro (`mascararValor`, em `lib/format.ts`; `Field valorEmReais` e os campos soltos). `1250` → 12,50. Só zeros ou texto sem número esvazia o campo; um `-` no começo é mantido (saldo negativo). O limite do banco (12 dígitos antes da vírgula) é respeitado e o resultado volta pelo `parseBRL` sem perda.
- **Custo aceito:** quem digitava `1500` esperando R$ 1.500,00 agora obtém R$ 15,00 (o campo mostra o valor enquanto se digita). É o preço do modelo "centavos primeiro".
- **Ficou de fora de propósito:** o filtro "Valor a partir de" de Recorrentes (é busca, não lançamento), quantidades, taxa de juros em % e preço por unidade em Investimentos (pode ter mais de 2 casas).
- **Vazio = zero** onde o campo nasce "0,00": saldo inicial da conta e juros e tarifas da baixa de dívida.

## "Pagar parcela" em vez de "Baixar" (#455, 20/11/2026)
- **Pedido:** "não tem um botão confirmar pagamento; como que esse dinheiro vai sair da conta?" (parcela do Funcef, débito em conta).
- **Decidido:** não criar outro mecanismo. `debt_schedule_record_payment` já tira o dinheiro da conta, abate a dívida e marca a parcela na mesma operação; mudou só o texto. "Pagar" quando sai dinheiro de uma conta, "Baixar" no consignado (salário já entrou líquido).
- **Ficou de fora de propósito:** confirmar sozinho no vencimento. O app não recebe o débito do banco, e descontar por conta própria faria o saldo divergir do extrato quando o débito atrasa ou não acontece.

## Parcelamento de fatura: vincular o empréstimo ao cartão (#469, 22/11/2026)

- **Contexto:** a fatura de novembro do CAIXA INFINITE (R$ 18.199,60) foi parcelada pelo banco em 11x (CET 9,07% a.m.). No app ficou como empréstimo à parte, que deixa certos a dívida total e o caixa, mas o cartão mostrava fatura, saldo e limite diferentes do banco. O dono preferiu "colocar no cartão".
- **Opções:** (a) **parcelamento nativo** no cartão (as parcelas viram itens das faturas): mexe no cálculo central das faturas e em vários relatórios, e cada parcela mistura devolução do que já foi gasto (não é despesa) com juros (é despesa) — risco de contar as compras de novembro duas vezes; (b) **vincular** o empréstimo ao cartão só para exibir.
- **Decidido (dono):** (b) vincular. Menor risco, uma PR. O cálculo de faturas e as somas do app não mudam; só duas leituras novas mostram a parcela na fatura e o saldo/limite com ela. Limite conhecido: a fatura do app fica menor que a do banco no valor da parcela (o total do banco aparece no bloco novo).

## Mês é mês; o ciclo é um período à escolha (#467, 22/11/2026)
- **Pedido do dono:** "mês é mês, 01 a 30/31; período é o que escolhemos". A #464 tinha feito o "Este mês" virar o ciclo 20 a 19.
- **Decidido:** "Este mês" (e o padrão ao abrir) é sempre o mês de calendário. O ciclo da pessoa é uma opção a mais no menu de período ("Meu ciclo"), só quando o dia nas Preferências é maior que 1. O Orçamento segue no ciclo (pedido da #445).
- **Consequência para as próximas etapas:** Calendário e Início não precisam virar ciclo; se for o caso, ganham a mesma opção "Meu ciclo".

## Desempenho: consertar o desenho antes de pagar por máquina maior (#472, 25/11/2026)

**Contexto:** o dono quer levar o projeto adiante e "precisamos ter um app livre". Em 25/11 o banco travou com uma família só.

**Decidido:** não subir o plano do banco como solução. O banco tem 24 MB; o problema é o número de consultas por tela e funções que recalculam o histórico inteiro e se chamam em cascata. Ordem: (1) parar de repetir consulta no app; (2) reescrever as funções mais pesadas, cada uma com teste provando que o número não muda; (3) guardar saldos de meses fechados; (4) teste que barra regressão de desempenho.

**Regra para a etapa 1:** só se reaproveita consulta cujo resultado não depende do que mudou na tela, e qualquer gravação feita na tela esvazia a memória. Tarefa automática que falhou não fica lembrada.

## Policy de RLS por família: lista de famílias, não função por linha (#473, 25/11/2026)

**Decidido:** as policies conferem `household_id = any ((select private.my_households())::uuid[])`. A forma antiga, `(select private.is_member(household_id))`, parecia otimizada por causa do `select`, mas o argumento vem da linha e a função rodava para cada linha (medido em produção: 100 vezes mais lenta numa tabela de 5 mil linhas).

**Por quê agora:** era a maior parte do tempo de todas as funções de saldo. Trocar as policies acelera tudo de uma vez, sem reescrever função de dinheiro nenhuma.

## Projeção até 2035: o passado de cada item, calculada no banco (#481, 04/12/2026)

**Decidido:** a linha pontilhada repete o que já se sabe, sem palpite de mercado. Dívida: a taxa do contrato e as parcelas planejadas do cronograma (quando o extrato traz o valor de cada parcela, ele vai para o cronograma com `debt_schedule_set_amounts`). Investimento: a média histórica da cota de cada ativo (ativo com menos de um ano de histórico fica sem rendimento) mais o aporte médio dos últimos 12 meses. Tudo calculado no banco; a tela só desenha. O fim é dez/2035, pedido do dono.

**Por quê:** é a regra que o dono consegue conferir com o extrato, e mantém a regra do projeto de o front não somar dinheiro de relatório. Correção por índice (INPC do empréstimo Funcef, IPCA) e inflação real ficaram de fora: o valor em "dinheiro de hoje" usa 4% ao ano fixos, e a tela diz isso.

## Agenda do financiamento imobiliário: SAC estimada com FGTS de 12 parcelas (#483, 04/12/2026)

**Decidido:** carregar no cronograma as 353 parcelas do financiamento imobiliário da Caixa, com a parcela 60 da planilha da Caixa e as demais por SAC sobre o saldo da planilha, com juros e seguro na proporção da parcela 60. O desconto de FGTS (R$ 100,56) vale só nas parcelas 60 a 71, porque o dono informou que são 12 parcelas.

**Por quê:** o contrato é SAC, e fixar a parcela em R$ 1.242,75 levaria a dívida a zerar em 2042, em vez de 2056. A agenda com a amortização do contrato mostra o que o dono confere no extrato. A TR ficou de fora porque a projeção do app não corrige por índice, o que já está registrado nas pendências.
