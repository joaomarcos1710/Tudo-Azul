import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { Cents } from '../../lib/format'
import type { MoedaInvestimento, PontoEvolucao, PontoProjecao, PremissaProjecao } from '../../lib/investimentos'
import { Card } from '../ui/Card'
import { COR_CONTORNO, COR_EIXO, COR_GRADE, COR_LINHA, COR_TEXTO_EIXO } from '../graficos/cores'
import { topoRedondo } from '../graficos/LinhaAcumulada'
import { TRACO_PROJECAO } from '../graficos/LinhasMensais'
import { useLargura } from '../graficos/useLargura'

const mesCurto = (mes: string) => new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${mes}T12:00:00Z`))
const mesLongo = (mes: string) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mes}T12:00:00Z`))
const porcento = (f: number) => new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(f)

/**
 * Tira do COMEÇO da série os meses em que valor atual e aportado são zero (antes do primeiro aporte): a linha nunca sai de zero e
 * "salta" para o primeiro valor, o que parecia um ganho que não houve. Só o início: zero no meio ou no fim (ativo vendido) fica.
 * É seleção de pontos que vieram do banco; nada é somado.
 */
export function cortarInicioVazio(pontos: PontoEvolucao[]): PontoEvolucao[] {
  const i = pontos.findIndex((p) => p.valorAtual !== 0 || p.aportado !== 0)
  return i < 0 ? [] : pontos.slice(i)
}

/**
 * Evolução da carteira numa moeda (etapa 3 do redesenho de Investimentos): duas linhas, o valor atual (azul, cheia) e o
 * aportado (cinza, tracejada), mês a mês. O aportado é o aporte líquido (o que o dono pôs menos o que tirou, igual ao resumo; migration 114);
 * em banco sem ela, é o custo do que ainda está investido, e uma nota avisa. A diferença entre as duas é o rendimento, que o leitor vê no espaço entre as linhas;
 * a tela NÃO subtrai nem soma nada (os dois números vêm de investment_history, no banco). Legenda sempre visível (a cor não é a
 * única pista: o aportado é tracejado), cursor com tooltip no toque e no mouse, e a tabela dos mesmos pontos logo abaixo.
 * Com `projecao` (pedido do dono, 04/12/2026), o valor atual continua pontilhado até dez/2035: os valores vêm prontos do
 * banco (investment_projection_monthly), e `premissas` diz de onde vem a linha (taxa histórica e aporte médio por ativo).
 */
