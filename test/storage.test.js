const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Core = require('../src/core');
const script = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
const key = 'artwork-register-v1';
const defaults = { id: '', title: '', artist: '', medium: '', year: '', height: '', width: '', depth: '', unit: 'cm', edition: '', status: 'available', notes: '' };

function setup() {
  const values = new Map();
  let held = false;
  const localStorage = {
    getItem: name => values.get(name) ?? null,
    setItem: (name, value) => values.set(name, String(value)),
    removeItem: name => values.delete(name),
  };
  const locks = {
    async request(name, options, callback) {
      assert.equal(name, key);
      assert.equal(options.ifAvailable, true);
      if (held) return callback(null);
      held = true;
      try { return await Promise.resolve().then(() => callback({ name })); }
      finally { held = false; }
    },
  };
  function tab(allowLocks = true) {
    function element() {
      return {
        value: '', callbacks: {}, hidden: false, children: [],
        append(...nodes) { this.children.push(...nodes); },
        replaceChildren(...nodes) { this.children = nodes; },
        focus() {}, setAttribute() {},
        addEventListener(name, callback) { this.callbacks[name] = callback; },
      };
    }
    const nodes = new Map();
    const get = id => {
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    };
    const form = get('artwork-form');
    const fields = Object.fromEntries(Object.keys(defaults).map(id => [id, element()]));
    form.elements = { ...fields, namedItem: name => fields[name] };
    form.reset = () => { for (const [name, value] of Object.entries(defaults)) fields[name].value = value; };
    vm.runInNewContext(script, {
      ArtworkRegister: Core, localStorage, navigator: { locks: allowLocks ? locks : undefined },
      document: { getElementById: get, createElement: element },
      window: { confirm: () => true, addEventListener() {} },
      FormData: function () { return Object.entries(fields).map(([name, field]) => [name, field.value]); },
    });
    return {
      get, fields,
      save(id) {
        for (const [name, value] of Object.entries({ id, title: id, artist: 'Example', medium: 'Paper' })) fields[name].value = value;
        return form.callbacks.submit({ preventDefault() {} });
      },
    };
  }
  return { tab, raw: () => localStorage.getItem(key), ids: () => Core.parseBackup(localStorage.getItem(key)).map(r => r.id) };
}

test('a stale tab cannot replace a newer archive; its draft remains intact', async () => {
  const { tab, ids } = setup();
  const first = tab(), second = tab();
  await first.save('TEST-A');
  await second.save('TEST-B');
  assert.deepEqual(ids(), ['TEST-A']);
  assert.match(second.get('form-error').textContent, /archive changed in another tab/);
  assert.equal(second.fields.title.value, 'TEST-B');
  await tab().save('TEST-B');
  assert.deepEqual(ids(), ['TEST-A', 'TEST-B']);
});

test('overlapping writes cannot both pass the same freshness check', async () => {
  const { tab, ids } = setup();
  const first = tab(), second = tab();
  await Promise.all([first.save('TEST-A'), second.save('TEST-B')]);
  assert.deepEqual(ids(), ['TEST-A']);
  assert.match(second.get('form-error').textContent, /Another tab is saving/);
  await second.save('TEST-B');
  assert.match(second.get('form-error').textContent, /archive changed/);
  assert.deepEqual(ids(), ['TEST-A']);
});

test('a browser without cross-tab locking keeps edits in session only', async () => {
  const { tab, raw, ids } = setup();
  await tab().save('TEST-A');
  const old = raw();
  const limited = tab(false);
  await limited.save('TEST-B');
  assert.equal(raw(), old);
  assert.deepEqual(ids(), ['TEST-A']);
  assert.equal(limited.get('count').textContent, '2');
  assert.match(limited.get('notice').textContent, /added to this session/);
});

test('a stale import or sample cannot replace the saved archive', async () => {
  const { tab, ids } = setup();
  const first = tab(), importing = tab(), sampling = tab();
  await first.save('TEST-A');
  const file = { size: 100, text: async () => Core.serializeBackup([{ id: 'TEST-B', title: 'Test', artist: 'Example', medium: 'Paper' }]) };
  await importing.get('import').callbacks.change({ target: { files: [file] } });
  assert.match(importing.get('notice').textContent, /archive changed/);
  const sample = sampling.get('artworks').children[0].children[2];
  await sample.callbacks.click();
  assert.match(sampling.get('notice').textContent, /archive changed/);
  assert.deepEqual(ids(), ['TEST-A']);
});
