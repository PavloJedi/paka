import { type RandomIndex, randomIndex } from './random'

export type YesNoResult = 'yes' | 'no'

export const yesNoCases: YesNoResult[] = ['yes', 'no']

export function generateYesNo(random: RandomIndex = randomIndex): YesNoResult {
  return yesNoCases[random(yesNoCases.length)]
}

export const yesNoText = (result: YesNoResult): string => (result === 'yes' ? 'YES' : 'NO')
