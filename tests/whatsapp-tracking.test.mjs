import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const src = readFileSync(new URL('../src/scripts/whatsapp.ts', import.meta.url), 'utf8');
const config = readFileSync(new URL('../src/site.config.ts', import.meta.url), 'utf8');

test('the WhatsApp target uses Frank’s Australian international number', () => {
  assert.match(config, /whatsapp: '61411118307'/);
});

test('only WhatsApp link clicks send the secondary Ads event without blocking navigation', () => {
  const events = [];
  let listener;
  class Element {
    constructor(whatsapp) { this.whatsapp = whatsapp; }
    closest(selector) { return selector === 'a[href^="https://wa.me/"]' && this.whatsapp ? this : null; }
  }
  vm.runInNewContext(stripTypeScriptTypes(src), {
    Element,
    document: { addEventListener: (type, callback) => { if (type === 'click') listener = callback; } },
    window: { gtag: (...args) => events.push([args[0], args[1], args[2].send_to]) },
  });
  for (const whatsapp of [false, true]) listener({ target: new Element(whatsapp), preventDefault: () => assert.fail('navigation blocked') });
  assert.deepEqual(events, [['event', 'conversion', 'AW-18659114469/LCD2CLiH49UdEOX7rcFF']]);
});
