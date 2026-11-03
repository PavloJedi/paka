import { describe, expect, test } from 'vitest'
import { DisplayedResults } from '../src/services/displayedResults'
import { memoryStore } from '../src/services/storage'

describe('DisplayedResults', () => {
  test('appends batches in order and keeps duplicates', () => {
    const store = memoryStore()
    const display = new DisplayedResults('number.display', store)
    display.append(['2', '1', '2'])
    display.append(['1'])
    display.append([])
    expect(display.values).toEqual(['2', '1', '2', '1'])
    expect(new DisplayedResults('number.display', store).values).toEqual(display.values)
  })

  test('prepends batches in order and keeps older saved entries', () => {
    const store = memoryStore()
    const display = new DisplayedResults('number.display', store)
    display.append(['old first', 'old second'])
    display.prepend(['new first', 'new second'])
    display.prepend(['newest', 'newest'])
    const expected = ['newest', 'newest', 'new first', 'new second', 'old first', 'old second']
    expect(display.values).toEqual(expected)
    expect(new DisplayedResults('number.display', store).values).toEqual(expected)
  })

  test('modes stay independent and clear only their own display', () => {
    const store = memoryStore()
    const number = new DisplayedResults('number.display', store)
    const list = new DisplayedResults('list.display', store)
    const yesNo = new DisplayedResults('yesno.display', store)
    number.append(['7'])
    list.append(['Original item text'])
    yesNo.append(['YES', 'NO'])
    number.clear()
    expect(number.values).toEqual([])
    expect(store.getItem('number.display')).toBeNull()
    expect(new DisplayedResults('number.display', store).values).toEqual([])
    expect(new DisplayedResults('list.display', store).values).toEqual(['Original item text'])
    expect(new DisplayedResults('yesno.display', store).values).toEqual(['YES', 'NO'])
  })

  test('retains every entry across reload', () => {
    const store = memoryStore()
    const display = new DisplayedResults('list.display', store)
    const entries = Array.from({ length: 150 }, (_, index) => `Item ${index}`)
    display.append(entries)
    expect(new DisplayedResults('list.display', store).values).toEqual(entries)
  })

  test('corrupt saved data starts empty and can be replaced', () => {
    const store = memoryStore()
    store.setItem('yesno.display', 'invalid json')
    const display = new DisplayedResults('yesno.display', store)
    expect(display.values).toEqual([])
    display.append(['YES'])
    expect(new DisplayedResults('yesno.display', store).values).toEqual(['YES'])
  })

  test('throwing storage is tolerated', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    const display = new DisplayedResults('number.display', broken)
    display.append(['1'])
    display.clear()
    expect(display.values).toEqual([])
  })
})
