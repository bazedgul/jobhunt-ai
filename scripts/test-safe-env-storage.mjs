/**
 * Unit Test Suite for Universal safeEnv, safeStorage, and Cron Budget Guard
 */

import { safeEnv, safeStorage } from '../src/lib/ai/envHelper.js'
import { checkCronAiBudget } from '../src/lib/ai/budgetGuard.js'

function runEnvStorageTests() {
  console.log('=== RUNNING SAFE ENV & STORAGE TESTS ===\n')

  // 1. safeEnv tests in Node
  process.env.TEST_RAW_VAR = 'hello_raw'
  process.env.VITE_MY_KEY = 'my_vite_secret'
  process.env.STRIPPED_TARGET = 'stripped_val'

  console.assert(safeEnv('TEST_RAW_VAR') === 'hello_raw', 'safeEnv failed on direct key')
  console.assert(safeEnv('VITE_MY_KEY') === 'my_vite_secret', 'safeEnv failed on VITE_ key')
  console.assert(safeEnv('VITE_STRIPPED_TARGET') === 'stripped_val', 'safeEnv failed on fallback stripped key')
  console.assert(safeEnv('NON_EXISTENT_KEY_XYZ') === null, 'safeEnv should return null for non-existent key')
  console.assert(safeEnv(null) === null, 'safeEnv should return null for null')
  console.log('✓ safeEnv: Node & stripped key fallbacks passed')

  // 2. safeStorage tests in in-memory mode
  safeStorage.clear()
  safeStorage.setItem('test_k1', 'val_1')
  console.assert(safeStorage.getItem('test_k1') === 'val_1', 'safeStorage getItem failed')
  safeStorage.removeItem('test_k1')
  console.assert(safeStorage.getItem('test_k1') === null, 'safeStorage removeItem failed')
  console.log('✓ safeStorage: In-memory mode passed')

  // 3. safeStorage with browser-like mock
  const mockStorage = new Map()
  globalThis.localStorage = {
    getItem: (k) => mockStorage.get(k) || null,
    setItem: (k, v) => mockStorage.set(k, String(v)),
    removeItem: (k) => mockStorage.delete(k),
    clear: () => mockStorage.clear(),
  }

  safeStorage.setItem('browser_key', 'browser_val')
  console.assert(mockStorage.get('browser_key') === 'browser_val', 'safeStorage must write to localStorage when available')
  console.assert(safeStorage.getItem('browser_key') === 'browser_val', 'safeStorage must read from localStorage')
  console.log('✓ safeStorage: Browser-like mock passed')

  // 4. Cron Budget Guard tests
  console.log('\n--- Cron AI Budget Tests ---')
  // Case A: Normal usage within limits
  const res1 = checkCronAiBudget({ runUsage: 10, dailyUsage: 50, maxRunCap: 100, maxDayCap: 300 })
  console.assert(res1.allowed === true, 'Under budget should be allowed')
  console.log('✓ Case A: Normal usage allowed')

  // Case B: Hit per-run cap
  const res2 = checkCronAiBudget({ runUsage: 100, dailyUsage: 50, maxRunCap: 100, maxDayCap: 300 })
  console.assert(res2.allowed === false, 'Hit per-run cap must be disallowed')
  console.assert(res2.reason.includes('per-run AI budget cap reached'), 'Must include per-run cap message')
  console.log('✓ Case B: Per-run cap blocked correctly:', res2.reason)

  // Case C: Hit daily cumulative cap
  const res3 = checkCronAiBudget({ runUsage: 20, dailyUsage: 285, maxRunCap: 100, maxDayCap: 300 })
  console.assert(res3.allowed === false, 'Hit daily cap must be disallowed')
  console.assert(res3.reason.includes('per-day AI budget cap reached'), 'Must include per-day cap message')
  console.log('✓ Case C: Daily cap blocked correctly:', res3.reason)

  console.log('\n=== ALL SAFE ENV, STORAGE & CRON BUDGET TESTS PASSED! ===')
}

runEnvStorageTests()
