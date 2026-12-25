/**
 * 记录抽屉打开契约测试：覆盖向后兼容 `{ kind, id }`、`mode: 'view' | 'edit' | 'create'`、
 * 可选 `tab` / `prefill` 以及非法入参拒绝。
 */
import { describe, expect, it } from 'vitest'
import { parseRecordOpenRequest } from '../src/record-open'

describe('parseRecordOpenRequest', () => {
  it('兼容旧的 { kind, id } 调用并默认 view 模式', () => {
    expect(parseRecordOpenRequest({ kind: 'literature', id: 'rec-1' })).toEqual({
      kind: 'literature',
      id: 'rec-1',
      mode: 'view',
    })
  })

  it('支持 edit 模式与 tab 参数', () => {
    expect(parseRecordOpenRequest({ kind: 'manuscript', id: 'ms-1', mode: 'edit', tab: 'revisions' })).toEqual({
      kind: 'manuscript',
      id: 'ms-1',
      mode: 'edit',
      tab: 'revisions',
    })
  })

  it('支持 create 模式与 prefill 且禁止同时传 id', () => {
    expect(parseRecordOpenRequest({ kind: 'meeting', mode: 'create', prefill: { title: '周会' } })).toEqual({
      kind: 'meeting',
      mode: 'create',
      prefill: { title: '周会' },
    })
    expect(() => parseRecordOpenRequest({ kind: 'meeting', mode: 'create', id: 'bad' })).toThrow()
  })

  it('拒绝非法 kind、未知字段或缺少 id 的 view/edit 请求', () => {
    expect(() => parseRecordOpenRequest({ kind: 'unknown', id: '1' })).toThrow()
    expect(() => parseRecordOpenRequest({ kind: 'action', mode: 'edit' })).toThrow()
    expect(() => parseRecordOpenRequest({ kind: 'action', id: '1', extra: true })).toThrow()
  })
})
