import { DAY_MS, isoDay } from './format.js'

// Demo data, generated relative to "now" so dashboards and reports always
// have recent activity to show.

// [id, name, contact, email, phone, status, owner, tags, createdDaysAgo]
const CUSTOMERS = [
  ['c1', 'Acme Corp', 'Wile Coyote', 'wile@acme.test', '+1 555 0101', 'Active', 'Jordan Blake', ['enterprise'], 240],
  ['c2', 'Globex Inc', 'Hank Scorpio', 'hank@globex.test', '+1 555 0102', 'Active', 'Sam Rivera', ['enterprise', 'priority'], 210],
  ['c3', 'Initech', 'Bill Lumbergh', 'bill@initech.test', '+1 555 0103', 'Lead', 'Alex Chen', ['smb'], 40],
  ['c4', 'Umbrella LLC', 'Albert Wesker', 'albert@umbrella.test', '+1 555 0104', 'Active', 'Jordan Blake', ['enterprise'], 190],
  ['c5', 'Soylent Co', 'Sol Roth', 'sol@soylent.test', '+1 555 0105', 'Lead', 'Sam Rivera', ['smb'], 12],
  ['c6', 'Hooli', 'Gavin Belson', 'gavin@hooli.test', '+1 555 0106', 'Active', 'Alex Chen', ['enterprise', 'priority'], 160],
  ['c7', 'Stark Industries', 'Pepper Potts', 'pepper@stark.test', '+1 555 0107', 'Active', 'Jordan Blake', ['enterprise'], 130],
  ['c8', 'Wayne Enterprises', 'Lucius Fox', 'lucius@wayne.test', '+1 555 0108', 'Lead', 'Sam Rivera', ['enterprise'], 25],
  ['c9', 'Cyberdyne', 'Miles Dyson', 'miles@cyberdyne.test', '+1 555 0109', 'Churned', 'Alex Chen', ['mid-market'], 220],
  ['c10', 'Vandelay Industries', 'Art Vandelay', 'art@vandelay.test', '+1 555 0110', 'Active', 'Jordan Blake', ['smb'], 95],
  ['c11', 'Oscorp', 'Norman Osborn', 'norman@oscorp.test', '+1 555 0111', 'Churned', 'Sam Rivera', ['mid-market'], 180],
  ['c12', 'Pied Piper', 'Richard Hendricks', 'richard@piedpiper.test', '+1 555 0112', 'Lead', 'Alex Chen', ['startup'], 6],
]

// [id, customerId, title, value, stage, createdDaysAgo, closedDaysAgo|null, expectedCloseInDays]
const DEALS = [
  ['d1', 'c1', 'Acme Corp - Renewal', 12000, 'Negotiation', 30, null, 10],
  ['d2', 'c2', 'Globex - New Contract', 8500, 'Proposal', 18, null, 25],
  ['d3', 'c3', 'Initech - Pilot', 3000, 'Qualified', 9, null, 40],
  ['d4', 'c4', 'Umbrella - Support Plan', 4200, 'Won', 70, 12, -12],
  ['d5', 'c5', 'Soylent - Trial', 1500, 'Lost', 40, 8, -8],
  ['d6', 'c6', 'Hooli - Platform Licence', 26000, 'Negotiation', 45, null, -2],
  ['d7', 'c7', 'Stark - Analytics Add-on', 9800, 'Proposal', 20, null, 30],
  ['d8', 'c8', 'Wayne - Discovery', 5000, 'Qualified', 6, null, 60],
  ['d9', 'c9', 'Cyberdyne - Expansion', 14000, 'Lost', 200, 150, -150],
  ['d10', 'c10', 'Vandelay - Starter', 2400, 'Won', 100, 75, -75],
  ['d11', 'c1', 'Acme Corp - Onboarding', 6000, 'Won', 220, 190, -190],
  ['d12', 'c2', 'Globex - Annual Plan', 18000, 'Won', 180, 140, -140],
  ['d13', 'c4', 'Umbrella - Security Audit', 7600, 'Won', 160, 110, -110],
  ['d14', 'c6', 'Hooli - Pilot', 5200, 'Won', 150, 128, -128],
  ['d15', 'c7', 'Stark - Initial Licence', 21000, 'Won', 125, 88, -88],
  ['d16', 'c11', 'Oscorp - Renewal', 9000, 'Lost', 170, 95, -95],
  ['d17', 'c10', 'Vandelay - Upgrade', 3600, 'Won', 60, 33, -33],
  ['d18', 'c6', 'Hooli - Seats Expansion', 11200, 'Won', 50, 20, -20],
  ['d19', 'c2', 'Globex - Training', 2800, 'Lost', 55, 40, -40],
  ['d20', 'c7', 'Stark - Support Tier', 4800, 'Won', 35, 4, -4],
  ['d21', 'c12', 'Pied Piper - Seed Package', 1800, 'Qualified', 3, null, 21],
  ['d22', 'c4', 'Umbrella - Multi-region', 32000, 'Proposal', 14, null, 45],
  ['d23', 'c1', 'Acme Corp - Consulting', 4500, 'Won', 260, 230, -230],
  ['d24', 'c9', 'Cyberdyne - Pilot', 3900, 'Won', 300, 260, -260],
]

