/**
 * Hidden Job Market Collectors Barrel
 * Note: These collectors are server-side / CLI runners and must not be bundled in the browser UI.
 */

import * as careersDiff from './careersDiff.js'
import * as githubSignals from './githubSignals.js'
import * as hnHiring from './hnHiring.js'
import * as newsRss from './newsRss.js'
import * as fundingBridge from './fundingBridge.js'
import * as atsSources from './atsSources.js'
import * as collectorUtils from './collectorUtils.js'

export {
  careersDiff,
  githubSignals,
  hnHiring,
  newsRss,
  fundingBridge,
  atsSources,
  collectorUtils,
}

export default {
  careersDiff,
  githubSignals,
  hnHiring,
  newsRss,
  fundingBridge,
  atsSources,
  collectorUtils,
}
