import { beforeEach, describe, expect, it, vi } from 'vitest'

// Projeção até dez/2035 (migration 153): nome e parâmetros das RPCs, conversão em centavos e o formato do mês.
const fake = vi.hoisted(() => {
  const chamadas: unknown[][] = []
  const resposta: { data: unknown; error: unknown } = { data: [], error: null }
  return { chamadas, resposta, supabase: { rpc: (nome: string, args: unknown) => { chamadas.push([nome, args]); return Promise.resolve(resposta) } } }
})
vi.mock('./supabase', () => ({ supabase: fake.supabase }))

import { lerPremissasProjecao, lerProjecaoInvestimentos } from './investimentos'
import { FIM_PROJECAO, projecaoDividas } from './painel'

beforeEach(() => { fake.chamadas.length = 0; fake.resposta.error = null; fake.resposta.data = [] })

describe('projecaoDividas', () => {
  it('chama debt_projection_monthly até dez/2035 e separa as linhas por dívida, com o total à parte (do banco)', async () => {
    fake.resposta.data = [
      { month: '2026-12', as_of: '2026-12-04', debt_id: 'd1', name: 'Empréstimo', debt: '140493.65' },
      { month: '2026-12', as_of: '2026-12-04', debt_id: null, name: 'Total', debt: '140493.65' },
      { month: '2027-01', as_of: '2027-01-31', debt_id: 'd1', name: 'Empréstimo', debt: 139166.8 },
      { month: '2027-01', as_of: '2027-01-31', debt_id: null, name: 'Total', debt: 139166.8 },
    ]
    const p = await projecaoDividas('h1', '2026-12-04', FIM_PROJECAO)
    expect(fake.chamadas).toEqual([['debt_projection_monthly', { p_household: 'h1', p_as_of: '2026-12-04', p_until: '2035-12-31' }]])
    expect(p.meses).toEqual(['2026-12', '2027-01'])
    expect([...p.total.entries()]).toEqual([['2026-12', 14049365], ['2027-01', 13916680]])
    expect(p.dividas).toHaveLength(1)
    expect([...p.dividas[0].porMes.entries()]).toEqual([['2026-12', 14049365], ['2027-01', 13916680]])
  })
  it('recusa do banco (ex.: sem a migration) sobe como erro, para a tela cair no histórico', async () => {
    fake.resposta.error = { code: 'PGRST202' }
    await expect(projecaoDividas('h1', '2026-12-04', FIM_PROJECAO)).rejects.toMatchObject({ code: 'PGRST202' })
  })
})

describe('lerProjecaoInvestimentos', () => {
  it('mês AAAA-MM do banco vira AAAA-MM-01 (o formato do histórico), e os valores viram centavos inteiros', async () => {
    fake.resposta.data = [{ month: '2035-12', currency_code: 'BRL', market_value: '812345.67', real_value: 553210.1 }]
    const p = await lerProjecaoInvestimentos('h1', '2026-12-04', FIM_PROJECAO)
    expect(fake.chamadas).toEqual([['investment_projection_monthly', { p_household: 'h1', p_as_of: '2026-12-04', p_until: '2035-12-31' }]])
    expect(p).toEqual([{ mes: '2035-12-01', moeda: 'BRL', valor: 81234567, valorHoje: 55321010 }])
  })
})

describe('lerPremissasProjecao', () => {
  it('traz a taxa ao ano (fração), o aporte médio em centavos e desde quando há histórico', async () => {
    fake.resposta.data = [
      { asset_id: 'a1', name: 'Previdência', currency_code: 'BRL', market_value: '198146.39', monthly_rate: '0.0079796239', annual_rate: '0.100072', monthly_contribution: '1.10', history_from: '2013-05-10' },
      { asset_id: 'a2', name: 'Ação nova', currency_code: 'BRL', market_value: 500, monthly_rate: 0, annual_rate: '0.000000', monthly_contribution: '41.67', history_from: null },
    ]
    const p = await lerPremissasProjecao('h1', '2026-12-04')
    expect(fake.chamadas).toEqual([['investment_projection_assumptions', { p_household: 'h1', p_as_of: '2026-12-04' }]])
    expect(p).toEqual([
      { ativoId: 'a1', nome: 'Previdência', moeda: 'BRL', taxaAnual: 0.100072, aporteMensal: 110, historicoDesde: '2013-05-10' },
      { ativoId: 'a2', nome: 'Ação nova', moeda: 'BRL', taxaAnual: 0, aporteMensal: 4167, historicoDesde: null },
    ])
  })
})
