import {
  actionLabel,
  blockFmt,
  grams,
  gweiFmt,
  intFmt,
  n,
  pkr,
  rpcDisplay,
  shortHash,
  when,
  whenFull,
} from '../lib/formatters'

describe('GoldPAS institutional formatters', () => {
  it('coerces backend Decimal strings and guards invalid inputs', () => {
    expect(n('1000.2500')).toBe(1000.25)
    expect(n(42)).toBe(42)
    expect(n(null)).toBe(0)
    expect(n('not-a-number')).toBe(0)
  })

  it('formats bullion weights in grams and PKR settlement amounts', () => {
    expect(grams('125.5')).toBe('125.50 g')
    expect(grams('10.1234')).toBe('10.1234 g')
    expect(pkr('285000')).toBe('Rs. 285,000')
  })

  it('formats block heights, integers, gas prices, and RPC URLs', () => {
    expect(intFmt(1450)).toBe('1,450')
    expect(blockFmt(18)).toBe('#18')
    expect(blockFmt(null)).toBe('—')
    expect(gweiFmt('1500000000')).toBe('1.50 Gwei')
    expect(rpcDisplay('http://127.0.0.1:8545/')).toBe('127.0.0.1:8545')
    expect(actionLabel('REGISTER_VERIFIED_BAR')).toBe('REGISTER VERIFIED BAR')
  })

  it('truncates long hex hashes cleanly and formats timestamps', () => {
    const hash = '0x88f1c9a04e2390b1772619d411ab42f09c3821c074a189e01928374655abcd12'
    expect(shortHash(hash)).toBe('0x88f1c9…abcd12')
    expect(shortHash('0x1234')).toBe('0x1234')
    expect(shortHash(null)).toBe('—')
    expect(when('2026-12-04T01:30:45Z')).toBe('2026-12-04 01:30')
    expect(whenFull('2026-12-04T01:30:45Z')).toBe('2026-12-04 01:30:45')
  })
})
