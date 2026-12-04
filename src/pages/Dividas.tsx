import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Aviso } from '../components/ui/Aviso'
import { Button } from '../components/ui/Button'
import { MenuAcoes } from '../components/ui/MenuAcoes'
import type { AcaoMenu } from '../components/ui/MenuAcoes'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { Selecao } from '../components/ui/Selecao'
import { CabecalhoPagina } from '../components/ui/CabecalhoPagina'
import { useFamilia } from '../lib/FamiliaContext'
import { aceitaLancamento, hojeSP, listarContas } from '../lib/contas'
import type { Conta } from '../lib/contas'
import { listarCategorias } from '../lib/categorias'
import type { Categoria } from '../lib/categorias'
import { asCents, formatBRL, formatBRLCampo, parseBRL } from '../lib/format'
import type { Cents } from '../lib/format'
import { Folha } from '../components/ui/Folha'
import { LinhasMensais } from '../components/graficos/LinhasMensais'
import { GRAFICO } from '../lib/cores'
import { FIM_PROJECAO, historicoDividas, projecaoDividas } from '../lib/painel'
import type { HistoricoDividas } from '../lib/painel'
import { mensagemErroBanco } from '../lib/erros'
import {
  criarDivida, definirTermosDivida, definirContratoDivida, listarDividas, listarParcelasDivida,
  anularCorrecaoDeSaldo, anularPagamentoDaDivida, arquivarDivida, listarCartoesParaVinculo, vincularCartaoDivida, corrigirSaldoDivida, listarMovimentosDaDivida, definirCategoriaPrincipal, excluirDivida, reativarDivida, registrarPagamentoDivida, registrarPagamentoParcela, renomearDivida,
} from '../lib/dividas'
import type { DadosContratoDivida, Divida, MovimentoDaDivida, ParcelaDivida, TipoDivida } from '../lib/dividas'
import { LIMITE_HISTORICO_DIVIDA } from '../lib/dividas'
import { efeitoNaDivida, rotuloEvento } from '../lib/csv'

function taxaBps(texto: string): number | null {
  const valor = texto.trim().replace(',', '.')
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(valor)) return null
  const percentual = Number(valor)
  return Number.isFinite(percentual) && percentual >= 0 && percentual <= 100 ? Math.round(percentual * 100) : null
}

