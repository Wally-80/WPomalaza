import { after, before, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-wpomalaza',
    firestore: { rules: await readFile('firestore.rules', 'utf8') }
  });
});
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env?.cleanup(); });

const guest = () => env.unauthenticatedContext().firestore();
const member = () => env.authenticatedContext('ordinary-user').firestore();
const admin = () => env.authenticatedContext('owner', { admin: true }).firestore();
const seed = async (path, data) => env.withSecurityRulesDisabled(async ctx => {
  await setDoc(doc(ctx.firestore(), path), data);
});

test('public portfolio reads, only admin writes', async () => {
  await seed('projects/example', {title: 'Example'});
  await assertSucceeds(getDoc(doc(guest(), 'projects/example')));
  await assertFails(setDoc(doc(member(), 'projects/unauthorized'), {title: 'Changed'}));
  await assertSucceeds(setDoc(doc(admin(), 'projects/authorized'), {title: 'Changed'}));
});

test('private contacts and proposal collection listing are admin only', async () => {
  await seed('contacts/one', {name: 'Test'});
  await seed('proposals/draft', {status: 'draft'});
  await seed('proposals/sent', {status: 'sent'});
  await assertFails(getDoc(doc(member(), 'contacts/one')));
  await assertSucceeds(getDoc(doc(admin(), 'contacts/one')));
  await assertFails(getDocs(collection(guest(), 'proposals')));
  await assertFails(getDoc(doc(guest(), 'proposals/draft')));
  await assertSucceeds(getDoc(doc(guest(), 'proposals/sent')));
  await assertSucceeds(getDocs(collection(admin(), 'proposals')));
});

test('only a sent proposal can be accepted, once, with a server timestamp', async () => {
  await seed('proposals/sent', {status: 'sent', clientName: 'Client'});
  await seed('proposals/draft', {status: 'draft'});
  const accepted = {status: 'accepted', acceptedAt: serverTimestamp(), acceptedSignature: 'Client'};
  await assertFails(updateDoc(doc(guest(), 'proposals/draft'), accepted));
  await assertFails(updateDoc(doc(guest(), 'proposals/sent'), {...accepted, clientName:'Changed'}));
  await assertSucceeds(updateDoc(doc(guest(), 'proposals/sent'), accepted));
  await assertFails(updateDoc(doc(guest(), 'proposals/sent'), accepted));
});

function inquiry(id, overrides = {}, contactOverrides = {}) {
  const db = guest();
  const name = 'Sample', email = 'sample@example.com', message = 'Hello';
  const batch = writeBatch(db);
  batch.set(doc(db, 'contacts', id), {name, email, message, timestamp: serverTimestamp(), read:false, ...contactOverrides});
  batch.set(doc(db, 'mail', id), {
    to: ['contact@wpomalaza.com'], replyTo: email,
    message:{subject:'New portfolio inquiry',text:'Name: '+name+'\nEmail: '+email+'\nMessage: '+message},
    ...overrides
  });
  return batch.commit();
}
test('contact requires atomic constrained mail and rejects arbitrary recipients or fields', async () => {
  await assertSucceeds(inquiry('valid'));
  await assertFails(inquiry('recipient', {to:['other@example.com']}));
  await assertFails(inquiry('html', {message:{subject:'New portfolio inquiry', text:'anything', html:'<b>HTML</b>'}}));
  await assertFails(inquiry('large', {}, {message:'X'.repeat(5001)}));
  await assertFails(inquiry('valid'));
  await assertFails(setDoc(doc(guest(),'mail/standalone'),{to:['contact@wpomalaza.com']}));
  await assertFails(setDoc(doc(guest(),'contacts/standalone'),{name:'Test',email:'test@example.com',message:'Test',timestamp:serverTimestamp(),read:false}));
});
