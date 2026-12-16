import { REPORT_SECTIONS, NUMBERED_QUESTIONS, visibleInputIds, activeDSubsection } from '@/features/report/schema'
import { validateSection, validateAll, MSG, pruneHiddenAnswers } from '@/features/report/validation'
import { buildAutofill } from '@/features/report/autofill'
import { generateSeed } from '@/data/seed'
import { POTENTIALS, CUSTOMER_TYPES } from '@/features/report/options'
import type { Answers } from '@/types'
import { NOW } from './helpers'

const section = (id: string) => REPORT_SECTIONS.find((s) => s.id === id)!

describe('report schema fidelity', () => {
  it('contains all 39 numbered questions in order', () => {
    expect(NUMBERED_QUESTIONS.map((q) => Number(q.number))).toEqual(Array.from({ length: 39 }, (_, i) => i + 1))
  })
  it('contains 6 D1, 5 D2 and 5 D3 questions', () => {
    const d = section('D').questions
    expect(d.filter((q) => q.number.startsWith('D1.'))).toHaveLength(6)
    expect(d.filter((q) => q.number.startsWith('D2.'))).toHaveLength(5)
    expect(d.filter((q) => q.number.startsWith('D3.'))).toHaveLength(5)
  })
  it('uses the original potential classifications and customer types', () => {
    expect([...POTENTIALS]).toEqual(['A – strateški / visok', 'B – srednji', 'C – nizak', 'D – još nije procenjen'])
    expect(CUSTOMER_TYPES).toHaveLength(8)
  })
})

describe('conditional project questions (Q17)', () => {
  const projectIds = ['q18', 'q19', 'q20', 'q21_qty', 'q22', 'q23', 'q24', 'q25_status', 'q26']
  it('hides questions 18–26 when "Ne"', () => {
    const v = visibleInputIds({ q17: 'Ne', q5: 'Distributer / trgovina' })
    for (const id of projectIds) expect(v.has(id)).toBe(false)
    // Competition and conclusion sections stay available (decision P2)
    expect(v.has('q27')).toBe(true)
    expect(v.has('q32')).toBe(true)
    expect(v.has('d3_1')).toBe(true)
  })
  it('shows and requires key project fields when "Da"', () => {
    const v = visibleInputIds({ q17: 'Da' })
    for (const id of projectIds) expect(v.has(id)).toBe(true)
    const e = validateSection(section('C'), { q17: 'Da' })
    expect(Object.keys(e).sort()).toEqual(['q18', 'q19', 'q20', 'q25_status', 'q26'].sort())
  })
  it('shows but does not require estimates when "Još nije utvrđeno"', () => {
    expect(visibleInputIds({ q17: 'Još nije utvrđeno' }).has('q18')).toBe(true)
    expect(validateSection(section('C'), { q17: 'Još nije utvrđeno' })).toEqual({})
  })
  it('requires amount, currency and basis only when value is estimated', () => {
    const base: Answers = { q17: 'Da', q18: 'x', q19: 'Ugovaranje', q20: 'y', q26: '<25%' }
    expect(validateSection(section('C'), { ...base, q25_status: 'Nije procenjeno' })).toEqual({})
    const e = validateSection(section('C'), { ...base, q25_status: 'Procenjeno' })
    expect(Object.keys(e).sort()).toEqual(['q25_basis', 'q25_currency', 'q25_value'])
  })
  it('drops answers of hidden questions on submission', () => {
    const pruned = pruneHiddenAnswers({ q17: 'Ne', q18: 'stari unos', q27: 'x' })
    expect(pruned.q18).toBeUndefined()
    expect(pruned.q27).toBe('x')
  })
})

describe('conditional customer-type questions (section D)', () => {
  it.each([
    ['Čeličara / proizvođač čeličnih konstrukcija', 'D1'],
    ['Izvođač AKZ / farbarski pogon', 'D1'],
    ['Građevinska firma / izvođač', 'D2'],
    ['Investitor / vlasnik objekta', 'D2'],
    ['Distributer / trgovina', 'D3'],
  ])('%s → %s', (type, sub) => {
    const v = visibleInputIds({ q5: type })
    expect(activeDSubsection({ q5: type })).toBe(sub)
    for (const s of ['D1', 'D2', 'D3']) expect(v.has(`${s.toLowerCase()}_1`)).toBe(s === sub)
    expect(v.has('d_manual')).toBe(false)
  })
  it('shows no subsection (but an optional choice) for types not covered by the source', () => {
    const v = visibleInputIds({ q5: 'Izvođač PP zaštite' })
    expect(v.has('d1_1') || v.has('d2_1') || v.has('d3_1')).toBe(false)
    expect(v.has('d_manual')).toBe(true)
    expect(visibleInputIds({ q5: 'Izvođač PP zaštite', d_manual: 'D1' }).has('d1_5')).toBe(true)
  })
})

describe('required-field validation', () => {
  it('reports every required field of section A', () => {
    const e = validateSection(section('A'), {})
    expect(Object.keys(e).sort()).toEqual(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9'])
    expect(e.q4).toBe(MSG.required)
    expect(e.q5).toBe(MSG.requiredChoice)
  })
  it('requires multi-select answers and conditional notes', () => {
    expect(validateSection(section('B'), {}).q10).toBe(MSG.requiredMulti)
    const f = validateSection(section('F'), { q32: 'Nije ostvaren napredak', q33: 'a', q34: 'b', q35_date: '2026-12-20', q35_goal: 'c', q36: ['Tehnička služba'] })
    expect(f.q36_note).toBe(MSG.required)
  })
  it('rejects next-contact dates before the visit and visits in the future', () => {
    const f = validateSection(section('F'), { q1: '2026-12-16T10:00', q32: 'x', q33: 'a', q34: 'b', q35_date: '2026-12-10', q35_goal: 'c', q36: ['Nije potrebna'] })
    expect(f.q35_date).toBe(MSG.nextBeforeVisit)
    const a = validateSection(section('A'), { q1: '2027-01-30T10:00' }, NOW)
    expect(a.q1).toBe(MSG.futureVisit)
  })
  it('validates e-mail format of the optional contact', () => {
    expect(validateSection(section('A'), { q6_email: 'nije-email' }).q6_email).toBe(MSG.email)
  })
})

describe('demo autofill', () => {
  const ds = generateSeed(NOW)
  const emp = ds.employees.find((e) => e.id === 'EMP-001')!
  it.each(['Da', 'Ne', 'Još nije utvrđeno'] as const)('produces a complete valid report (Q17 = %s)', (project) => {
    for (let seed = 1; seed < 15; seed++) {
      const a = buildAutofill(ds, emp, {}, { seed, now: NOW, project })
      expect(validateAll(a, NOW)).toEqual({})
    }
  })
  it('keeps an already selected customer and matches D-subsection to its type', () => {
    const a = buildAutofill(ds, emp, { q3: 'CUS-006' }, { seed: 3, now: NOW })
    expect(a.q3).toBe('CUS-006')
    expect(a.q5).toBe('Distributer / trgovina')
    expect(a.d3_1).toBeTruthy()
    expect(a.d1_1).toBeUndefined()
  })
})
