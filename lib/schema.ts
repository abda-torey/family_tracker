// lib/schema.ts
import {
  pgTable, uuid, text, numeric, boolean, date, timestamp, index
} from 'drizzle-orm/pg-core'

const uuid_pk = () => uuid('id').primaryKey().defaultRandom()

export const recipients = pgTable('recipients', {
  id:         uuid_pk(),
  name:       text('name').notNull(),
  role:       text('role'),
  location:   text('location'),
  active:     boolean('active').notNull().default(true),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const budgets = pgTable('budgets', {
  id:             uuid_pk(),
  category:       text('category').notNull(),
  monthly_cap:    numeric('monthly_cap').notNull(),
  effective_from: date('effective_from').notNull(),
})

export const contributions = pgTable('contributions', {
  id:          uuid_pk(),
  date:        date('date').notNull(),
  contributor: text('contributor').notNull(),  // 'Abdul' | 'Dara'
  amount_usd:  numeric('amount_usd').notNull().$type<number>(),
  method:      text('method'),
  note:        text('note'),
  created_at:  timestamp('created_at', { withTimezone: true }).defaultNow(),
}, t => [
  index('contributions_date_idx').on(t.date),
  index('contributions_contributor_idx').on(t.contributor),
])

export const sends = pgTable('sends', {
  id:           uuid_pk(),
  date:         date('date').notNull(),
  recipient_id: uuid('recipient_id').references(() => recipients.id),
  category:     text('category').notNull(),
  amount_usd:   numeric('amount_usd').notNull().$type<number>(),
  via:          text('via'),
  note:         text('note'),
  out_of_pool:  boolean('out_of_pool').notNull().default(false),
  funded_by:    text('funded_by'),  // required when out_of_pool = true
  logged_by:    text('logged_by'),
  created_at:   timestamp('created_at', { withTimezone: true }).defaultNow(),
}, t => [
  index('sends_date_idx').on(t.date),
  index('sends_category_idx').on(t.category),
  index('sends_oop_idx').on(t.out_of_pool),
])
