/**
 * Build-time configuration.
 *
 * Create React App inlines `process.env.REACT_APP_*` by literal text
 * substitution, so every variable has to be spelled out here — a computed
 * lookup like `process.env[name]` compiles to `undefined` in a production
 * build. Reading them all in one place keeps that footgun in one file.
 */

/** Where the bucket and its CloudFront distribution live (see infra/main.tf). */
const DEFAULT_REGION = 'us-east-2'

/** The site is served from the bucket named after its domain. */
const DEFAULT_BUCKET = 'feast.coreyeatsrice.com'

export interface Config {
  region: string
  bucketName: string
  identityPoolId: string
  /** Human-readable reasons the app cannot talk to S3, empty when usable. */
  problems: string[]
}

const readConfig = (): Config => {
  const region = process.env.REACT_APP_REGION || DEFAULT_REGION
  const bucketName = process.env.REACT_APP_FEAST_DOMAIN || DEFAULT_BUCKET
  const identityPoolId = process.env.REACT_APP_IDENTITY_POOL_ID || ''

  const problems: string[] = []
  if (!identityPoolId) problems.push('REACT_APP_IDENTITY_POOL_ID is not set')

  return {
    region, bucketName, identityPoolId, problems,
  }
}

const config = readConfig()

export default config
