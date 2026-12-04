import { useState } from 'react'
import type { PointerEvent } from 'react'
import { formatBRL, formatMonth } from '../../lib/format'
import type { Cents } from '../../lib/format'
import { COR_CONTORNO, COR_EIXO, COR_GRADE } from './cores'
import { useLargura } from './useLargura'
import { brlCompacto } from './LinhaAcumulada'
import { faixaDoEixo } from './LinhaMensal'

export interface SerieMensal {
  id: string
  nome: string
  /** Cor da série (validada em cores.ts; ordem fixa, nunca pelo ranking). */
  cor: string
  /** Um valor por mês de `meses`; null = sem dado naquele mês (vazio no gráfico, nunca zero). */
  valores: (Cents | null)[]
  /** Um valor por mês de `mesesProjetados` (pontilhado, depois do último mês real); vem pronto do banco. */
  projecao?: (Cents | null)[]
}

const mesCurto = (mes: string) => formatMonth(mes).slice(0, 3)

/** Pontilhado da projeção: pontos redondos de 2,5px a cada 6px (a linha real é cheia; a cor segue a série). */
export const TRACO_PROJECAO = '0.1 6'

/**
 * Várias séries mês a mês num eixo só (todas em reais): linhas de 2px, marcadores de 8px, legenda, nome na ponta de cada
 * linha (até 4 séries), cursor com o valor de cada série e a tabela. Mês sem dado fica vazio: a linha se interrompe.
 * Com `mesesProjetados`, cada série continua pontilhada a partir do seu último mês real (projeção do banco, sem marcador;
 * no cursor e na tabela, o mês vem marcado como projeção). Os valores vêm prontos do banco; aqui só se desenha.
 */
