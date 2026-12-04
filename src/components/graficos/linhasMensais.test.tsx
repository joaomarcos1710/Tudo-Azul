// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { Cents } from '../../lib/format'
import { LinhasMensais } from './LinhasMensais'

afterEach(cleanup)

const c = (n: number) => n as Cents

// Três dívidas que terminam quase na mesma altura (caso da tela Dívidas em 02/12/2026, print do Mac): os nomes na ponta
// caem em cima das outras linhas. O nome precisa ter contorno branco atrás, senão some onde a linha passa por baixo.
describe('LinhasMensais: nome na ponta das linhas', () => {
  it('cada nome na ponta tem contorno branco atrás (legível sobre as outras linhas)', () => {
    const meses = ['2026-09', '2026-10', '2026-11', '2026-12']
    const { getByRole, container } = render(
      <LinhasMensais titulo="Evolução das dívidas" meses={meses} series={[
        { id: 'a', nome: 'Consignado Caixa', cor: '#1d4ed8', valores: [c(13_500_000), c(13_400_000), c(13_300_000), c(13_250_000)] },
        { id: 'b', nome: 'Empréstimo Funcef', cor: '#0f766e', valores: [c(13_520_000), c(13_410_000), c(13_310_000), c(13_260_000)] },
        { id: 'c', nome: 'Financiamento imóvel', cor: '#be185d', valores: [c(13_540_000), c(13_430_000), c(13_330_000), c(13_270_000)] },
      ]} />,
    )
    expect(getByRole('img')).toBeTruthy()
    const nomes = ['Consignado Caixa', 'Empréstimo Funcef', 'Financiamento imóvel']
    for (const nome of nomes) {
      const texto = Array.from(container.querySelectorAll('svg text')).find((t) => t.textContent === nome)
      expect(texto, nome).toBeTruthy()
      expect(texto!.getAttribute('paint-order'), nome).toBe('stroke')
      expect(texto!.getAttribute('stroke'), nome).toBeTruthy()
    }
  })
})

// Projeção até dez/2035 (pedido do dono, 04/12/2026): cada série continua pontilhada a partir do último mês real.
describe('LinhasMensais: projeção pontilhada', () => {
  const meses = ['2026-10', '2026-11', '2026-12']
  const projetados = ['2027-01', '2027-02', '2027-03']
  const series = [
    { id: 'a', nome: 'Empréstimo', cor: '#1d4ed8', valores: [c(300_000), c(200_000), c(100_000)], projecao: [c(60_000), c(20_000), c(0)] },
    { id: 'b', nome: 'Consignado', cor: '#0f766e', valores: [null, c(500_000), c(450_000)], projecao: [c(400_000), null, null] },
  ]

  it('um pontilhado por série, saindo do último ponto real; legenda e tabela marcam a projeção', () => {
    const { container, getByRole } = render(<LinhasMensais titulo="Evolução das dívidas" meses={meses} series={series} mesesProjetados={projetados} />)
    const pontilhados = Array.from(container.querySelectorAll('[data-testid="linha-projecao"]'))
    expect(pontilhados).toHaveLength(2)
    // começa no último mês real (dezembro) e tem um trecho por mês projetado com valor
    expect(pontilhados[0].getAttribute('d')!.match(/[ML]/g)).toEqual(['M', 'L', 'L', 'L'])
    expect(pontilhados[1].getAttribute('d')!.match(/[ML]/g)).toEqual(['M', 'L'])
    expect(pontilhados.every((p) => p.getAttribute('stroke-dasharray'))).toBe(true)
    expect(getByRole('list', { name: /Legenda/ }).textContent).toContain('Pontilhado: projeção')
    const linhas = Array.from(container.querySelectorAll('tbody tr')).map((r) => r.textContent)
    expect(linhas).toEqual([
      'outubro de 2026R$ 3.000,00—', 'novembro de 2026R$ 2.000,00R$ 5.000,00', 'dezembro de 2026R$ 1.000,00R$ 4.500,00',
      'janeiro de 2027 (projeção)R$ 600,00R$ 4.000,00', 'fevereiro de 2027 (projeção)R$ 200,00—', 'março de 2027 (projeção)R$ 0,00—',
    ])
  })

  it('sem meses projetados, nada pontilhado (como antes)', () => {
    const { container, getByRole } = render(<LinhasMensais titulo="Evolução das dívidas" meses={meses} series={series} />)
    expect(container.querySelectorAll('[data-testid="linha-projecao"]')).toHaveLength(0)
    expect(getByRole('list', { name: /Legenda/ }).textContent).not.toContain('projeção')
  })
})
