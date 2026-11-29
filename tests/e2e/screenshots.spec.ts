import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const ZAROON_ID = '11111111-1111-1111-1111-111111111111';
const ASHER_ID = '22222222-2222-2222-2222-222222222222';

const mockDocs = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    title: 'Welcome to Draftly',
    content: { type: 'doc', content: [] },
    owner_id: ZAROON_ID,
    owner_name: 'Zaroon',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    shared: true,
    isOwner: true,
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    title: 'Private notes',
    content: { type: 'doc', content: [] },
    owner_id: ZAROON_ID,
    owner_name: 'Zaroon',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-03T00:00:00Z',
    shared: false,
    isOwner: true,
  },
];

async function mockApiRoutes(page: any) {
  let currentUserId = ZAROON_ID;

  await page.route('**/api/users**', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users: [
          { id: ZAROON_ID, name: 'Zaroon', email: 'zaroon@example.com', current: currentUserId === ZAROON_ID },
          { id: ASHER_ID, name: 'Asher', email: 'asher@example.com', current: currentUserId === ASHER_ID },
        ],
        current: currentUserId === ZAROON_ID
          ? { id: ZAROON_ID, name: 'Zaroon', email: 'zaroon@example.com' }
          : { id: ASHER_ID, name: 'Asher', email: 'asher@example.com' },
      }),
    });
  });

  await page.route('**/api/documents**', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ documents: mockDocs }),
    });
  });

  await page.route('**/api/demo/switch**', async (route: any) => {
    currentUserId = ASHER_ID;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
}

test('screenshots', async ({ page }) => {
  await mockApiRoutes(page);

  const screenshotDir = path.join(__dirname, 'screenshots');
  fs.mkdirSync(screenshotDir, { recursive: true });

  // Dashboard as Zaroon
  await page.goto('/dashboard');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(screenshotDir, '01-dashboard-zaroon.png'), fullPage: true });

  // Switch to Asher
  await page.getByRole('button', { name: /Switch to Asher/i }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(screenshotDir, '02-dashboard-asher.png'), fullPage: true });
});
