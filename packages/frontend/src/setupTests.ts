// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'
import { TextDecoder, TextEncoder } from 'util'

// The jsdom bundled with react-scripts 4 predates these web globals, which the
// browser and the AWS SDK both take for granted. Node has all three; borrow
// them so tests exercise the same code paths the browser will.
const globals = globalThis as unknown as Record<string, unknown>
if (!globals.TextEncoder) globals.TextEncoder = TextEncoder
if (!globals.TextDecoder) globals.TextDecoder = TextDecoder
if (!globals.ReadableStream) {
  try {
    // `stream/web` arrived in Node 16.5 and is absent from the @types/node this
    // workspace resolves to, so it is required rather than imported. A Node old
    // enough to lack it should fail the one test that needs streams, not every
    // suite in the run.
    // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
    globals.ReadableStream = require('stream/web').ReadableStream
  } catch {
    // Left undefined; see engines in package.json.
  }
}