// [id, customerId, title, dueInDays, done]
const TASKS = [
  ['t1', 'c3', 'Follow up with Initech about the pilot', -1, false],
  ['t2', 'c6', 'Send revised licence quote to Hooli', 0, false],
  ['t3', 'c1', 'Schedule renewal call with Acme', 2, false],
  ['t4', 'c8', 'Prepare discovery deck for Wayne', 5, false],
  ['t5', 'c2', 'Share case studies with Globex', 7, false],
  ['t6', 'c4', 'Kick-off meeting for support plan', -10, true],
]

// [id, customerId, text, daysAgo]
const NOTES = [
  ['n1', 'c1', 'Procurement wants a 2-year term. Legal review in progress.', 6],
  ['n2', 'c6', 'Pushing for a discount on seat expansion. Hold at 10%.', 3],
  ['n3', 'c3', 'Pilot scoped to 15 users in the finance team.', 9],
  ['n4', 'c9', 'Churned after budget cuts; revisit next fiscal year.', 140],
]

// [id, type, entityId, text, hoursAgo]
const ACTIVITIES = [
  ['a1', 'deal', 'd6', 'Deal "Hooli - Platform Licence" moved to Negotiation.', 2],
  ['a2', 'deal', 'd2', 'Deal "Globex - New Contract" moved to Proposal.', 30],
  ['a3', 'deal', 'd21', 'Deal "Pied Piper - Seed Package" created.', 72],
  ['a4', 'note', 'c6', 'Note added to "Hooli".', 74],
  ['a5', 'deal', 'd20', 'Deal "Stark - Support Tier" closed as Won.', 96],
  ['a6', 'customer', 'c12', 'Customer "Pied Piper" added as a Lead.', 144],
  ['a7', 'deal', 'd5', 'Deal "Soylent - Trial" closed as Lost.', 192],
]

function ago(days, now) {
  return new Date(now - days * DAY_MS).toISOString()
}

export function buildSeed(nowDate = new Date()) {
  const now = nowDate.getTime()

  const customers = CUSTOMERS.map(([id, name, contact, email, phone, status, owner, tags, days]) => ({
    id,
    name,
    contact,
    email,
    phone,
    status,
    owner,
    tags,
    createdAt: ago(days, now),
  }))

  const ownerOf = Object.fromEntries(customers.map((c) => [c.id, c.owner]))

  const deals = DEALS.map(([id, customerId, title, value, stage, created, closed, expected]) => ({
    id,
    customerId,
    title,
    value,
    stage,
    owner: ownerOf[customerId],
    expectedClose: isoDay(expected, nowDate),
    createdAt: ago(created, now),
    closedAt: closed == null ? null : ago(closed, now),
  }))

  const tasks = TASKS.map(([id, customerId, title, due, done]) => ({
    id,
    customerId,
    title,
    dueDate: isoDay(due, nowDate),
    done,
    createdAt: ago(Math.max(1, 3 - due), now),
  }))

  const notes = NOTES.map(([id, customerId, text, days]) => ({
    id,
    customerId,
    text,
    createdAt: ago(days, now),
  }))

  const activities = ACTIVITIES.map(([id, type, entityId, text, hours]) => ({
    id,
    type,
    entityId,
    text,
    createdAt: new Date(now - hours * 60 * 60 * 1000).toISOString(),
  }))

  return { customers, deals, tasks, notes, activities }
}
