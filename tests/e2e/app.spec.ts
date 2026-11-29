import { test, expect } from '@playwright/test';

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
];

async function mockApiRoutes(page: any, currentUserId: string = ZAROON_ID) {
  let currentUser = currentUserId;
  let createdDocs: any[] = [];

  await page.route('**/api/users**', async (route: any) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users: [
          { id: ZAROON_ID, name: 'Zaroon', email: 'zaroon@example.com', current: currentUser === ZAROON_ID },
          { id: ASHER_ID, name: 'Asher', email: 'asher@example.com', current: currentUser === ASHER_ID },
        ],
        current: currentUser === ZAROON_ID
          ? { id: ZAROON_ID, name: 'Zaroon', email: 'zaroon@example.com' }
          : { id: ASHER_ID, name: 'Asher', email: 'asher@example.com' },
      }),
    });
  });

  await page.route('**/api/demo/switch**', async (route: any) => {
    currentUser = ASHER_ID;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });

  await page.route('**/api/documents**', async (route: any) => {
    const method = route.request().method();
    const url = new URL(route.request().url());

    if (method === 'POST') {
      const body = await route.request().postDataJSON();
      const newDoc = {
        id: 'doc-new',
        title: body?.title ?? 'Untitled',
        content: { type: 'doc', content: [] },
        owner_id: ZAROON_ID,
        owner_name: 'Zaroon',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        shared: false,
        isOwner: true,
      };
      createdDocs.push(newDoc);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ document: newDoc }),
      });
      return;
    }

    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    let docs = [...mockDocs, ...createdDocs];
    if (search) {
      docs = docs.filter((d) => d.title.toLowerCase().includes(search));
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ documents: docs }),
    });
  });

  await page.route('**/api/documents/**', async (route: any) => {
    const method = route.request().method();
    if (method === 'PATCH' || method === 'DELETE') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      return;
    }
    const id = route.request().url().split('/').pop()!;
    const doc = mockDocs.find((d) => d.id === id);
    if (!doc) {
      await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ document: { ...doc, role: 'owner', collaborators: [] } }),
    });
  });

  await page.route('**/api/shares**', async (route: any) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ share: { id: 'share-1' } }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });

  await page.route('**/api/shares/**', async (route: any) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
}

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page, ZAROON_ID);
    await page.goto('/dashboard');
    await expect(page.getByText(/Welcome back, Zaroon/i)).toBeVisible();
  });

  test('shows document list', async ({ page }) => {
    await expect(page.getByText('Welcome to Draftly')).toBeVisible();
  });

  test('creates a new document via dialog', async ({ page }) => {
    await page.getByRole('button', { name: /New document/ }).click();
    await expect(page.getByRole('heading', { name: 'New document' })).toBeVisible();
    await page.getByPlaceholder('e.g. Project notes').fill('E2E test document');
    await page.getByRole('button', { name: /Create document/ }).click();
    await expect(page.getByText('E2E test document')).toBeVisible();
  });

  test('searches documents by title', async ({ page }) => {
    await page.getByPlaceholder('Search documents').fill('Welcome');
    await expect(page.getByText('Welcome to Draftly')).toBeVisible();
  });

  test('switches user to Asher', async ({ page }) => {
    await page.getByRole('button', { name: /Switch to Asher/i }).click();
    await expect(page.getByText(/Welcome back, Asher/i)).toBeVisible();
  });
});
