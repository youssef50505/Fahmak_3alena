import '@analogjs/vite-plugin-angular/setup-vitest';

import { afterEach, vi } from 'vitest';
import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';

// The Vitest setup shipped with @analogjs/vite-plugin-angular 2.x patches the
// test functions but does not initialise the Angular test environment itself,
// so every TestBed call failed with "Need to call TestBed.initTestEnvironment()".
// The guard keeps the initialisation to once per worker process.
const globalWithFlag = globalThis as typeof globalThis & { __angularTestBedReady?: boolean };

if (!globalWithFlag.__angularTestBedReady) {
  getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting(), {
    teardown: { destroyAfterEach: true },
  });
  globalWithFlag.__angularTestBedReady = true;
}

// jsdom does not implement matchMedia, which the responsive shell components read.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

// A few specs were written against Jasmine (jasmine.createSpyObj and the
// .and/.calls spy API); map them onto Vitest spies so they run unchanged.
const makeJasmineCompatibleSpy = () => {
  const fn = vi.fn() as unknown as Record<string, any>;
  fn['and'] = {
    returnValue: (value: unknown) => fn.mockReturnValue(value),
    returnValues: (...values: unknown[]) => values.forEach((value) => fn.mockReturnValueOnce(value)),
    callFake: (impl: (...args: unknown[]) => unknown) => fn.mockImplementation(impl),
    throwError: (error: unknown) => fn.mockImplementation(() => { throw error; }),
    resolveTo: (value: unknown) => fn.mockResolvedValue(value),
    rejectWith: (error: unknown) => fn.mockRejectedValue(error),
    stub: () => undefined,
  };
  fn['calls'] = {
    count: () => fn.mock.calls.length,
    argsFor: (index: number) => fn.mock.calls[index],
    mostRecent: () => ({ args: fn.mock.calls[fn.mock.calls.length - 1] ?? [] }),
    allArgs: () => fn.mock.calls,
    reset: () => fn.mockClear(),
  };
  return fn;
};

const globalWithJasmine = globalThis as typeof globalThis & { jasmine?: unknown };
if (!globalWithJasmine.jasmine) {
  globalWithJasmine.jasmine = {
    createSpyObj: (_name: string, methods: string[] = [], properties: Record<string, unknown> = {}) => {
      const spy: Record<string, unknown> = { ...properties };
      for (const method of methods) {
        spy[method] = makeJasmineCompatibleSpy();
      }
      return spy;
    },
    createSpy: () => makeJasmineCompatibleSpy(),
  };
}

// Jasmine exposes a global spyOn and the toBeTrue/toBeFalse matchers; provide
// both so the Jasmine-era specs keep their meaning under Vitest.
const globalWithHelpers = globalThis as typeof globalThis & { spyOn?: unknown };
if (!globalWithHelpers.spyOn) {
  globalWithHelpers.spyOn = (object: Record<string, any>, method: string) => vi.spyOn(object, method);
}

expect.extend({
  toBeTrue(received: unknown) {
    return { pass: received === true, message: () => `expected ${received} to be true` };
  },
  toBeFalse(received: unknown) {
    return { pass: received === false, message: () => `expected ${received} to be false` };
  },
});

// Reset the module between files, otherwise the next spec in the same worker
// fails with "Cannot configure the test module when the test module has
// already been instantiated".
afterEach(() => {
  getTestBed().resetTestingModule();
});
