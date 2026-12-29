import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ProjectRecord, StandardRecord } from '@dsh-scholar-board/contracts'
import { StandardView } from '../src/record-drawer/standard-view'
import { ProjectRequirements } from '../src/record-drawer/project-requirements'
import { buildWritePayload, defaultDraftFor, newStandardVersion, recordCaption } from '../src/record-drawer/types'

const fields = {
  schemaVersion: 1, revision: 2, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-02T00:00:00Z', archived: false,
}
const project: ProjectRecord = {
  ...fields, kind: 'project', title: '测试项目', id: 'test-project',
  requirements: [{ id: 'r1', no: 'A2', title: '采样周期', version: 'v1', status: 'confirmed' }],
  deliverables: [{ id: 'd1', name: '采样报告', version: 'v2', status: 'draft' }],
}
const previous: StandardRecord = {
  ...fields, kind: 'standard', id: 'spec-old', organization: '示例组织', number: 'TS 006', title: '采样规则',
  version: '18.1', release: '18', checkedAt: '2026-10-02', url: 'https://example.org/spec',
  sections: [{ id: 'sec', location: '第 1 节', projectId: project.id, requirementId: 'r1', deliverableId: 'd1' }],
  changes: [{ id: 'cr', number: 'CR 01', summary: '变更采样周期' }],
}

describe('标准阅读抽屉', () => {
  it('保存新版时只沿用身份、标题、Release 和前版引用', () => {
    const draft = defaultDraftFor('standard', newStandardVersion(previous))
    expect(buildWritePayload({ ...draft, version: '18.2' }, 'create')).toEqual({
      kind: 'standard', organization: previous.organization, title: previous.title,
      number: previous.number, release: '18', version: '18.2', previousId: previous.id,
    })
    expect(recordCaption(previous)).toBe('示例组织 TS 006 · Rel. 18 · v18.1 · 采样规则')
    expect(recordCaption({ ...previous, release: 'Rel-19', version: 'v19.0' })).toContain('Rel-19 · v19.0')
  })

  it('明确清除核查日期和条款，同时保留变更请求及既有记录的修订状态', () => {
    const payload = buildWritePayload({ ...previous, checkedAt: '', sections: [] }, 'update', previous)
    expect(payload).toMatchObject({ checkedAt: null, sections: [], changes: previous.changes })
    expect(payload).not.toHaveProperty('revision')
    expect(previous.checkedAt).toBe('2026-10-02')
  })

  it('详情把需求和交付物放在对应条款下，来源缺失时不显示内部 ID', () => {
    const view = (outgoing: ProjectRecord[]) => renderToStaticMarkup(createElement(StandardView, {
      record: previous, outgoing, onNavigate: () => {}, zh: true,
    }))
    const html = view([project])
    expect(html).toContain('A2 · 采样周期 · v1')
    expect(html).toContain('采样报告 · v2')
    expect(html).toContain('变更采样周期')
    expect(html).toContain('核查于 2026-10-02')
    expect(view([])).toContain('来源缺失')
    expect(view([])).not.toContain(project.id)
  })

  it('项目已有需求保留旧编号和版本，新增需求仍可录入', () => {
    const html = renderToStaticMarkup(createElement(ProjectRequirements, {
      draft: { requirements: [...project.requirements!, { id: 'r2', title: '', version: 'v2', status: 'pending' }] },
      savedRecord: project, patch: () => {}, disabled: false, zh: true,
    }))
    expect(html).toContain('A2 · 采样周期 · v1')
    expect(html.match(/data-field="requirement-title"/g)).toHaveLength(1)
    expect(html).toContain('value="v2"')
  })
})