export default function Dividas() {
  const { familia } = useFamilia()
  const [dividas, setDividas] = useState<Divida[] | null>(null)
  const [contas, setContas] = useState<Conta[]>([])
  // cartões ativos para "Cobrado no cartão" no contrato (migration 148); falha aqui só esconde a escolha
  const [cartoes, setCartoes] = useState<{ id: string; nome: string }[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [erro, setErro] = useState('')
  const [nova, setNova] = useState(false)
  const [pagando, setPagando] = useState<Divida | null>(null)
  const [amortizacaoExtra, setAmortizacaoExtra] = useState(false)
  const [termos, setTermos] = useState<Divida | null>(null)
  const [contrato, setContrato] = useState<Divida | null>(null)
  const [parcelaSelecionada, setParcelaSelecionada] = useState<ParcelaDivida | null>(null)
  const [parcelas, setParcelas] = useState<ParcelaDivida[]>([])
  const [agendaFalhou, setAgendaFalhou] = useState(false)
  const [renomeando, setRenomeando] = useState<Divida | null>(null)
  // corrigir saldo pelo extrato (migration 132) e o aviso do resultado
  const [corrigindo, setCorrigindo] = useState<Divida | null>(null)
  const [historicoDe, setHistoricoDe] = useState<Divida | null>(null)
  const [avisoSaldo, setAvisoSaldo] = useState('')
  const [arquivadas, setArquivadas] = useState<Divida[]>([])
  // evolução das dívidas (sem cartão, 12 meses; migration 133): opcional, a tela segue sem ela
  const [evolucao, setEvolucao] = useState<HistoricoDividas | 'erro' | null>(null)
  // projeção até 12/2035 (migration 153); sem ela no banco, ou com erro, o gráfico mostra só o histórico
  const [projecao, setProjecao] = useState<HistoricoDividas | null>(null)
  // confirmação de arquivar/excluir, aberta dentro do card da própria dívida
  const [confirmando, setConfirmando] = useState<{ tipo: 'arquivar' | 'excluir'; divida: Divida } | null>(null)

  const carregar = useCallback(async () => {
    if (!familia?.id) return
    try {
      const hoje = hojeSP()
      const [lista, contasAtuais, cats, agenda, listaArquivadas] = await Promise.all([
        listarDividas(familia.id, hoje),
        listarContas(familia.id),
        listarCategorias(familia.id),
        // desde sempre: parcela vencida e ainda não baixada aparece primeiro (antes ficava escondida por começar em hoje)
        listarParcelasDivida(familia.id, '2000-01-01', '2100-01-01').then((a) => { setAgendaFalhou(false); return a })
          .catch(() => { setAgendaFalhou(true); return [] as ParcelaDivida[] }),
        listarDividas(familia.id, hoje, 'arquivadas').catch(() => []),
      ])
      setDividas(lista)
      setArquivadas(listaArquivadas)
      historicoDividas(familia.id, hoje).then(setEvolucao).catch(() => setEvolucao('erro'))
      projecaoDividas(familia.id, hoje, FIM_PROJECAO).then(setProjecao).catch(() => setProjecao(null))
      listarCartoesParaVinculo(familia.id).then(setCartoes).catch(() => setCartoes([]))
      // todas as parcelas, até a última: a tela agrupa por dívida (antes, as 12 primeiras de todas juntas escondiam dívidas)
      setParcelas(agenda)
      // vindo de Lançamentos ("Baixar parcela"): abre a baixa daquela parcela e limpa o endereço
      const baixar = new URLSearchParams(window.location.search).get('baixar')
      if (baixar) {
        const alvo = agenda.find((p) => p.id === baixar)
        if (alvo) setParcelaSelecionada(alvo)
        window.history.replaceState(null, '', window.location.pathname)
      }
      // só contas em reais pagam dívida (multimoeda F2: cartão, dívida e provento seguem em reais; o banco também recusa)
      setContas(contasAtuais.contas.filter((c) => c.ativa && aceitaLancamento(c, 'cartao_divida_provento')))
      setCategorias(cats.filter((c) => c.tipo === 'expense' && c.ativa))
      setErro('')
    } catch (e) {
      setErro(mensagemErroBanco(e))
    }
  }, [familia?.id])

  useEffect(() => { void carregar() }, [carregar])

  async function salvarNova(d: { nome: string; tipo: TipoDivida; dataReferencia: string; saldoReferencia: Cents }) {
    if (!familia?.id) return
    try {
      await criarDivida(d)
      setNova(false)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarPagamento(d: Parameters<typeof registrarPagamentoDivida>[0]) {
    try {
      await registrarPagamentoDivida(d)
      setPagando(null)
      setAmortizacaoExtra(false)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function reativar(d: Divida) {
    try {
      await reativarDivida(d.id)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarSaldo(d: Divida, data: string, saldo: Cents) {
    try {
      const gravou = await corrigirSaldoDivida(d.id, data, saldo)
      setCorrigindo(null)
      setAvisoSaldo(gravou
        ? `Saldo de ${d.nome} corrigido para ${formatBRL(saldo)} em ${data.split('-').reverse().join('/')}.`
        : `O saldo de ${d.nome} já era ${formatBRL(saldo)} nessa data: nada foi alterado.`)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarNome(id: string, nome: string) {
    try {
      await renomearDivida(id, nome)
      setRenomeando(null)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarTermos(id: string, taxa: number, minimo: Cents) {
    try {
      await definirTermosDivida(id, taxa, minimo)
      setTermos(null)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarContrato(id: string, dados: DadosContratoDivida, cartaoId: string | null) {
    try {
      await definirContratoDivida(id, dados)
      // o vínculo com o cartão só é gravado quando muda (não chama a função nova à toa, nem antes da migration 148 existir)
      const atual = dividas?.find((d) => d.id === id)?.cartaoVinculadoId ?? null
      if (cartaoId !== atual) await vincularCartaoDivida(id, cartaoId)
      setContrato(null)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  async function salvarPagamentoAgendado(d: Parameters<typeof registrarPagamentoParcela>[0]) {
    try {
      await registrarPagamentoParcela(d)
      setParcelaSelecionada(null)
      await carregar()
    } catch (e) { setErro(mensagemErroBanco(e)) }
  }

  if (!familia) return null

  return (
    <>
      <CabecalhoPagina
        titulo="Dívidas e empréstimos"
        descricao="Acompanhe o saldo devedor real e registre os pagamentos de empréstimos e financiamentos."
        acoes={!nova && <Button onClick={() => setNova(true)}>Nova dívida</Button>}
      />

      {erro && <div className="mb-4"><Aviso tipo="erro">{erro}</Aviso></div>}

      {nova && (
        <FormNovaDivida aoSalvar={salvarNova} aoCancelar={() => setNova(false)} />
      )}

      {pagando && (
        <FormPagamento
          divida={pagando}
          contas={contas}
          categorias={categorias}
          aoSalvar={salvarPagamento}
          extraObrigatorio={amortizacaoExtra}
          aoCancelar={() => { setPagando(null); setAmortizacaoExtra(false) }}
        />
      )}

      {termos && (
        <FormTermos divida={termos} aoSalvar={salvarTermos} aoCancelar={() => setTermos(null)} />
      )}

      {contrato && (
        <FormContrato divida={contrato} contas={contas} cartoes={cartoes} aoSalvar={salvarContrato} aoCancelar={() => setContrato(null)} />
      )}

      {parcelaSelecionada && dividas && (() => {
        const dividaParcela = dividas.find((d) => d.id === parcelaSelecionada.dividaId)
        return dividaParcela ? <FormPagamento
          divida={dividaParcela}
          contas={contas}
          categorias={categorias}
          parcela={parcelaSelecionada}
          aoSalvar={salvarPagamento}
          aoSalvarParcela={salvarPagamentoAgendado}
          aoCancelar={() => setParcelaSelecionada(null)}
        /> : null
      })()}

      {avisoSaldo && <div className="mb-4" role="status"><Aviso tipo="info">{avisoSaldo}</Aviso></div>}

      {historicoDe && familia?.id && (
        <FolhaHistorico familiaId={familia.id} divida={historicoDe} aoFechar={() => setHistoricoDe(null)} aoMudar={carregar} />
      )}

      {corrigindo && (
        <FormCorrigirSaldo divida={corrigindo} aoSalvar={salvarSaldo} aoCancelar={() => setCorrigindo(null)} />
      )}

      {renomeando && (
        <FormRenomear divida={renomeando} aoSalvar={salvarNome} aoCancelar={() => setRenomeando(null)} />
      )}

      {dividas === null && !erro && <p role="status" className="text-sm text-slate-600">Carregando dívidas…</p>}

      {dividas?.length === 0 && !nova && (
        <EmptyState
          titulo="Nenhum empréstimo ou financiamento cadastrado"
          descricao="Cadastre o saldo devedor atual de um empréstimo ou financiamento. Cartões continuam sendo gerenciados na tela Cartões."
          acao={<Button onClick={() => setNova(true)}>Cadastrar dívida</Button>}
        />
      )}

      {dividas && dividas.length > 0 && (
        <>
          <section className="mb-8" aria-labelledby="titulo-dividas-ativas">
            <h2 id="titulo-dividas-ativas" className="mb-3 text-lg font-semibold">Empréstimos e financiamentos</h2>
            <ul className="flex flex-col gap-3">
              {dividas.map((d) => {
                // a parcela em aberto mais próxima desta dívida (a agenda já vem do banco em ordem de vencimento)
                const proxima = parcelas.find((p) => p.dividaId === d.id)
                const forma = d.formaPagamento === 'payroll' ? 'desconto em folha'
                  : d.formaPagamento === 'account_debit' ? `débito em ${contas.find((c) => c.id === d.contaPagamentoId)?.nome ?? 'conta'}`
                  : d.formaPagamento === 'boleto' ? 'boleto' : d.formaPagamento === 'manual' ? 'pagamento manual' : null
                const semParcelas = d.parcelasRestantes == null || d.parcelasRestantes === 0
                const acoes: AcaoMenu[] = [
                  semParcelas
                    ? { rotulo: 'Registrar pagamento', aoEscolher: () => { setAmortizacaoExtra(false); setPagando(d) } }
                    : { rotulo: 'Amortização extra', aoEscolher: () => { setAmortizacaoExtra(true); setPagando(d) } },
                  { rotulo: 'Contrato e parcelas', aoEscolher: () => setContrato(d) },
                  { rotulo: 'Corrigir saldo pelo extrato', aoEscolher: () => { setAvisoSaldo(''); setCorrigindo(d) } },
                  { rotulo: 'Histórico', aoEscolher: () => setHistoricoDe(d) },
                  { rotulo: 'Parâmetros da dívida', aoEscolher: () => setTermos(d) },
                  { rotulo: 'Renomear', aoEscolher: () => setRenomeando(d) },
                  { rotulo: 'Arquivar', aoEscolher: () => setConfirmando({ tipo: 'arquivar', divida: d }), desabilitado: confirmando !== null },
                  { rotulo: 'Excluir', aoEscolher: () => setConfirmando({ tipo: 'excluir', divida: d }), desabilitado: confirmando !== null, perigo: true },
                ]
                return (
                  <li key={d.id}>
                    <Card>
                      {/* uma dívida por linha, como na lista de contratos do banco (pedido do dono, 10/11/2026): o essencial à
                          vista, as ações no ⋯ e o resto em "Detalhes" */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{d.nome}</p>
                          <p className="text-sm text-slate-500">{[d.tipo === 'loan' ? 'Empréstimo' : 'Financiamento', d.credor, forma].filter(Boolean).join(' · ')}</p>
                        </div>
                        <div className="flex shrink-0 items-start gap-1">
                          <div className="text-right">
                            <p className="text-xs font-semibold text-slate-500">Saldo devedor</p>
                            <p className="text-xl font-bold tabular-nums text-marinho">{formatBRL(d.saldo)}</p>
                          </div>
                          <MenuAcoes rotulo={`Ações de ${d.nome}`} acoes={acoes} />
                        </div>
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-sm">
                        <div><dt className="text-xs text-slate-500">Parcela</dt><dd className="m-0 font-semibold tabular-nums">{d.valorParcela !== null ? formatBRL(d.valorParcela) : '—'}</dd></div>
                        <div><dt className="text-xs text-slate-500">Restam</dt><dd className="m-0 font-semibold">{d.parcelasRestantes !== null ? `${d.parcelasRestantes} de ${d.parcelasOriginais}` : '—'}</dd></div>
                        <div><dt className="text-xs text-slate-500">Próxima</dt><dd className="m-0 font-semibold">{proxima ? proxima.vencimento.split('-').reverse().join('/') : '—'}</dd></div>
                      </dl>
                      {proxima && (
                        <div className="mt-3">
                          <Button variante="pilula" compacto onClick={() => setParcelaSelecionada(proxima)}
                            aria-label={`${verboDaParcela(proxima)} a parcela de ${proxima.vencimento.split('-').reverse().join('/')}, ${d.nome}`}>
                            {verboDaParcela(proxima)} parcela de {proxima.vencimento.split('-').reverse().slice(0, 2).join('/')}
                          </Button>
                        </div>
                      )}
                      {confirmando?.divida.id === d.id && (
                        <ConfirmarArquivarExcluir tipo={confirmando.tipo} divida={d} aoFechar={() => setConfirmando(null)}
                          aoConcluir={async () => { setConfirmando(null); await carregar() }} />
                      )}
                      <details className="mt-2 text-sm">
                        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-azul">Detalhes</summary>
                        <dl className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          <div><dt className="text-xs text-slate-500">Taxa mensal</dt><dd className="m-0 font-semibold">{(d.taxaMensalBps / 100).toFixed(2).replace('.', ',')}%</dd></div>
                          <div><dt className="text-xs text-slate-500">Compromissos futuros</dt><dd className="m-0 font-semibold tabular-nums">{formatBRL(d.compromissos)}</dd></div>
                          <div><dt className="text-xs text-slate-500">Pagamento mínimo</dt><dd className="m-0 font-semibold tabular-nums">{formatBRL(d.pagamentoMinimo)}</dd></div>
                          {d.diaPagamento !== null && <div><dt className="text-xs text-slate-500">Vencimento</dt><dd className="m-0 font-semibold">Dia {d.diaPagamento}</dd></div>}
                          {d.numeroContrato && <div><dt className="text-xs text-slate-500">Contrato</dt><dd className="m-0 font-semibold">{d.numeroContrato}</dd></div>}
                        </dl>
                        <CategoriaDaParcela divida={d} categorias={categorias} aoMudar={carregar} />
                      </details>
                    </Card>
                  </li>
                )
              })}
            </ul>
          </section>
          {evolucao && evolucao !== 'erro' && <EvolucaoDasDividas historico={evolucao} projecao={projecao} />}
          {evolucao === 'erro' && <p className="mb-8 text-xs text-slate-600">A evolução das dívidas não carregou agora.</p>}
          {agendaFalhou && (
            <div className="mb-4"><Aviso tipo="erro">Não foi possível carregar as próximas parcelas agora. Recarregue a página em instantes.</Aviso></div>
          )}
          {parcelas.length > 0 && (
            <details className="mb-8">
              <summary className="inline-flex min-h-11 cursor-pointer items-center text-lg font-semibold">Todas as próximas parcelas ({parcelas.length})</summary>
              <div className="flex flex-col gap-3">
                {agruparPorDivida(parcelas).map((g) => (
                  <AgendaDaDivida key={g.dividaId} nome={g.nome} parcelas={g.parcelas} aoBaixar={setParcelaSelecionada} />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Parcelas futuras são compromissos planejados. Elas não reduzem o saldo da conta nem o saldo devedor até a confirmação do pagamento.</p>
            </details>
          )}
        </>
      )}
      {arquivadas.length > 0 && (
        <section className="mb-8" aria-labelledby="titulo-dividas-arquivadas">
          <h2 id="titulo-dividas-arquivadas" className="mb-1 text-lg font-semibold">Arquivadas</h2>
          <p className="mb-3 text-sm text-slate-600">Quitadas e guardadas: não aparecem na lista nem nas escolhas. O histórico de pagamentos continua valendo.</p>
          <ul className="flex flex-col gap-2">
            {arquivadas.map((d) => (
              <li key={d.id}>
                <Card className="opacity-80">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{d.nome}</p>
                      <p className="text-sm text-slate-500">{d.tipo === 'loan' ? 'Empréstimo' : 'Financiamento'} · arquivada</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button compacto variante="secundario" onClick={() => void reativar(d)} aria-label={`Reativar ${d.nome}`}>Reativar</Button>
                      <Button compacto variante="fantasma" disabled={confirmando !== null} onClick={() => setConfirmando({ tipo: 'excluir', divida: d })} aria-label={`Excluir ${d.nome}`}>Excluir</Button>
                    </div>
                  </div>
                  {confirmando?.divida.id === d.id && (
                    <ConfirmarArquivarExcluir tipo={confirmando.tipo} divida={d} aoFechar={() => setConfirmando(null)}
                      aoConcluir={async () => { setConfirmando(null); await carregar() }} />
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function FormNovaDivida({ aoSalvar, aoCancelar }: {
  aoSalvar: (d: { nome: string; tipo: TipoDivida; dataReferencia: string; saldoReferencia: Cents }) => Promise<void>
  aoCancelar: () => void
}) {
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoDivida>('loan')
  const [data, setData] = useState(hojeSP())
  const [saldoTexto, setSaldoTexto] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const saldo = parseBRL(saldoTexto)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim() || !data || saldo === null || saldo < 0) {
      setErro('Informe nome, data e um saldo devedor válido, igual ou maior que zero.')
      return
    }
    setErro('')
    setEnviando(true)
    try { await aoSalvar({ nome, tipo, dataReferencia: data, saldoReferencia: saldo }) }
    finally { setEnviando(false) }
  }

  return (
    <Folha titulo="Cadastrar empréstimo ou financiamento" aoFechar={aoCancelar}>
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <Field rotulo="Nome" placeholder="Ex.: Financiamento do imóvel" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
        <Selecao rotulo="Modalidade" valor={tipo} aoMudar={(v) => setTipo(v as TipoDivida)} opcoes={[['loan', 'Empréstimo'], ['financing', 'Financiamento']]} />
        <Field rotulo="Saldo devedor atual (R$)" valorEmReais placeholder="Ex.: 85.000,00" value={saldoTexto} onChange={(e) => setSaldoTexto(e.target.value)} />
        <Field rotulo="Data de referência do saldo" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        <p className="text-sm text-slate-600 md:col-span-2">Use o saldo devedor informado pelo banco na data escolhida. Não informe a soma das parcelas futuras.</p>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" carregando={enviando}>Cadastrar</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

function primeiroVencimento(dia: number): string {
  const [ano, mes, diaHoje] = hojeSP().split('-').map(Number)
  const dataMes = dia >= diaHoje ? new Date(Date.UTC(ano, mes - 1, 1)) : new Date(Date.UTC(ano, mes, 1))
  const y = dataMes.getUTCFullYear()
  const m = dataMes.getUTCMonth() + 1
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`
}

function FormContrato({ divida, contas, cartoes, aoSalvar, aoCancelar }: {
  divida: Divida
  contas: Conta[]
  cartoes: { id: string; nome: string }[]
  aoSalvar: (id: string, dados: DadosContratoDivida, cartaoId: string | null) => Promise<void>
  aoCancelar: () => void
}) {
  const diaInicial = divida.diaPagamento ?? 10
  const [credor, setCredor] = useState(divida.credor ?? '')
  const [numero, setNumero] = useState(divida.numeroContrato ?? '')
  const [originais, setOriginais] = useState(String(divida.parcelasOriginais ?? 60))
  const [restantes, setRestantes] = useState(String(divida.parcelasRestantes ?? 60))
  const [valor, setValor] = useState(divida.valorParcela === null ? '' : formatBRLCampo(divida.valorParcela))
  const [dia, setDia] = useState(String(diaInicial))
  const [forma, setForma] = useState<NonNullable<Divida['formaPagamento']>>(divida.formaPagamento ?? 'account_debit')
  const [conta, setConta] = useState(divida.contaPagamentoId ?? contas[0]?.id ?? '')
  const [primeiro, setPrimeiro] = useState(divida.primeiraDataVencimento ?? primeiroVencimento(diaInicial))
  const [cartao, setCartao] = useState(divida.cartaoVinculadoId ?? '')
  // o cartão já vinculado que depois foi arquivado continua como opção (senão a tela diria "não é cobrado" sem ser verdade)
  const opcoesCartao: [string, string][] = cartoes.map((c) => [c.id, c.nome])
  if (divida.cartaoVinculadoId && !cartoes.some((c) => c.id === divida.cartaoVinculadoId)) opcoesCartao.push([divida.cartaoVinculadoId, 'Cartão arquivado'])
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const nOriginais = Number(originais)
    const nRestantes = Number(restantes)
    const valorCents = parseBRL(valor)
    const nDia = Number(dia)
    if (!Number.isInteger(nOriginais) || nOriginais < 1 || nOriginais > 1200 ||
        !Number.isInteger(nRestantes) || nRestantes < 0 || nRestantes > nOriginais ||
        valorCents === null || valorCents <= 0 || !Number.isInteger(nDia) || nDia < 1 || nDia > 31 ||
        !primeiro || (forma === 'account_debit' && !conta)) {
      setErro('Confira o prazo, o valor da prestação, o dia de vencimento e a conta de débito.')
      return
    }
    setErro('')
    setEnviando(true)
    try {
      await aoSalvar(divida.id, {
        credor, numeroContrato: numero, parcelasOriginais: nOriginais, parcelasRestantes: nRestantes,
        valorParcela: valorCents, diaPagamento: nDia, formaPagamento: forma,
        contaPagamentoId: forma === 'account_debit' ? conta : null,
        primeiraDataVencimento: primeiro,
      }, cartao || null)
    } finally { setEnviando(false) }
  }

  return (
    <Folha titulo={`Contrato e parcelas: ${divida.nome}`} aoFechar={aoCancelar}>
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <Field rotulo="Credor / instituição" value={credor} onChange={(e) => setCredor(e.target.value)} maxLength={100} placeholder="Ex.: Banco" />
        <Field rotulo="Número do contrato (opcional)" value={numero} onChange={(e) => setNumero(e.target.value)} maxLength={80} />
        <Field rotulo="Prazo original (parcelas)" type="number" value={originais} onChange={(e) => setOriginais(e.target.value)} min={1} max={1200} />
        <Field rotulo="Parcelas restantes" type="number" value={restantes} onChange={(e) => setRestantes(e.target.value)} min={0} max={1200} />
        <Field rotulo="Valor da prestação (R$)" valorEmReais value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex.: 1.250,00" />
        <Field rotulo="Dia de vencimento" type="number" value={dia} onChange={(e) => {
          setDia(e.target.value)
          const n = Number(e.target.value)
          if (Number.isInteger(n) && n >= 1 && n <= 31) setPrimeiro(primeiroVencimento(n))
        }} min={1} max={31} />
        <Field rotulo="Data do próximo vencimento" type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} />
        <Selecao rotulo="Forma de pagamento" valor={forma} aoMudar={(v) => setForma(v as NonNullable<Divida['formaPagamento']>)} opcoes={[
          ['account_debit', 'Débito automático em conta'], ['boleto', 'Boleto'], ['payroll', 'Consignado / desconto em folha'], ['manual', 'Pagamento manual'],
        ]} />
        {forma === 'account_debit' && (
          <Selecao rotulo="Conta do débito automático" valor={conta} aoMudar={setConta} todos="Selecione a conta"
            opcoes={contas.map((c) => [c.id, c.nome])} />
        )}
        {opcoesCartao.length > 0 && (
          <div className="md:col-span-2">
            <Selecao rotulo="Cobrado no cartão (opcional)" valor={cartao} aoMudar={setCartao} todos="Não é cobrado em cartão"
              opcoes={opcoesCartao} />
            <p className="mt-1 text-xs text-slate-500">Ex.: parcelamento de fatura. A parcela aparece na fatura do cartão e o saldo e o limite do cartão passam a contar com ela. Continue pagando a parcela aqui, em Dívidas.</p>
          </div>
        )}
        {forma === 'payroll' && (
          <p className="text-sm text-slate-600 md:col-span-2">O consignado será exibido como compromisso. Ao confirmar a parcela, o saldo da dívida será atualizado sem criar uma segunda saída bancária.</p>
        )}
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" carregando={enviando}>Salvar contrato e gerar parcelas</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

function FormTermos({ divida, aoSalvar, aoCancelar }: {
  divida: Divida
  aoSalvar: (id: string, taxa: number, minimo: Cents) => Promise<void>
  aoCancelar: () => void
}) {
  const [taxaTexto, setTaxaTexto] = useState((divida.taxaMensalBps / 100).toFixed(2).replace('.', ','))
  const [minimoTexto, setMinimoTexto] = useState(formatBRLCampo(divida.pagamentoMinimo))
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    const taxa = taxaBps(taxaTexto)
    const minimo = parseBRL(minimoTexto)
    if (taxa === null || minimo === null || minimo < 0) {
      setErro('Informe uma taxa mensal entre 0 e 100% e um pagamento mínimo válido.')
      return
    }
    setErro('')
    setEnviando(true)
    try { await aoSalvar(divida.id, taxa, minimo) }
    finally { setEnviando(false) }
  }
  return (
    <Folha titulo={`Parâmetros: ${divida.nome}`} aoFechar={aoCancelar}>
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <Field rotulo="Taxa de juros mensal (%)" inputMode="decimal" placeholder="Ex.: 1,50" value={taxaTexto} onChange={(e) => setTaxaTexto(e.target.value)} />
        <Field rotulo="Pagamento mínimo mensal (R$)" valorEmReais value={minimoTexto} onChange={(e) => setMinimoTexto(e.target.value)} />
        <p className="text-sm text-slate-600 md:col-span-2">A taxa é armazenada em pontos-base. O pagamento mínimo considera o valor total da prestação, incluindo juros.</p>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" carregando={enviando}>Salvar parâmetros</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

/** Valor da opção "Nenhuma (FGTS ou fora do app)" na conta de saída da amortização extra. */
const SEM_CONTA = '__sem_conta__'

/**
 * "Pagar" quando a confirmação tira dinheiro de uma conta; "Baixar" no consignado, em que o salário já entrou líquido e
 * nenhuma conta muda (dono, 20/11/2026: procurava um "confirmar pagamento" e não achava que "baixar" debitava a conta).
 */
function verboDaParcela(p: Pick<ParcelaDivida, 'formaPagamento'>): 'Pagar' | 'Baixar' {
  return p.formaPagamento === 'payroll' ? 'Baixar' : 'Pagar'
}

function FormPagamento({ divida, contas, categorias, aoSalvar, aoCancelar, parcela, aoSalvarParcela, extraObrigatorio = false }: {
  divida: Divida
  contas: Conta[]
  categorias: Categoria[]
  aoSalvar: (d: Parameters<typeof registrarPagamentoDivida>[0]) => Promise<void>
  aoCancelar: () => void
  parcela?: ParcelaDivida
  aoSalvarParcela?: (d: Parameters<typeof registrarPagamentoParcela>[0]) => Promise<void>
  extraObrigatorio?: boolean
}) {
  const consignado = parcela?.formaPagamento === 'payroll'
  const normalizarCategoria = (nome: string) => nome.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()
  const categoriaFinanciamento = categorias.find((c) => normalizarCategoria(c.nome) === 'financiamento')
    ?? categorias.find((c) => normalizarCategoria(c.nome) === 'financiamyto')
  const categoriaHabitacao = categorias.find((c) => normalizarCategoria(c.nome) === 'habitacao')
  const categoriaMoradia = categorias.find((c) => normalizarCategoria(c.nome) === 'moradia')
  const categoriaJurosPadrao = categoriaFinanciamento ?? categoriaHabitacao ?? categoriaMoradia
  const [data, setData] = useState(hojeSP())
  const [contaId, setContaId] = useState(parcela?.contaPagamentoId ?? contas[0]?.id ?? '')
  const [totalTexto, setTotalTexto] = useState(parcela ? formatBRLCampo(parcela.valor) : '')
  const [jurosTexto, setJurosTexto] = useState('0,00')
  const [tarifaTexto, setTarifaTexto] = useState('0,00')
  const [categoriaId, setCategoriaId] = useState(categoriaJurosPadrao?.id ?? '')
  const [extra, setExtra] = useState(extraObrigatorio)
  // (103) depois de uma amortização extra com parcelas em aberto, o banco reduz o prazo ou a parcela: o dono informa o que veio no extrato
  const [modo, setModo] = useState<'' | 'term' | 'installment'>('')
  const [prazoTexto, setPrazoTexto] = useState('')
  const [novaParcelaTexto, setNovaParcelaTexto] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const total = parseBRL(totalTexto)
  // campo vazio = zero (a máscara esvazia o campo quando só há zeros; os dois nascem "0,00")
  const juros = parseBRL(jurosTexto.trim() === '' ? '0' : jurosTexto)
  const tarifa = parseBRL(tarifaTexto.trim() === '' ? '0' : tarifaTexto)
  const principal = total !== null && juros !== null && tarifa !== null ? asCents(total - juros - tarifa) : null
  const precisaCategoria = !consignado && ((juros ?? 0) > 0 || (tarifa ?? 0) > 0)
  // amortização extra paga fora das contas do app (ex.: FGTS): nenhuma conta muda, só o saldo da dívida (migration 102)
  const podeSemConta = !parcela && extra
  const semConta = podeSemConta && contaId === SEM_CONTA
  const ajusta = !parcela && extra && divida.parcelasRestantes !== null && divida.parcelasRestantes > 0 && divida.valorParcela !== null
  const prazoNovo = /^\d+$/.test(prazoTexto.trim()) ? Number(prazoTexto.trim()) : null
  const parcelaNova = parseBRL(novaParcelaTexto)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (semConta && ((juros ?? 0) > 0 || (tarifa ?? 0) > 0)) {
      setErro('Sem conta (ex.: FGTS), registre só a amortização: juros e tarifas ficam em zero.')
      return
    }
    if (!data || (!consignado && !contaId) || total === null || total <= 0 || juros === null || juros < 0 ||
        tarifa === null || tarifa < 0 || principal === null || principal < 0 ||
        (precisaCategoria && !categoriaId)) {
      setErro('Confira a conta, a data e os valores. Juros e tarifas não podem superar o pagamento.')
      return
    }
    let ajuste: Parameters<typeof registrarPagamentoDivida>[0]['ajuste']
    if (ajusta) {
      if (modo === '') { setErro('Informe se a amortização reduziu o prazo ou a parcela.'); return }
      if (modo === 'term') {
        if (prazoNovo === null || prazoNovo > (divida.parcelasRestantes ?? 0)) {
          setErro(`Informe as parcelas restantes depois da amortização (de 0 a ${divida.parcelasRestantes}).`)
          return
        }
        ajuste = { modo: 'term', parcelasRestantes: prazoNovo }
      } else {
        if (parcelaNova === null || parcelaNova <= 0 || divida.valorParcela === null || parcelaNova > divida.valorParcela) {
          setErro(`Informe a parcela nova, maior que zero e não maior que a atual (${(divida.valorParcela === null ? '—' : formatBRL(divida.valorParcela))}).`)
          return
        }
        ajuste = { modo: 'installment', valorParcela: parcelaNova }
      }
    }
    setErro('')
    setEnviando(true)
    try {
      if (parcela && aoSalvarParcela) {
        await aoSalvarParcela({
          parcelaId: parcela.id, data, contaId: consignado ? null : contaId,
          principal, juros, tarifa, categoriaId: precisaCategoria ? categoriaId : null, extra,
        })
      } else {
        await aoSalvar({
          dividaId: divida.id, data, contaId: semConta ? null : contaId, principal, juros, tarifa,
          categoriaId: precisaCategoria ? categoriaId : null, extra, ajuste,
        })
      }
    } finally { setEnviando(false) }
  }

  return (
    <Folha titulo={`${parcela ? `${verboDaParcela(parcela)} parcela` : 'Registrar pagamento'}: ${divida.nome}`} aoFechar={aoCancelar}>
      {consignado ? (
        <Aviso tipo="info">Consignado: informe quanto da parcela é juros e tarifa. Só o principal abate o saldo devedor. A baixa não cria saída na conta, pois o salário já está líquido.</Aviso>
      ) : contas.length === 0 && <Aviso tipo="erro">Cadastre ou reative uma conta antes de registrar o pagamento.</Aviso>}
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <Field rotulo="Data do pagamento" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        {!consignado && (
          <Selecao rotulo="Conta de saída" valor={contaId} aoMudar={setContaId} todos="Selecione a conta"
            opcoes={[...contas.map((c): [string, string] => [c.id, c.nome]), ...(podeSemConta ? [[SEM_CONTA, 'Nenhuma (FGTS ou fora do app)'] as [string, string]] : [])]} />
        )}
        <Field rotulo={consignado ? 'Valor da parcela descontada (R$)' : 'Valor total pago (R$)'} valorEmReais
          placeholder="Ex.: 1.250,00" value={totalTexto} onChange={(e) => setTotalTexto(e.target.value)} />
        <Field rotulo="Juros incluídos (R$)" valorEmReais value={jurosTexto} onChange={(e) => setJurosTexto(e.target.value)} />
        <Field rotulo="Tarifas incluídas (R$)" valorEmReais value={tarifaTexto} onChange={(e) => setTarifaTexto(e.target.value)} />
        {!consignado && (
          <>
            <Selecao rotulo="Categoria para juros/tarifas" valor={categoriaId} aoMudar={setCategoriaId} todos={precisaCategoria ? 'Selecione a categoria' : 'Não necessária'}
              opcoes={categorias.map((c) => [c.id, normalizarCategoria(c.nome) === 'financiamyto' ? 'Financiamento' : c.nome])} desabilitado={!precisaCategoria} />
          </>
        )}
        {parcela && !consignado && (
          <p className="text-sm text-slate-600 md:col-span-2" data-testid="efeito-do-pagamento">
            Ao confirmar, <strong>{total === null ? '—' : formatBRL(total)}</strong> sai de <strong>{contas.find((c) => c.id === contaId)?.nome ?? 'uma conta a escolher'}</strong> na
            data informada e a parcela fica paga. O app não recebe o débito do banco: confirme quando ele aparecer no extrato.
          </p>
        )}
        {semConta && (
          <p className="text-sm text-slate-600 md:col-span-2">Nenhuma conta muda: só o saldo da dívida diminui. Use para amortização com FGTS ou outro dinheiro que não passa pelo app.</p>
        )}
        <p className="text-sm text-slate-600 md:col-span-2">
          Principal a amortizar: <strong>{principal === null || principal < 0 ? '—' : formatBRL(principal)}</strong>.
          {consignado ? ' Juros e tarifa ficam registrados na parcela, sem mexer na conta.' : ' Juros e tarifas são custos separados.'}
        </p>
        {!consignado && !parcela && (
          extraObrigatorio ? (
            <p className="text-sm text-slate-600 md:col-span-2">Este lançamento será registrado como amortização extraordinária, sem dar baixa em uma parcela do cronograma.</p>
          ) : (
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
              Amortização extraordinária de principal
            </label>
          )
        )}
        {ajusta && (
          <fieldset className="grid gap-3 rounded-lg border border-slate-200 p-3 md:col-span-2">
            <legend className="px-1 text-sm font-semibold">Depois da amortização, o banco…</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="modo-amortizacao" checked={modo === 'term'} onChange={() => setModo('term')} />
              reduziu o prazo (a parcela continua a mesma)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="modo-amortizacao" checked={modo === 'installment'} onChange={() => setModo('installment')} />
              reduziu a parcela (o prazo continua o mesmo)
            </label>
            {modo === 'term' && (
              <Field rotulo={`Parcelas restantes agora (hoje ${divida.parcelasRestantes})`} inputMode="numeric"
                value={prazoTexto} onChange={(e) => setPrazoTexto(e.target.value)} />
            )}
            {modo === 'installment' && (
              <Field rotulo={`Parcela nova (R$, hoje ${(divida.valorParcela === null ? '—' : formatBRL(divida.valorParcela))})`} valorEmReais
                value={novaParcelaTexto} onChange={(e) => setNovaParcelaTexto(e.target.value)} />
            )}
            <p className="text-xs text-slate-600">Use o número do extrato ou da simulação do banco: o app não calcula. As parcelas futuras são refeitas com ele; as já pagas não mudam.</p>
          </fieldset>
        )}
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" carregando={enviando} disabled={!consignado && contas.length === 0}>{consignado ? 'Confirmar baixa' : 'Confirmar pagamento'}</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

/**
 * Histórico da dívida (pedido do dono, 17/11/2026): os movimentos, do mais recente ao mais antigo, com o efeito no saldo.
 * "Anular" nas correções pelo extrato (migration 132) e nos pagamentos de parcela (dono, 20/11/2026: lançou com a data errada e
 * não tinha como desfazer). Amortização extra fica de fora: ela pode ter mudado o prazo ou a parcela do contrato, e anular não desfaz isso.
 * Valores de cada movimento como vêm do banco; nada é somado.
 */
function FolhaHistorico({ familiaId, divida, aoFechar, aoMudar }: {
  familiaId: string; divida: Divida; aoFechar: () => void; aoMudar: () => Promise<void> | void
}) {
  const [itens, setItens] = useState<MovimentoDaDivida[] | null>(null)
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [anulando, setAnulando] = useState(false)
  const [aviso, setAviso] = useState('')

  const ler = useCallback(() => {
    listarMovimentosDaDivida(familiaId, divida.id).then(setItens).catch((e) => setErro(mensagemErroBanco(e)))
  }, [familiaId, divida.id])
  useEffect(() => { ler() }, [ler])

  async function anular(id: string, pagamento: boolean) {
    setAnulando(true); setErro('')
    try {
      if (pagamento) await anularPagamentoDaDivida(id); else await anularCorrecaoDeSaldo(id)
      setConfirmando(null)
      setAviso(pagamento
        ? 'Pagamento anulado. O dinheiro voltou para a conta e a parcela voltou a ficar em aberto; os juros e as tarifas da mesma baixa foram anulados junto. Agora dá para lançar de novo na data certa.'
        : 'Correção anulada. O saldo voltou ao que era antes dela.')
      ler()
      await aoMudar()
    } catch (e) {
      setErro(mensagemErroBanco(e))
    } finally {
      setAnulando(false)
    }
  }

  const ehCorrecao = (tipo: string) => tipo === 'adjust_up' || tipo === 'adjust_down'
  // pagamento de parcela (por conta ou descontado em folha); a amortização extra não entra (ver o comentário do componente)
  const ehPagamento = (tipo: string) => tipo === 'payment' || tipo === 'payroll_payment'
  return (
    <Folha titulo={`Histórico: ${divida.nome}`} aoFechar={aoFechar}>
      {erro && <div className="mb-3"><Aviso tipo="erro">{erro}</Aviso></div>}
      {aviso && <div className="mb-3" role="status"><Aviso tipo="info">{aviso}</Aviso></div>}
      {itens === null && !erro ? (
        <p className="text-sm text-slate-600" role="status">Carregando…</p>
      ) : itens && itens.length === 0 ? (
        <p className="text-sm text-slate-600">Nenhum movimento desde o cadastro. O saldo é o informado no cadastro.</p>
      ) : itens && (
        <>
          <ul className="divide-y divide-slate-100" aria-label={`Movimentos de ${divida.nome}`}>
            {itens.map((m) => {
              const efeito = efeitoNaDivida[m.tipo] ?? 0
              return (
                <li key={m.id} className={`py-3 text-sm ${m.anulado ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${m.anulado ? 'line-through' : ''}`}>
                        {ehCorrecao(m.tipo) ? (m.tipo === 'adjust_up' ? 'Correção pelo extrato (aumentou)' : 'Correção pelo extrato (diminuiu)') : (rotuloEvento[m.tipo] ?? m.tipo)}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {m.data.split('-').reverse().join('/')}
                        {efeito === 0 ? ' · não muda o saldo' : ''}
                        {m.comConta ? ' · com conta' : ''}
                        {m.anulado ? ' · anulado' : ''}
                      </span>
                    </span>
                    <span className={`shrink-0 tabular-nums font-semibold ${efeito > 0 ? 'text-prejuizo' : efeito < 0 ? 'text-lucro' : 'text-slate-600'}`}>
                      {efeito > 0 ? '+' : efeito < 0 ? '−' : ''}{formatBRL(m.valor)}
                    </span>
                    {(ehCorrecao(m.tipo) || ehPagamento(m.tipo)) && !m.anulado && confirmando !== m.id && (
                      <button type="button" onClick={() => { setAviso(''); setConfirmando(m.id) }}
                        aria-label={`Anular ${ehPagamento(m.tipo) ? 'pagamento' : 'correção'} de ${m.data.split('-').reverse().join('/')}`}
                        className="min-h-11 shrink-0 rounded-lg px-3 font-semibold text-prejuizo hover:bg-prejuizo-fundo">Anular</button>
                    )}
                  </div>
                  {confirmando === m.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-fundo p-2" role="group" aria-label="Confirmar anulação">
                      <p className="w-full text-xs text-slate-600">
                        {ehPagamento(m.tipo)
                          ? 'O pagamento deixa de existir: o dinheiro volta para a conta, a parcela volta a ficar em aberto e os juros e as tarifas da mesma baixa são anulados junto. Use para um pagamento lançado errado; depois, lance de novo na data certa.'
                          : 'O saldo volta ao que era sem esta correção. Depois, dá para lançar pagamentos com data anterior a ela.'}
                      </p>
                      <Button variante="perigo" carregando={anulando} onClick={() => void anular(m.id, ehPagamento(m.tipo))}>{ehPagamento(m.tipo) ? 'Anular pagamento' : 'Anular correção'}</Button>
                      <Button variante="secundario" onClick={() => setConfirmando(null)}>Cancelar</Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {itens.length >= LIMITE_HISTORICO_DIVIDA && (
            <p className="mt-2 text-xs text-slate-500">Mostrando os {LIMITE_HISTORICO_DIVIDA} movimentos mais recentes.</p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            "+" aumenta a dívida e "−" diminui. Juros e tarifa já pagos não mudam o saldo (saem da conta). Só a correção pelo extrato pode ser anulada aqui.
          </p>
        </>
      )}
    </Folha>
  )
}

/** Até 4 dívidas, cada uma com a sua cor (ordem fixa por nome; a cor segue a dívida, nunca o ranking). Mais que isso: só o total. */
const MAX_LINHAS_DIVIDA = 4

/**
 * Evolução das dívidas (pedido do dono, 17/11/2026): uma linha por empréstimo/financiamento nos últimos 12 meses, sem
 * cartão. Saldos do banco (debt_history_monthly); mês antes do cadastro fica vazio. Com mais de 4 dívidas, só o total
 * (também do banco), para não inventar cor nem somar na tela.
 */
function EvolucaoDasDividas({ historico, projecao }: { historico: HistoricoDividas; projecao: HistoricoDividas | null }) {
  const ordenadas = [...historico.dividas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  // meses da projeção depois do último mês do histórico (o mês atual está nos dois: lá é o saldo de hoje)
  const ultimoReal = historico.meses[historico.meses.length - 1] ?? ''
  const mesesProjetados = (projecao?.meses ?? []).filter((m) => m > ultimoReal)
  const projetada = (id: string) => {
    const d = projecao?.dividas.find((x) => x.id === id)
    return d ? mesesProjetados.map((m) => d.porMes.get(m) ?? null) : undefined
  }
  const porDivida = ordenadas.length > 0 && ordenadas.length <= MAX_LINHAS_DIVIDA
  const series = porDivida
    ? ordenadas.map((d, i) => ({ id: d.id, nome: d.nome, cor: GRAFICO.rosca[i], valores: historico.meses.map((m) => d.porMes.get(m) ?? null), projecao: projetada(d.id) }))
    // o total projetado só soma (no banco) as dívidas com cronograma: com uma sem, ele ficaria baixo, então não se desenha
    : [{ id: 'total', nome: 'Total das dívidas', cor: GRAFICO.rosca[0], valores: historico.meses.map((m) => historico.total.get(m) ?? null),
        projecao: projecao && projecao.dividas.length === historico.dividas.length ? mesesProjetados.map((m) => projecao.total.get(m) ?? null) : undefined }]
  const comProjecao = mesesProjetados.length > 0 && series.some((x) => x.projecao?.some((v) => v !== null))
  const pontos = Math.max(0, ...series.map((x) => x.valores.filter((v) => v !== null).length))
  if (pontos === 0) return null
  return (
    <section className="mb-8" aria-labelledby="titulo-evolucao-dividas" data-testid="evolucao-dividas">
      <h2 id="titulo-evolucao-dividas" className="mb-3 text-lg font-semibold">Evolução das dívidas</h2>
      <Card>
        {pontos < 2 ? (
          <p className="text-sm text-slate-600">O gráfico aparece quando houver pelo menos dois meses de saldo. Por enquanto só há o mês atual.</p>
        ) : (
          <LinhasMensais titulo="Evolução das dívidas" meses={historico.meses} series={series} mesesProjetados={comProjecao ? mesesProjetados : []} />
        )}
        <p className="mt-1 text-xs text-slate-500">
          Saldo devedor no último dia de cada mês, nos últimos 12 meses, sem cartão. O app não calcula juros: o saldo muda com
          os pagamentos e com a correção pelo extrato. Mês antes do cadastro da dívida fica vazio.
          {comProjecao && ' Pontilhado: projeção até dez/2035 com a taxa do contrato e as parcelas previstas no cronograma, sem correção por índice (INPC, IPCA); dívida sem cronograma não tem projeção.'}
          {ordenadas.length > MAX_LINHAS_DIVIDA && ` São ${ordenadas.length} dívidas: o gráfico mostra o total.`}
        </p>
      </Card>
    </section>
  )
}

/**
 * Corrigir saldo pelo extrato (pedido do dono, 17/11/2026): o app não calcula os juros do dia a dia, então o saldo do banco
 * e o do app se afastam. Aqui o dono informa o saldo que o banco mostra numa data; o banco grava só a diferença, como
 * ajuste (não é despesa nem receita, não mexe em conta). Errou o valor? Corrija de novo na mesma data: vale o último.
 */
function FormCorrigirSaldo({ divida, aoSalvar, aoCancelar }: {
  divida: Divida
  aoSalvar: (d: Divida, data: string, saldo: Cents) => Promise<void>
  aoCancelar: () => void
}) {
  const [data, setData] = useState(hojeSP())
  const [saldoTexto, setSaldoTexto] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    const saldo = parseBRL(saldoTexto)
    if (!data || data > hojeSP()) { setErro('Escolha a data do extrato (hoje ou antes).'); return }
    if (saldo === null || saldo < 0) { setErro('Informe o saldo devedor que o banco mostra, igual ou maior que zero.'); return }
    setErro(''); setEnviando(true)
    try { await aoSalvar(divida, data, saldo) } finally { setEnviando(false) }
  }
  return (
    <Folha titulo={`Corrigir saldo: ${divida.nome}`} aoFechar={aoCancelar}>
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <p className="text-sm text-slate-600 md:col-span-2">
          Saldo no app hoje: <strong className="tabular-nums">{formatBRL(divida.saldo)}</strong>. Os juros dos dias corridos não entram
          sozinhos; informe o saldo devedor que o banco mostra na data do extrato e o app grava só a diferença para essa data.
        </p>
        <Field rotulo="Data do extrato" type="date" value={data} max={hojeSP()} onChange={(e) => setData(e.target.value)} />
        <Field rotulo="Saldo devedor no banco (R$)" valorEmReais placeholder="Ex.: 136.540,78" value={saldoTexto}
          onChange={(e) => setSaldoTexto(e.target.value)} />
        <p className="text-xs text-slate-500 md:col-span-2">
          É só uma correção do saldo: não entra como despesa nem receita e não mexe em conta. Errou o valor? Corrija de novo na
          mesma data. Depois de corrigir, pagamentos desta dívida só podem ser lançados a partir da data do extrato.
        </p>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" carregando={enviando}>Corrigir saldo</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

function FormRenomear({ divida, aoSalvar, aoCancelar }: {
  divida: Divida
  aoSalvar: (id: string, nome: string) => Promise<void>
  aoCancelar: () => void
}) {
  const [nome, setNome] = useState(divida.nome)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim()) { setErro('Informe o nome.'); return }
    setErro(''); setEnviando(true)
    try { await aoSalvar(divida.id, nome) } finally { setEnviando(false) }
  }
  return (
    <Folha titulo={`Renomear ${divida.nome}`} aoFechar={aoCancelar}>
      <form onSubmit={(e) => void enviar(e)} className="grid gap-3 md:grid-cols-2">
        {erro && <div className="md:col-span-2"><Aviso tipo="erro">{erro}</Aviso></div>}
        <Field rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
        <div className="flex items-end gap-2">
          <Button type="submit" carregando={enviando}>Salvar nome</Button>
          <Button variante="secundario" onClick={aoCancelar}>Cancelar</Button>
        </div>
      </form>
    </Folha>
  )
}

/** Confirmação de arquivar ou excluir a dívida, dentro do próprio card; o banco decide se pode (saldo, parcelas, histórico). */
function ConfirmarArquivarExcluir({ tipo, divida, aoFechar, aoConcluir }: {
  tipo: 'arquivar' | 'excluir'; divida: Divida; aoFechar: () => void; aoConcluir: () => Promise<void>
}) {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const excluir = tipo === 'excluir'
  async function confirmar() {
    setErro(''); setEnviando(true)
    try {
      if (excluir) await excluirDivida(divida.id)
      else await arquivarDivida(divida.id)
      await aoConcluir()
    } catch (e) {
      setErro(mensagemErroBanco(e))
    } finally { setEnviando(false) }
  }
  return (
    <div className="mt-3 rounded-lg border border-negativo-borda bg-negativo-fundo p-4" role="group" aria-label={excluir ? `Excluir ${divida.nome}` : `Arquivar ${divida.nome}`}>
      {erro && <div className="mb-3"><Aviso tipo="erro">{erro}</Aviso></div>}
      {excluir ? (
        <p className="text-sm">
          Excluir <strong>{divida.nome}</strong> de vez. Só é possível se ela <strong>nunca teve pagamento</strong>; o contrato e as
          parcelas planejadas saem junto. Com pagamento registrado, o app avisa e você pode <strong>arquivar</strong>. Não dá para desfazer.
        </p>
      ) : (
        <p className="text-sm">
          Arquivar <strong>{divida.nome}</strong>: ela sai da lista e das escolhas, e o histórico de pagamentos fica guardado.
          Só é possível com o <strong>saldo devedor zerado</strong>. As parcelas planejadas que sobraram do contrato são canceladas. Você pode reativar depois.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variante="perigo" carregando={enviando} onClick={() => void confirmar()}>{excluir ? 'Excluir dívida' : 'Arquivar dívida'}</Button>
        <Button variante="secundario" onClick={aoFechar}>Cancelar</Button>
      </div>
    </div>
  )
}

/**
 * Categoria do principal da parcela: a parcela paga é despesa do mês (migration 046). O principal vai nesta categoria
 * (vem da aba Categorias); juros e tarifa continuam nas deles. Sem escolha, entra em "Sem categoria".
 */
function CategoriaDaParcela({ divida, categorias, aoMudar }: { divida: Divida; categorias: Categoria[]; aoMudar: () => Promise<void> }) {
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  async function mudar(valor: string) {
    setErro(''); setSalvando(true)
    try {
      await definirCategoriaPrincipal(divida.id, valor || null)
      await aoMudar()
    } catch (e) {
      setErro(mensagemErroBanco(e))
    } finally { setSalvando(false) }
  }
  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <Selecao rotulo={`Categoria da parcela de ${divida.nome}`} valor={divida.categoriaPrincipalId ?? ''} aoMudar={(v) => void mudar(v)}
        todos="Sem categoria" desabilitado={salvando} opcoes={categorias.map((c) => [c.id, c.nome])} />
      <p className="mt-1 text-xs text-slate-500">A parcela paga conta como despesa do mês nesta categoria (juros e tarifa ficam nas deles).</p>
      {erro && <div className="mt-2"><Aviso tipo="erro">{erro}</Aviso></div>}
    </div>
  )
}

function agruparPorDivida(parcelas: ParcelaDivida[]): { dividaId: string; nome: string; parcelas: ParcelaDivida[] }[] {
  const grupos = new Map<string, { dividaId: string; nome: string; parcelas: ParcelaDivida[] }>()
  for (const p of parcelas) {
    const g = grupos.get(p.dividaId) ?? { dividaId: p.dividaId, nome: p.nomeDivida, parcelas: [] }
    g.parcelas.push(p)
    grupos.set(p.dividaId, g)
  }
  return [...grupos.values()]
}

const VISIVEIS = 3

/** Uma dívida por cartão: as 3 próximas à mostra e "Ver todas" até a última. Só a primeira pode ser baixada. */
function AgendaDaDivida({ nome, parcelas, aoBaixar }: { nome: string; parcelas: ParcelaDivida[]; aoBaixar: (p: ParcelaDivida) => void }) {
  const [todas, setTodas] = useState(false)
  const hoje = hojeSP()
  const lista = todas ? parcelas : parcelas.slice(0, VISIVEIS)
  return (
    <Card>
      <h3 className="mb-1 font-semibold">{nome} <span className="text-sm font-normal text-slate-500">· {parcelas.length === 1 ? '1 parcela' : `${parcelas.length} parcelas`} a pagar</span></h3>
      <ul className="divide-y divide-slate-100">
        {lista.map((p, i) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-medium">Parcela {p.numero}</p>
              <p className="text-xs text-slate-500">{p.vencimento < hoje && <span className="mr-1 font-semibold text-prejuizo">Vencida ·</span>}Vencimento {p.vencimento.split('-').reverse().join('/')} · {p.formaPagamento === 'account_debit' ? 'Débito em conta' : p.formaPagamento === 'boleto' ? 'Boleto' : p.formaPagamento === 'payroll' ? 'Consignado' : 'Manual'}</p>
            </div>
            <div className="flex items-center gap-3">
              <strong className="tabular-nums">{formatBRL(p.valor)}</strong>
              {i === 0
                ? <Button compacto onClick={() => aoBaixar(p)}>{verboDaParcela(p)} parcela</Button>
                : <span className="text-xs text-slate-500">depois da anterior</span>}
            </div>
          </li>
        ))}
      </ul>
      {parcelas.length > VISIVEIS && (
        <button type="button" onClick={() => setTodas((v) => !v)} aria-expanded={todas}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-azul hover:underline">
          {todas ? 'Mostrar menos' : `Ver todas as ${parcelas.length} parcelas`}
        </button>
      )}
    </Card>
  )
}