export function GraficoEvolucao({ moedaCodigo, pontos: pontosDoBanco, formatar, projecao = [], premissas = [] }: {
  moedaCodigo: MoedaInvestimento
  pontos: PontoEvolucao[]
  formatar: (c: Cents, moeda: MoedaInvestimento) => string
  /** Projeção nesta moeda (mês de hoje em diante); só os meses depois do último ponto real entram no gráfico. */
  projecao?: PontoProjecao[]
  premissas?: PremissaProjecao[]
}) {
  const pontos = cortarInicioVazio(pontosDoBanco)
  const ultimoMesReal = pontos[pontos.length - 1]?.mes ?? ''
  const futuro = projecao.filter((q) => q.mes > ultimoMesReal)
  const n = pontos.length + futuro.length
  const mesDe = (i: number) => i < pontos.length ? pontos[i].mes : futuro[i - pontos.length].mes
  const [ativo, setAtivo] = useState<number | null>(null)
  // desenha na largura real da caixa (1:1), como os outros gráficos: com a largura fixa de 640 o texto encolhia para ~6px no celular
  const [caixa, L] = useLargura<HTMLDivElement>()
  const A = 220, esq = 84, dir = 14, topo = 14, base = 30
  const fmt = (v: number) => formatar(v as Cents, moedaCodigo)
  // rótulos do eixo com pelo menos ~100px entre si (o último fica ancorado à direita e come ~30px do espaço; cabe "dez. de 26"), sempre terminando no último ponto: no celular são 3, no monitor mais
  const salto = Math.max(1, Math.ceil(100 / ((L - esq - dir) / Math.max(1, n - 1))))
  const max = topoRedondo(Math.max(0, ...pontos.map((p) => Math.max(p.valorAtual, p.aportado)), ...futuro.map((q) => q.valor)))
  const x = (i: number) => esq + (n <= 1 ? 0 : (i / (n - 1)) * (L - esq - dir))
  const y = (v: number) => topo + (1 - Math.max(0, v) / max) * (A - topo - base)
  const trilha = (f: (p: PontoEvolucao) => number) => pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(p)).toFixed(1)}`).join(' ')
  const ultimo = pontos[pontos.length - 1]
  const fimProjecao = futuro[futuro.length - 1]
  // pontilhado: do último valor real até o fim da projeção
  const trilhaProjecao = ultimo && fimProjecao
    ? [`M${x(pontos.length - 1).toFixed(1)},${y(ultimo.valorAtual).toFixed(1)}`, ...futuro.map((q, j) => `L${x(pontos.length + j).toFixed(1)},${y(q.valor).toFixed(1)}`)].join(' ')
    : ''
  // na tabela, a projeção entra só em dezembro de cada ano e no último mês: 120 linhas mensais não se leem
  const futuroNaTabela = futuro.filter((q, j) => q.mes.slice(5, 7) === '12' || j === futuro.length - 1)
  const aportadoLiquido = pontos.every((q) => q.aportadoLiquido)

  function mover(e: PointerEvent<SVGRectElement>) {
    const caixa = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const px = ((e.clientX - caixa.left) / caixa.width) * L
    const i = Math.round(((px - esq) / (L - esq - dir)) * (n - 1))
    setAtivo(Math.min(n - 1, Math.max(0, i)))
  }
  const p = ativo !== null && ativo < pontos.length ? pontos[ativo] : null
  const pf = ativo !== null && ativo >= pontos.length ? futuro[ativo - pontos.length] : null

  // menos de dois fechamentos desde o primeiro aporte: uma linha de um ponto só não mostra nada, então diz desde quando há histórico
  if (pontos.length < 2) {
    return (
      <Card>
        <h3 className="mb-2 font-semibold">Evolução em {moedaCodigo}</h3>
        <p data-testid="evolucao-sem-historico" className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-500">
          {pontos.length === 1
            ? <>Histórico a partir de {mesLongo(pontos[0].mes)}. O gráfico aparece quando houver dois fechamentos mensais desde o primeiro aporte.</>
            : 'Sem histórico ainda.'}
        </p>
      </Card>
    )
  }

  return (
    <Card>
      <h3 className="mb-1 font-semibold">Evolução em {moedaCodigo}</h3>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label="Legenda">
        <li className="flex items-center gap-1.5">
          <svg width="22" height="8" aria-hidden="true"><line x1="0" x2="22" y1="4" y2="4" stroke={COR_LINHA} strokeWidth="3" strokeLinecap="round" /></svg>
          Valor atual
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="22" height="8" aria-hidden="true"><line x1="0" x2="22" y1="4" y2="4" stroke={COR_TEXTO_EIXO} strokeWidth="2" strokeDasharray="4 3" /></svg>
          Aportado
        </li>
        {fimProjecao && (
          <li className="flex items-center gap-1.5">
            <svg width="22" height="8" aria-hidden="true"><line x1="2" x2="22" y1="4" y2="4" stroke={COR_LINHA} strokeWidth="3" strokeDasharray={TRACO_PROJECAO} strokeLinecap="round" /></svg>
            Projeção
          </li>
        )}
      </ul>
      {!aportadoLiquido && (
        <p className="mb-2 text-xs text-slate-500">Aportado, aqui, é o custo do que ainda está investido: ele cai a cada resgate.</p>
      )}
      <div className="relative" ref={caixa}>
        <svg viewBox={`0 0 ${L} ${A}`} className="h-auto w-full" role="img"
          aria-label={`Evolução da carteira em ${moedaCodigo}: valor atual ${ultimo ? fmt(ultimo.valorAtual) : '—'}, aportado ${ultimo ? fmt(ultimo.aportado) : '—'}${fimProjecao ? `, projeção de ${fmt(fimProjecao.valor)} em ${mesLongo(fimProjecao.mes)}` : ''}`}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={esq} x2={L - dir} y1={y(max * f)} y2={y(max * f)} stroke={COR_GRADE} strokeWidth="1" />
              <text x={esq - 7} y={y(max * f) + 4} textAnchor="end" fontSize="12" fill={COR_TEXTO_EIXO}>{fmt(max * f)}</text>
            </g>
          ))}
          <path d={trilha((q) => q.aportado)} fill="none" stroke={COR_TEXTO_EIXO} strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={trilha((q) => q.valorAtual)} fill="none" stroke={COR_LINHA} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {trilhaProjecao && <path data-testid="linha-projecao" d={trilhaProjecao} fill="none" stroke={COR_LINHA} strokeWidth="3" strokeDasharray={TRACO_PROJECAO} strokeLinecap="round" strokeLinejoin="round" />}
          {Array.from({ length: n }, (_, i) => (n - 1 - i) % salto === 0 && (
            // o último rótulo termina na borda do gráfico: centrado no último ponto ele passava do SVG e era cortado (conferido a 400 px)
            <text key={mesDe(i)} x={x(i)} y={A - 8} textAnchor={i === n - 1 && i > 0 ? 'end' : 'middle'} fontSize="12" fill={COR_TEXTO_EIXO}>{mesCurto(mesDe(i))}</text>
          ))}
          {ultimo && <circle cx={x(pontos.length - 1)} cy={y(ultimo.valorAtual)} r="4" fill={COR_LINHA} stroke={COR_CONTORNO} strokeWidth="2" />}
          {p && ativo !== null && (
            <g>
              <line x1={x(ativo)} x2={x(ativo)} y1={topo} y2={y(0)} stroke={COR_EIXO} strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={x(ativo)} cy={y(p.aportado)} r="4" fill={COR_TEXTO_EIXO} stroke={COR_CONTORNO} strokeWidth="2" />
              <circle cx={x(ativo)} cy={y(p.valorAtual)} r="5" fill={COR_LINHA} stroke={COR_CONTORNO} strokeWidth="2" />
            </g>
          )}
          {pf && ativo !== null && (
            <g>
              <line x1={x(ativo)} x2={x(ativo)} y1={topo} y2={y(0)} stroke={COR_EIXO} strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={x(ativo)} cy={y(pf.valor)} r="5" fill={COR_CONTORNO} stroke={COR_LINHA} strokeWidth="2" />
            </g>
          )}
          <rect data-testid="area-evolucao" x={esq} y={topo} width={L - esq - dir} height={A - topo - base} fill="transparent"
            onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setAtivo(null)} />
        </svg>
        {p && ativo !== null && (
          <div role="status" className="pointer-events-none absolute top-0 rounded-lg bg-white px-3 py-2 text-xs shadow-card ring-1 ring-slate-200"
            style={{ left: `${Math.min(62, Math.max(2, (x(ativo) / L) * 100 - 10))}%` }}>
            <p className="font-semibold capitalize text-marinho">{mesLongo(p.mes)}</p>
            <p className="tabular-nums text-slate-600">Valor atual: <strong className="text-marinho">{fmt(p.valorAtual)}</strong></p>
            <p className="tabular-nums text-slate-600">Aportado: <strong className="text-marinho">{fmt(p.aportado)}</strong></p>
          </div>
        )}
        {pf && ativo !== null && (
          <div role="status" className="pointer-events-none absolute top-0 rounded-lg bg-white px-3 py-2 text-xs shadow-card ring-1 ring-slate-200"
            style={{ left: `${Math.min(62, Math.max(2, (x(ativo) / L) * 100 - 10))}%` }}>
            <p className="font-semibold capitalize text-marinho">{mesLongo(pf.mes)} (projeção)</p>
            <p className="tabular-nums text-slate-600">Projeção: <strong className="text-marinho">{fmt(pf.valor)}</strong></p>
            <p className="tabular-nums text-slate-600">Em dinheiro de hoje: <strong className="text-marinho">{fmt(pf.valorHoje)}</strong></p>
          </div>
        )}
      </div>
      {ultimo && (
        <p className="mt-1 text-xs text-slate-500">
          Último mês: valor atual <strong>{fmt(ultimo.valorAtual)}</strong> · aportado <strong>{fmt(ultimo.aportado)}</strong>
        </p>
      )}
      {fimProjecao && (
        <div data-testid="resumo-projecao" className="mt-2 text-xs text-slate-500">
          <p>
            Projeção em {mesLongo(fimProjecao.mes)}: <strong className="text-marinho">{fmt(fimProjecao.valor)}</strong>, ou{' '}
            <strong className="text-marinho">{fmt(fimProjecao.valorHoje)}</strong> em dinheiro de hoje (descontando 4% de inflação ao ano).
            É uma simulação, não uma promessa: repete o passado de cada ativo.
          </p>
          {premissas.length > 0 && (
            <details className="mt-1">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-azul">De onde vem a projeção</summary>
              <ul className="space-y-1">
                {premissas.map((q) => (
                  <li key={q.ativoId}>
                    <strong className="text-marinho">{q.nome}</strong>:{' '}
                    {q.taxaAnual === 0 ? 'sem rendimento (menos de um ano de histórico de preço)' : `${porcento(q.taxaAnual)} ao ano, a média da cota${q.historicoDesde ? ` desde ${mesLongo(q.historicoDesde.slice(0, 7) + '-01')}` : ''}`}
                    {q.aporteMensal > 0 ? `; aporte de ${fmt(q.aporteMensal)} por mês (a média dos últimos 12 meses)` : q.aporteMensal < 0 ? `; resgate de ${fmt(-q.aporteMensal as Cents)} por mês (a média dos últimos 12 meses)` : '; sem aporte'}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-azul">Ver como tabela</summary>
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Valor atual e aportado por mês em {moedaCodigo}</caption>
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th scope="col" className="py-1 font-medium">Mês</th>
              <th scope="col" className="py-1 text-right font-medium">Valor atual</th>
              <th scope="col" className="py-1 text-right font-medium">Aportado</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((q) => (
              <tr key={q.mes} className="border-b border-slate-100">
                <th scope="row" className="py-1 font-normal capitalize">{mesCurto(q.mes)}</th>
                <td className="py-1 text-right tabular-nums">{fmt(q.valorAtual)}</td>
                <td className="py-1 text-right tabular-nums">{fmt(q.aportado)}</td>
              </tr>
            ))}
            {futuroNaTabela.map((q) => (
              <tr key={q.mes} className="border-b border-slate-100 text-slate-500">
                <th scope="row" className="py-1 font-normal capitalize">{mesCurto(q.mes)} (projeção)</th>
                <td className="py-1 text-right tabular-nums">{fmt(q.valor)}</td>
                <td className="py-1 text-right">—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  )
}
