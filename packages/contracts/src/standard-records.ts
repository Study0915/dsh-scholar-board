import type { MaterialRef, RecordBase, RecordRef } from './records'

/** 需求和交付物的 id 只在所属项目中有意义，备份只重映射外层记录 id。 */
export interface StandardSection {
  id: string
  location: string
  understanding?: string
  design?: string
  question?: string
  projectId?: string
  requirementId?: string
  deliverableId?: string
  researchId?: string
  runId?: string
}

/** CR 单独记录，不能据此推断对应版本已采纳。 */
export interface StandardChange {
  id: string
  number: string
  summary?: string
  impact?: string
  url?: string
}

/** 每版一条，核查日期由人填写。 */
export interface StandardRecord extends RecordBase {
  kind: 'standard'
  title: string
  organization: string
  number: string
  release?: string
  version: string
  publishedAt?: string
  url?: string
  checkedAt?: string
  previousId?: string
  sections?: StandardSection[]
  changes?: StandardChange[]
  related?: RecordRef[]
  materials?: MaterialRef[]
}
