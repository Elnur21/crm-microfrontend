import { expect, test } from '@playwright/test'

// Fail any test that logs an uncaught error or console error.
let errors = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
})

test.afterEach(async ({ page: _page }, testInfo) => {
  // The "remote down" test expects console errors from the blocked remote.
  if (testInfo.title.includes('unavailable')) return
  expect(errors, 'console / page errors').toEqual([])
})

async function login(page, path = '/dashboard') {
  await page.goto(path)
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: /sign in/i }).click()
}

test('redirects to login and back to the requested page', async ({ page }) => {
  await page.goto('/reports')
  await expect(page).toHaveURL(/\/login/)
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: /sign in/i }).click()
  await expect(page).toHaveURL(/\/reports/)
  await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible()
})

test('every remote page renders', async ({ page }) => {
  await login(page)
  await expect(page.getByRole('heading', { name: 'Open pipeline by stage' })).toBeVisible()
  for (const [link, heading] of [
    ['Customers', 'Customers'],
    ['Deals', 'Deals'],
    ['Reports', 'Reports'],
    ['Settings', 'Settings'],
  ]) {
    await page.getByRole('navigation').getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
  await expect(page.getByText('Online', { exact: false }).first()).toBeVisible()
})

test('customer → deal → won flows through every micro-frontend', async ({ page }) => {
  await login(page, '/customers')

  // Create a customer (customers remote)
  await page.getByRole('button', { name: 'New customer' }).click()
  await page.getByLabel(/Company name/).fill('E2E Widgets')
  await page.getByLabel('Email').fill('ops@e2e.test')
  await page.getByRole('dialog').getByRole('button', { name: /save|create/i }).click()
  await expect(page.getByText('E2E Widgets').first()).toBeVisible()

  // Add a note in the detail drawer
  await page.getByRole('tab', { name: 'Notes' }).click()
  await page.getByLabel('New note').fill('Met at the e2e conference')
  await page.getByRole('button', { name: /add note/i }).click()
  await expect(page.getByText('Met at the e2e conference')).toBeVisible()

  // Jump to the deals remote with the customer pre-selected
  await page.getByRole('tab', { name: 'Overview' }).click()
  await page.getByRole('button', { name: /new deal/i }).click()
  await expect(page).toHaveURL(/\/deals\?.*customerId=/)
  await page.getByLabel('Title').fill('E2E Widgets - Launch')
  await page.getByLabel('Value (USD)').fill('4321')
  await page.getByRole('dialog').getByRole('button', { name: /save|create/i }).click()

  // Move it to Won from the board (non-drag fallback)
  await page.getByLabel('Stage for E2E Widgets - Launch').selectOption('Won')
  await expect(page.locator('.shell-toast').first()).toBeVisible()

  // Global search finds it (shell)
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder(/search customers, deals/i).fill('e2e widgets')
  await expect(page.getByRole('option', { name: /E2E Widgets - Launch/ })).toBeVisible()
  await page.keyboard.press('Escape')

  // Dashboard activity feed shows the change (dashboard remote)
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByText(/E2E Widgets - Launch.*Won/).first()).toBeVisible()
})

test('dark mode applies to the whole app', async ({ page }) => {
  await login(page, '/settings')
  await page.getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('shell keeps working when a remote is unavailable', async ({ page }) => {
  await page.route('http://localhost:5004/**', (route) => route.abort())
  await login(page, '/reports')
  await expect(page.getByText('Reports is unavailable')).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Customers' }).click()
  await expect(page.getByRole('heading', { name: 'Customers', exact: true })).toBeVisible()
})