export function LinhasMensais({ titulo, meses: mesesReais, series, mesesProjetados = [] }: {
  titulo: string; meses: string[]; series: SerieMensal[]; mesesProjetados?: string[]
}) {
  const [ativo, setAtivo] = useState<number | null>(null)
  const [caixa, L] = useLargura<HTMLDivElement>()
  const A = 220, esq = 88, dir = 16, topo = 16, base = 28
  const nReais = mesesReais.length
  const meses = [...mesesReais, ...mesesProjetados]
  const temProjecao = mesesProjetados.length > 0 && series.some((s) => (s.projecao ?? []).some((v) => v !== null))
  // valor de cada série em cada mês do eixo (real e projetado), para o cursor e a tabela
  const valorEm = (s: SerieMensal, i: number): Cents | null => i < nReais ? s.valores[i] : (s.projecao?.[i - nReais] ?? null)
  const todos = series.flatMap((s) => [...s.valores, ...(s.projecao ?? [])].filter((v): v is Cents => v !== null)) as number[]
  if (todos.length === 0 || mesesReais.length === 0) return null
  const { min, max, marcas } = faixaDoEixo(todos)
  const faixa = max - min || 1
  const n = meses.length
  const x = (i: number) => esq + (n <= 1 ? (L - esq - dir) / 2 : (i / (n - 1)) * (L - esq - dir))
  const y = (v: number) => topo + ((max - v) / faixa) * (A - topo - base)
  // um trecho por sequência de meses com dado: o vazio interrompe a linha
  const caminho = (vals: (Cents | null)[]) => {
    let d = '', aberto = false
    vals.forEach((v, i) => {
      if (v === null) { aberto = false; return }
      d += `${aberto ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `
      aberto = true
    })
    return d.trim()
  }
  // pontilhado: do último mês real da série até o último mês projetado com valor
  const caminhoProjecao = (s: SerieMensal) => {
    const ultimo = s.valores.map((v) => v !== null).lastIndexOf(true)
    if (ultimo < 0 || !s.projecao) return ''
    const pts = [[ultimo, s.valores[ultimo] as number], ...s.projecao.map((v, j) => [nReais + j, v] as const).filter((p) => p[1] !== null)]
    return pts.length < 2 ? '' : pts.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i as number).toFixed(1)},${y(v as number).toFixed(1)}`).join(' ')
  }
  // nome na ponta (último mês com dado), afastando os rótulos que ficariam um em cima do outro
  const rotulos = series.length <= 4 ? series.map((s) => {
    const i = s.valores.map((v) => v !== null).lastIndexOf(true)
    return i < 0 ? null : { id: s.id, nome: s.nome, i, yv: y(s.valores[i] as number) - 10 }
  }).filter((r): r is { id: string; nome: string; i: number; yv: number } => r !== null).sort((a, b) => a.yv - b.yv) : []
  for (let k = 1; k < rotulos.length; k++) if (rotulos[k].yv - rotulos[k - 1].yv < 15) rotulos[k].yv = rotulos[k - 1].yv + 15

  function mover(e: PointerEvent<SVGRectElement>) {
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * L
    const i = Math.round(((px - esq) / (L - esq - dir)) * (n - 1))
    setAtivo(Math.min(n - 1, Math.max(0, i)))
  }
  // com mais de 2 anos no eixo (projeção), o rótulo leva o ano ("dez/35") e pede mais espaço
  const comAno = n > 24
  const rotuloEixo = (m: string) => comAno ? `${mesCurto(m)}/${m.slice(2, 4)}` : mesCurto(m)
  const salto = Math.max(1, Math.ceil((comAno ? 64 : 48) / ((L - esq - dir) / Math.max(1, n - 1))))
  const resumo = series.map((s) => {
    const i = s.valores.map((v) => v !== null).lastIndexOf(true)
    const real = i < 0 ? `${s.nome}: sem dados` : `${s.nome}: ${formatBRL(s.valores[i] as Cents)} em ${formatMonth(meses[i])}`
    const j = temProjecao ? (s.projecao ?? []).slice(0, mesesProjetados.length).map((v) => v !== null).lastIndexOf(true) : -1
    return j < 0 ? real : `${real}, projeção de ${formatBRL(s.projecao![j] as Cents)} em ${formatMonth(mesesProjetados[j])}`
  }).join('; ')
  const rotuloMes = (i: number) => i < nReais ? formatMonth(meses[i]) : `${formatMonth(meses[i])} (projeção)`

  return (
    <div className="relative" ref={caixa}>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label={`Legenda: ${titulo}`}>
        {series.map((s) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <svg width="16" height="8" aria-hidden="true"><line x1="0" x2="16" y1="4" y2="4" stroke={s.cor} strokeWidth="2" strokeLinecap="round" /></svg>
            {s.nome}
          </li>
        ))}
        {temProjecao && (
          <li className="flex items-center gap-1.5">
            <svg width="22" height="8" aria-hidden="true"><line x1="2" x2="22" y1="4" y2="4" stroke="currentColor" strokeWidth="2.5" strokeDasharray={TRACO_PROJECAO} strokeLinecap="round" /></svg>
            Pontilhado: projeção
          </li>
        )}
      </ul>
      <svg viewBox={`0 0 ${L} ${A}`} className="h-auto w-full" role="img"
        aria-label={`${titulo}. ${resumo}. Os valores de cada mês estão na tabela abaixo.`}>
        {marcas.map((v) => (
          <g key={v}>
            <line x1={esq} x2={L - dir} y1={y(v)} y2={y(v)} stroke={v === 0 ? COR_EIXO : COR_GRADE} strokeWidth="1" />
            <text x={esq - 8} y={y(v) + 4} textAnchor="end" fontSize="13" className="fill-slate-500">{brlCompacto(v)}</text>
          </g>
        ))}
        {meses.map((m, i) => (n - 1 - i) % salto === 0 && (
          <text key={m} x={x(i)} y={A - 8} textAnchor={i === n - 1 && i > 0 ? 'end' : 'middle'} fontSize="13" className="fill-slate-500">{rotuloEixo(m)}</text>
        ))}
        {series.map((s) => (
          <path key={s.id} d={caminho(s.valores)} fill="none" stroke={s.cor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {temProjecao && series.map((s) => (
          <path key={`${s.id}-proj`} data-testid="linha-projecao" d={caminhoProjecao(s)} fill="none" stroke={s.cor} strokeWidth="2.5"
            strokeDasharray={TRACO_PROJECAO} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {series.map((s) => s.valores.map((v, i) => v !== null && (!temProjecao || i === nReais - 1 || ativo === i) && (
          <circle key={`${s.id}-${i}`} cx={x(i)} cy={y(v)} r={ativo === i ? 5 : 4} fill={s.cor} stroke={COR_CONTORNO} strokeWidth="2" />
        )))}
        {/* contorno branco atrás do nome: quando as linhas da ponta se cruzam, o texto continua legível por cima delas */}
        {rotulos.map((r) => (
          // com projeção, o último mês real fica perto do começo do eixo: o nome vai à direita do ponto, sobre o pontilhado
          <text key={r.id} x={temProjecao ? x(r.i) + 8 : x(r.i) - 8} y={r.yv} textAnchor={temProjecao ? 'start' : 'end'} fontSize="13" fontWeight="600" className="fill-marinho"
            stroke={COR_CONTORNO} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">{r.nome}</text>
        ))}
        {ativo !== null && <line x1={x(ativo)} x2={x(ativo)} y1={topo} y2={A - base} stroke={COR_EIXO} strokeWidth="1" strokeDasharray="3 3" />}
        <rect x={esq} y={topo} width={L - esq - dir} height={A - topo - base} fill="transparent"
          onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setAtivo(null)} />
      </svg>
      {ativo !== null && (
        <div role="status" className="pointer-events-none absolute top-6 rounded-lg bg-white px-3 py-2 text-xs shadow-card ring-1 ring-slate-200"
          style={{ left: `${Math.min(62, Math.max(2, (x(ativo) / L) * 100 - 12))}%` }}>
          <p className="font-semibold text-marinho">{rotuloMes(ativo)}</p>
          {series.map((s) => (
            <p key={s.id} className="flex items-center gap-1.5 whitespace-nowrap text-slate-700">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: s.cor }} aria-hidden="true" />
              {s.nome}: <span className="tabular-nums">{valorEm(s, ativo) === null ? 'sem dado' : formatBRL(valorEm(s, ativo) as Cents)}</span>
            </p>
          ))}
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-azul">Ver tabela</summary>
        <div className="overflow-x-auto">
          <table className="mt-1 w-full text-left">
            <thead><tr className="text-xs text-slate-500"><th className="py-1 font-medium">Mês</th>
              {series.map((s) => <th key={s.id} className="py-1 text-right font-medium">{s.nome}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {meses.map((m, i) => (
                <tr key={m}><td className="py-1">{rotuloMes(i)}</td>
                  {series.map((s) => <td key={s.id} className="py-1 text-right tabular-nums">{valorEm(s, i) === null ? '—' : formatBRL(valorEm(s, i) as Cents)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
