import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const formsScript = readFileSync(new URL('../src/scripts/forms.ts', import.meta.url), 'utf8');
const destination = 'AW-18659114469/nmliCKyj2dUdEOX7rcFF';

function setup({ accepted = true, dev = false, valid = true } = {}) {
  const events = [];
  const handlers = [];
  const status = { textContent: '' };
  const button = { disabled: false, dataset: {}, textContent: 'Send enquiry' };
  let onPageLoad;
  const form = {
    querySelector: (selector) => selector === '[data-form-status]' ? status : button,
    addEventListener: (_, handler) => handlers.push(handler),
    reportValidity: () => valid,
    getAttribute: () => '/thank-you/',
  };
  const code = formsScript
    .replace("import { navigate } from 'astro:transitions/client';", '')
    .replaceAll('import.meta.env.DEV', String(dev));
  vm.runInNewContext(stripTypeScriptTypes(code), {
    URLSearchParams,
    FormData: class { get() { return null; } *[Symbol.iterator]() { yield ['form-name', 'enquiry']; } },
    location: { search: '' },
    document: {
      querySelectorAll: () => [form],
      addEventListener: (_, handler) => { onPageLoad = handler; },
    },
    fetch: async () => { events.push('post'); return { ok: accepted, status: accepted ? 200 : 500 }; },
    window: { gtag: (verb, name, { send_to }) => events.push([verb, name, send_to]) },
    navigate: async () => { events.push('navigate'); },
    console: { info() {} },
  });
  onPageLoad();
  return { events, status, reload: onPageLoad, submit: () => Promise.all(handlers.map((handler) => handler({ preventDefault() {} }))) };
}

test('accepted enquiry sends one Ads conversion after POST and before navigation', async () => {
  const { events, submit } = setup();
  await submit();
  assert.deepEqual(events, ['post', ['event', 'conversion', destination], 'navigate']);
});

test('failed POST sends no Ads conversion and shows the error', async () => {
  const { events, status, submit } = setup({ accepted: false });
  await submit();
  assert.deepEqual(events, ['post']);
  assert.match(status.textContent, /could not be sent/);
});

test('development simulation sends no Ads conversion', async () => {
  const { events, submit } = setup({ dev: true });
  await submit();
  assert.deepEqual(events, ['navigate']);
});

test('invalid form never posts or sends an Ads conversion', async () => {
  const { events, submit } = setup({ valid: false });
  await submit();
  assert.deepEqual(events, []);
});

test('repeated page-load hooks and concurrent submits do not double count', async () => {
  const { events, reload, submit } = setup();
  reload();
  await Promise.all([submit(), submit()]);
  assert.deepEqual(events, ['post', ['event', 'conversion', destination], 'navigate']);
});
