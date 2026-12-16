// "Popuni demo podacima": realistic fictional answers for the selected (or a random) customer.
import type { Answers, Currency, DataSet, Employee } from '@/types'
import { generateAnswers, PRODUCTS, projectNameFor } from '@/data/content'
import { createRng } from '@/utils/rng'
import { addDays, toISODate, toLocalInput } from '@/lib/format'
import { PROJECT_STAGES, PROBABILITIES } from './options'
import { str } from './schema'

export function buildAutofill(data: DataSet, employee: Employee, current: Answers, opts: { seed?: number; now?: Date; defaultCurrency?: Currency; project?: 'Da' | 'Ne' | 'Još nije utvrđeno' } = {}): Answers {
  const now = opts.now ?? new Date()
  const rng = createRng(opts.seed ?? now.getTime() % 2 ** 31)
  const candidates = data.customers.filter((c) => c.status === 'active' || c.status === 'pending')
  const mine = candidates.filter((c) => c.assignedEmployeeId === employee.id)
  const customer = data.customers.find((c) => c.id === str(current, 'q3')) ?? rng.pick(mine.length ? mine : candidates)
  const project = opts.project ?? (rng.chance(0.55) ? 'Da' : rng.chance(0.5) ? 'Ne' : 'Još nije utvrđeno')
  const visitAt = new Date(now.getTime() - 60 * 60_000)
  visitAt.setMinutes(Math.floor(visitAt.getMinutes() / 15) * 15, 0, 0)
  const existing = data.opportunities.find((o) => o.customerId === customer.id && o.status === 'Otvorena')
  const currency = opts.defaultCurrency ?? 'EUR'
  const opportunity =
    project === 'Ne'
      ? undefined
      : existing && project === 'Da'
        ? { ...existing }
        : {
            projectName: projectNameFor(rng, customer),
            stage: rng.pick(PROJECT_STAGES.slice(0, 7)),
            product: rng.pick(PRODUCTS),
            quantity: project === 'Da' ? rng.int(10, 90) * 100 : null,
            unit: project === 'Da' ? rng.pick(['l', 'kg', 'm²']) : null,
            quantityStatus: project === 'Da' ? 'Okvirna' : null,
            valueStatus: (project === 'Da' ? 'Procenjeno' : 'Nije procenjeno') as 'Procenjeno' | 'Nije procenjeno',
            value: project === 'Da' ? (currency === 'EUR' ? rng.int(10, 120) * 1000 : rng.int(12, 140) * 100_000) : null,
            currency: project === 'Da' ? currency : null,
            valueBasis: project === 'Da' ? 'Okvirna količina × važeći cenovnik' : '',
            probability: project === 'Da' ? rng.pick(PROBABILITIES.slice(0, 4)) : 'Nije moguće proceniti',
            expectedDate: toISODate(addDays(now, rng.int(30, 120))),
          }
  const a = generateAnswers(rng, customer, employee, { project, visitAt, opportunity })
  a.q1 = toLocalInput(visitAt)
  a.q35_date = toISODate(addDays(now, rng.int(3, 14)))
  if (project === 'Da') a.opportunityLink = existing ? existing.id : ''
  return a
}
