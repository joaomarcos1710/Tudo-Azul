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
