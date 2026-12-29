/**
 * Reads and writes the shared menu document in S3.
 *
 * The whole "backend" is a single public JSON object that browsers sign
 * requests for with unauthenticated Cognito credentials. That has real
 * consequences the callers need to know about, so failures are returned as
 * values rather than thrown, and everything read back is re-validated by
 * `parseMenu` before the UI sees it.
 */
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { CognitoIdentityClient } from '@aws-sdk/client-cognito-identity'
import { fromCognitoIdentityPool } from '@aws-sdk/credential-provider-cognito-identity'
import config from './config'
import { Menu, createEmptyMenu, parseMenu } from '../domain/menu'

export type Result<T> =
  | { ok: true, value: T }
  | { ok: false, error: Error }

const ok = <T>(value: T): Result<T> => ({ ok: true, value })
const fail = (error: unknown): Result<never> => ({
  ok: false,
  error: error instanceof Error ? error : new Error(String(error)),
})

export const { bucketName } = config

/** There is exactly one event for now; this is the seam where more would go. */
export const eventKey = 'meal.json'
export const menuKey = `meals/${eventKey}`

/**
 * Built on first use rather than at import time, so that merely importing this
 * module (in a test, or before config is validated) can't throw.
 */
let client: S3Client | null = null

const getClient = (): S3Client => {
  if (!client) {
    const { region, identityPoolId } = config
    client = new S3Client({
      region,
      credentials: fromCognitoIdentityPool({
        client: new CognitoIdentityClient({ region }),
        identityPoolId,
      }),
    })
  }
  return client
}

const isMissingKey = (error: unknown): boolean => {
  const { name, $metadata: metadata } = (error ?? {}) as { name?: string, $metadata?: { httpStatusCode?: number } }
  return name === 'NoSuchKey' || name === 'NotFound' || metadata?.httpStatusCode === 404
}

/**
 * Drains a `GetObject` body to a string.
 *
 * The previous implementation decoded each chunk independently, which corrupts
 * any multi-byte character unlucky enough to straddle a chunk boundary — and
 * this app is full of accented names and emoji. `{ stream: true }` makes the
 * decoder carry the partial sequence across reads.
 */
export const readStream = async (stream: ReadableStream<Uint8Array>): Promise<string> => {
  const decoder = new TextDecoder('utf-8')
  const reader = stream.getReader()
  let text = ''
  try {
    for (;;) {
      // Chunks must be decoded in order, so the sequential awaits are the point.
      // eslint-disable-next-line no-await-in-loop
      const { done, value } = await reader.read()
      if (done) break
      if (value) text += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
  return text + decoder.decode()
}

const bodyToText = async (body: unknown): Promise<string> => {
  if (typeof body === 'string') return body
  if (typeof Blob !== 'undefined' && body instanceof Blob) return body.text()
  if (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream) return readStream(body)
  throw new TypeError(`Unsupported response body of type ${typeof body}`)
}

/**
 * Loads the menu. A menu that has never been saved is an empty menu, not an
 * error — otherwise a brand new bucket looks broken.
 */
export const loadMenu = async (): Promise<Result<Menu>> => {
  if (config.problems.length > 0) {
    return fail(new Error(`Misconfigured: ${config.problems.join(', ')}`))
  }
  try {
    const response = await getClient().send(new GetObjectCommand({ Key: menuKey, Bucket: bucketName }))
    if (!response.Body) return ok(createEmptyMenu())
    const text = await bodyToText(response.Body)
    if (!text.trim()) return ok(createEmptyMenu())
    return ok(parseMenu(JSON.parse(text)))
  } catch (error) {
    if (isMissingKey(error)) return ok(createEmptyMenu())
    return fail(error)
  }
}

/**
 * Overwrites the menu.
 *
 * Last write wins: S3 has no compare-and-swap here, so two people saving at the
 * same moment will lose one of the two edits. Acceptable for a dinner party of
 * friends, documented in the README, and the reason the UI reloads on failure.
 */
export const saveMenu = async (menu: Menu): Promise<Result<Menu>> => {
  if (config.problems.length > 0) {
    return fail(new Error(`Misconfigured: ${config.problems.join(', ')}`))
  }
  try {
    await getClient().send(new PutObjectCommand({
      Body: JSON.stringify(menu),
      Key: menuKey,
      Bucket: bucketName,
      ContentType: 'application/json',
      // The menu changes as guests sign up; a cached copy is a stale menu.
      CacheControl: 'no-cache',
      ACL: 'public-read',
    }))
    return ok(menu)
  } catch (error) {
    return fail(error)
  }
}
