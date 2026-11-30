import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Dono, 30/11/2026 (iPad): "o botão imprimir do cartão imprime sem o título". A regra de impressão escondia todo <header>, e o
// título de cada tela (nome do cartão, mês, fechamento, vencimento) é um <header>. O jsdom não aplica @media print, então o
// teste confere o texto do CSS e do componente.
describe('impressão', () => {
  const css = readFileSync(join(__dirname, 'index.css'), 'utf8')
  const bloco = css.slice(css.indexOf('@media print'))

  it('a regra de impressão não esconde <header> (é o título da tela)', () => {
    const seletores = [...bloco.matchAll(/([^{}]+)\{[^{}]*display:\s*none/g)].map((m) => m[1])
    expect(seletores.length).toBeGreaterThan(0)
    for (const lista of seletores) {
      const itens = lista.replace(/\/\*[\s\S]*?\*\//g, '').split(',').map((s) => s.trim())
      expect(itens).not.toContain('header')
    }
  })

  it('a faixa do aplicativo no celular continua fora da folha (print:hidden no <header> do AppShell)', () => {
    const shell = readFileSync(join(__dirname, 'components/layout/AppShell.tsx'), 'utf8')
    const faixa = shell.match(/<header className="([^"]*)"/)
    expect(faixa).not.toBeNull()
    expect(faixa![1].split(/\s+/)).toContain('print:hidden')
  })
})
