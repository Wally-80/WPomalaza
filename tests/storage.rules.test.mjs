import { after, before, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, uploadBytes, getMetadata, deleteObject } from 'firebase/storage';

let env;
const bucket = 'gs://demo-wpomalaza.appspot.com';
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-wpomalaza',
    storage: { rules: await readFile('storage.rules', 'utf8') }
  });
});
beforeEach(async () => { await env.clearStorage(); });
after(async () => { await env?.cleanup(); });

const guest = () => env.unauthenticatedContext().storage(bucket);
const member = () => env.authenticatedContext('ordinary-user').storage(bucket);
const admin = () => env.authenticatedContext('owner', { admin: true }).storage(bucket);
const fakeAdmin = () => env.authenticatedContext('ordinary-user', { role: 'admin' }).storage(bucket);
const image = (storage, path, type = 'image/png', bytes = new Uint8Array([1, 2, 3])) =>
  uploadBytes(ref(storage, path), bytes, { contentType: type });
const seed = path => env.withSecurityRulesDisabled(ctx => image(ctx.storage(bucket), path));

test('portfolio and profile media are publicly readable', async () => {
  for (const path of ['projects/example.png', 'profile/avatar.png']) {
    await seed(path);
    await assertSucceeds(getMetadata(ref(guest(), path)));
    await assertSucceeds(getMetadata(ref(member(), path)));
  }
});

test('only the admin claim permits creating or replacing public media', async () => {
  for (const path of ['projects/example.png', 'profile/avatar.png']) {
    await assertFails(image(guest(), path));
    await assertFails(image(member(), path));
    await assertFails(image(fakeAdmin(), path));
    await assertSucceeds(image(admin(), path));
    await assertFails(image(member(), path));
    await assertSucceeds(image(admin(), path, 'image/webp'));
  }
});

test('invalid MIME types and files over 10 MiB are denied even for admins', async () => {
  await assertFails(image(admin(), 'projects/script.svg', 'image/svg+xml'));
  await assertFails(image(admin(), 'profile/file.html', 'text/html'));
  await assertFails(image(admin(), 'projects/large.png', 'image/png', new Uint8Array(10 * 1024 * 1024 + 1)));
});

test('public media deletion requires admin access', async () => {
  await seed('projects/example.png');
  await assertFails(deleteObject(ref(guest(), 'projects/example.png')));
  await assertFails(deleteObject(ref(member(), 'projects/example.png')));
  await assertSucceeds(deleteObject(ref(admin(), 'projects/example.png')));
});

test('unrecognized and nested paths are denied for all clients', async () => {
  for (const path of ['private/file.png', 'projects/nested/file.png']) {
    await seed(path);
    await assertFails(getMetadata(ref(guest(), path)));
    await assertFails(getMetadata(ref(admin(), path)));
    await assertFails(image(admin(), path));
    await assertFails(deleteObject(ref(admin(), path)));
  }
});
