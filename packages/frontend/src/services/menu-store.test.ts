import { readStream } from './menu-store'

/** Yields the given byte chunks as a ReadableStream, like S3 does. */
const streamOf = (chunks: Uint8Array[]): ReadableStream<Uint8Array> => new ReadableStream({
  start(controller) {
    chunks.forEach((chunk) => controller.enqueue(chunk))
    controller.close()
  },
})

describe('readStream', () => {
  it('reads a single chunk', async () => {
    await expect(readStream(streamOf([new TextEncoder().encode('{"guests":[]}')]))).resolves.toBe('{"guests":[]}')
  })

  it('reads an empty stream', async () => {
    await expect(readStream(streamOf([]))).resolves.toBe('')
  })

  it('decodes multi-byte characters split across chunk boundaries', async () => {
    // "Entrée 🙏" as UTF-8, cut mid-way through the é and mid-way through the
    // emoji. Decoding each chunk independently would produce replacement
    // characters here, which is what the previous implementation did.
    const bytes = new TextEncoder().encode('Entrée 🙏')
    const chunks = [bytes.slice(0, 5), bytes.slice(5, 9), bytes.slice(9)]
    await expect(readStream(streamOf(chunks))).resolves.toBe('Entrée 🙏')
  })
})
