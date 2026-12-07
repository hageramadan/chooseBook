const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadModule(file, dependencies, globals = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2017 },
  }).outputText;
  const context = { exports: {}, console, AbortController, ...globals,
    require: (name) => {
      assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  };
  vm.runInNewContext(js, context);
  return context.exports;
}

// Exercise hook lifecycle and delayed network responses without a browser or API writes.
function hookRuntime() {
  const slots = [];
  let cursor = 0;
  const effects = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
      return [slots[i], (next) => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useMemo(fn, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) slots[i] = { deps, value: fn() };
      return slots[i].value;
    },
    useCallback(fn, deps) { return react.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) {
        effects.push(() => {
          slots[i]?.cleanup?.();
          slots[i] = { deps, cleanup: fn() };
        });
      }
    },
  };
  return { react, render(fn) {
    cursor = 0;
    const result = fn();
    effects.splice(0).forEach((run) => run());
    return result;
  } };
}

function catalogFixture() {
  const runtime = hookRuntime();
  const requests = [];
  const api = { getAllProducts(filters, options) {
    return new Promise((resolve, reject) => requests.push({ filters, options, resolve, reject }));
  } };
  const module = loadModule('src/hooks/useProductsCatalog.ts', { react: runtime.react, '@/services/api': api },
    { window: { scrollTo() {} } });
  return { requests, module, render: (category = '[44]', language = 'ar') =>
    runtime.render(() => module.useProductsCatalog(category, language)) };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));
const response = (id) => ({ products: [{ id }], pagination: { last_page: 3, total: 30 } });

test('category request starts immediately and validates URL input', () => {
  const f = catalogFixture();
  assert.equal(f.render().loading, true);
  assert.equal(f.requests.length, 1);
  assert.equal(JSON.stringify(f.requests[0].filters.categories), '[44]');
  assert.equal(f.requests[0].filters.per_page, 12);
  for (const value of [null, 'broken', '{}']) {
    assert.equal(JSON.stringify(f.module.parseCategoryIds(value)), '[]');
  }
  assert.equal(JSON.stringify(f.module.parseCategoryIds('[44,44,"45",-1,null]')), '[44,45]');
});

test('filter changes cancel previous requests and stale responses cannot overwrite results', async () => {
  const f = catalogFixture();
  const first = f.render();
  first.onFilterChange({ categoryIds: [45], maxPrice: 50 });
  f.render();
  assert.equal(f.requests.length, 2);
  assert.equal(f.requests[0].options.signal.aborted, true);
  assert.equal(JSON.stringify(f.requests[1].filters.price_range), '[0,50]');
  f.requests[1].resolve(response(2));
  await settle();
  assert.equal(f.render().products[0].id, 2);
  f.requests[0].resolve(response(1));
  await settle();
  const latest = f.render();
  assert.equal(latest.products[0].id, 2);
  assert.equal(latest.loading, false);
  latest.onFilterChange({ maxPrice: 50, categoryIds: [45] });
  f.render();
  assert.equal(f.requests.length, 2, 'Equivalent filters must not refetch');
});

test('pagination, price zero, language and URL navigation produce the correct requests', async () => {
  const f = catalogFixture();
  f.render();
  f.requests[0].resolve(response(1));
  await settle();
  f.render().onPageChange(2);
  f.render();
  assert.equal(f.requests[1].filters.page, 2);
  f.render().onFilterChange({ categoryIds: [44], minPrice: 0, maxPrice: 0 });
  f.render();
  assert.equal(f.requests[2].filters.page, 1);
  assert.equal(JSON.stringify(f.requests[2].filters.price_range), '[0,0]');
  f.render('[46]', 'en');
  assert.equal(f.requests[2].options.signal.aborted, true);
  assert.equal(JSON.stringify(f.requests[3].filters.categories), '[46]');
  assert.equal(f.requests[3].filters.page, 1);
  assert.equal(f.requests[3].options.language, 'en');
});

test('desktop and mobile consume shared options without fetching hidden filter data', async () => {
  const calls = [];
  const api = Object.fromEntries(['getCategories', 'getColors', 'getSizes', 'getBrands'].map((name) =>
    [name, async () => { calls.push(name); return []; }]));
  const parent = hookRuntime();
  const parentModule = loadModule('src/hooks/useProductFilterOptions.ts', { react: parent.react, '@/services/api': api });
  parent.render(() => {
    parentModule.useProductFilterOptions(true, 'ar');
    parentModule.useProductFilterOptions(true, 'ar');
  });
  for (let i = 0; i < 2; i++) {
    const child = hookRuntime();
    const module = loadModule('src/hooks/useProductFilterOptions.ts', { react: child.react, '@/services/api': api });
    child.render(() => module.useProductFilterOptions(false, 'ar'));
  }
  await settle();
  assert.equal(calls.length, 4);
  assert.equal(new Set(calls).size, 4);
});

test('API forwards the actual AbortSignal and requested language to fetch', async () => {
  let request;
  const controller = new AbortController();
  const api = loadModule('src/services/api.ts', {}, {
    localStorage: { getItem: () => null }, window: {},
    fetch: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ result: true, errNum: 200, data: response(1) }) };
    },
  });
  await api.getAllProducts({ categories: [44] }, { signal: controller.signal, language: 'en' });
  assert.equal(request.options.signal, controller.signal);
  assert.equal(request.options.headers['Accept-Language'], 'en');
  assert.match(request.url, /categories=\[44\]/);
});
