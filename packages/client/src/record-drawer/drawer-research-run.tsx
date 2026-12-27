/**
 * 实验运行、研究记录与研究课题抽屉表单（D36）：覆盖参数、指标、代码版本、结论依据与待解问题。
 */
import type { ReactNode } from 'react'
import type { MaterialRef, ResearchEntry, RunCode, TopicQuestion } from '@dsh-scholar-board/contracts'
import { KeyValueEditor, MaterialsEditor, PillSelector, SelectField, TextAreaField, TextField } from './drawer-fields'
import type { EditorSectionProps } from './types'
import { RESEARCH_METHODS, RUN_STATUSES, uid } from './types'

const TOPIC_Q_STATUS = [
  { value: 'open', zh: '待解', en: 'Open' },
  { value: 'investigating', zh: '调查中', en: 'Investigating' },
  { value: 'resolved', zh: '已解决', en: 'Resolved' },
] as const

export function RunEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const code = (draft.code && typeof draft.code === 'object' ? draft.code : {}) as RunCode
  const config = Array.isArray(draft.config) ? (draft.config as ResearchEntry[]) : []
  const metrics = Array.isArray(draft.metrics) ? (draft.metrics as ResearchEntry[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  const patchCode = (changes: Partial<RunCode>): void => {
    const next = { ...code, ...changes }
    patch({ code: (next.repository?.trim() || next.commit?.trim()) ? next : undefined })
  }

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('运行标题', 'Run title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />

      <PillSelector
        label={t('运行状态', 'Status')}
        value={String(draft.status ?? 'planned')}
        options={RUN_STATUSES}
        disabled={disabled}
        zh={zh}
        onChange={(value) => patch({ status: value })}
      />

      <KeyValueEditor
        title={t('核心指标（Metrics）', 'Metrics')}
        entries={metrics}
        onChange={(next) => patch({ metrics: next })}
        disabled={disabled}
        zh={zh}
        namePlaceholder={t('指标（如 BER / Top-1 / PSNR）', 'Metric (BER / Acc / PSNR)')}
        valuePlaceholder={t('数值', 'Value')}
      />

      <details>
        <summary>{t('复现设置 · 环境、版本与配置', 'Reproducibility · environment, version & configuration')}</summary>
        <div className="dsh-scholar-board__drawer-form">
          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label={t('运行环境', 'Environment')}
              value={String(draft.environment ?? '')}
              disabled={disabled}
              placeholder="CUDA 12.4 / MATLAB R2025a"
              onChange={(value) => patch({ environment: value })}
            />
            <TextField
              label={t('随机种子', 'Seed')}
              value={String(draft.seed ?? '')}
              disabled={disabled}
              placeholder="42"
              onChange={(value) => patch({ seed: value })}
            />
          </div>

          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label={t('代码仓库', 'Code repository')}
              value={code.repository ?? ''}
              disabled={disabled}
              onChange={(value) => patchCode({ repository: value })}
            />
            <TextField
              label={t('Commit / 版本', 'Commit')}
              value={code.commit ?? ''}
              disabled={disabled}
              onChange={(value) => patchCode({ commit: value })}
            />
          </div>

          <TextField
            label={t('评估集合', 'Evaluation split')}
            value={String(draft.evaluation ?? '')}
            disabled={disabled}
            onChange={(value) => patch({ evaluation: value })}
          />

          <KeyValueEditor
            title={t('关键配置（Config）', 'Config')}
            entries={config}
            onChange={(next) => patch({ config: next })}
            disabled={disabled}
            zh={zh}
            namePlaceholder={t('参数名（如 SNR / lr / batch）', 'Param (SNR / lr / batch)')}
            valuePlaceholder={t('取值', 'Value')}
          />

        </div>
      </details>
      {draft.status === 'failed' ? (
        <TextAreaField
          label={t('失败原因', 'Failure reason')}
          value={String(draft.failure ?? '')}
          disabled={disabled}
          rows={2}
          onChange={(value) => patch({ failure: value })}
        />
      ) : null}

      <TextAreaField
        label={t('运行备注与观察', 'Notes & observations')}
        value={String(draft.note ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ note: value })}
      />

      <MaterialsEditor
        materials={materials}
        onChange={(next) => patch({ materials: next })}
        disabled={disabled}
        zh={zh}
      />
    </div>
  )
}

export function ResearchEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const parameters = Array.isArray(draft.parameters) ? (draft.parameters as ResearchEntry[]) : []
  const metrics = Array.isArray(draft.metrics) ? (draft.metrics as ResearchEntry[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('标题', 'Title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />

      <PillSelector
        label={t('研究做法', 'Method')}
        value={String(draft.method ?? 'experiment')}
        options={RESEARCH_METHODS}
        disabled={disabled}
        zh={zh}
        onChange={(value) => patch({ method: value })}
      />

      <TextAreaField
        label={t('研究问题', 'Research question')}
        value={String(draft.question ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ question: value })}
      />

      <TextAreaField
        label={t('实验假设与目的', 'Hypothesis & purpose')}
        value={String(draft.hypothesis ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ hypothesis: value })}
      />

      <TextAreaField
        label={t('步骤与方案', 'Steps')}
        value={String(draft.steps ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ steps: value })}
      />

      <KeyValueEditor
        title={t('参数', 'Parameters')}
        entries={parameters}
        onChange={(next) => patch({ parameters: next })}
        disabled={disabled}
        zh={zh}
      />

      <KeyValueEditor
        title={t('结果指标', 'Metrics')}
        entries={metrics}
        onChange={(next) => patch({ metrics: next })}
        disabled={disabled}
        zh={zh}
      />

      <TextAreaField
        label={t('当前结论', 'Conclusion')}
        value={String(draft.conclusion ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ conclusion: value })}
      />

      <div className="dsh-scholar-board__drawer-row-2">
        <TextField
          label={t('结论依据', 'Basis')}
          value={String(draft.conclusionBasis ?? '')}
          disabled={disabled}
          onChange={(value) => patch({ conclusionBasis: value })}
        />
        <TextField
          label={t('适用范围', 'Scope')}
          value={String(draft.conclusionScope ?? '')}
          disabled={disabled}
          onChange={(value) => patch({ conclusionScope: value })}
        />
      </div>

      <MaterialsEditor
        materials={materials}
        onChange={(next) => patch({ materials: next })}
        disabled={disabled}
        zh={zh}
      />
    </div>
  )
}

export function TopicEditor({ draft, patch, zh, disabled, recordId, onCreateAction }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const questions = Array.isArray(draft.questions) ? (draft.questions as TopicQuestion[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  const addQuestion = (): void => {
    patch({ questions: [...questions, { id: uid('tq'), text: '', status: 'open' }] })
  }

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('课题名称', 'Topic title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <TextAreaField
        label={t('核心研究问题', 'Core question')}
        value={String(draft.question ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ question: value })}
      />
      <TextAreaField
        label={t('目标与假设', 'Goal & hypothesis')}
        value={String(draft.goal ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ goal: value })}
      />
      <TextAreaField
        label={t('当前判断', 'Current judgment')}
        value={String(draft.judgment ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ judgment: value })}
      />
      <TextField
        label={t('下一步', 'Next step')}
        value={String(draft.nextStep ?? '')}
        disabled={disabled}
        onChange={(value) => patch({ nextStep: value })}
      />

      <section className="dsh-scholar-board__drawer-section">
        <div className="dsh-scholar-board__drawer-subcard-head">
          <h4 className="dsh-scholar-board__drawer-section-title">{t('待解问题', 'Open questions')}</h4>
          <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled} onClick={addQuestion}>
            {t('新增问题', 'Add question')}
          </button>
        </div>
        {questions.map((item) => (
          <div key={item.id} className="dsh-scholar-board__drawer-subcard">
            <TextField
              label={t('问题内容', 'Question')}
              value={item.text}
              disabled={disabled}
              onChange={(value) => patch({ questions: questions.map((q) => (q.id === item.id ? { ...q, text: value } : q)) })}
            />
            <div className="dsh-scholar-board__drawer-subcard-head">
              <SelectField
                label={t('状态', 'Status')}
                value={item.status}
                options={TOPIC_Q_STATUS}
                disabled={disabled}
                zh={zh}
                onChange={(value) => patch({ questions: questions.map((q) => (q.id === item.id ? { ...q, status: value as TopicQuestion['status'] } : q)) })}
              />
              {onCreateAction && recordId && !item.actionId && item.text.trim() !== '' ? (
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-btn"
                  disabled={disabled}
                  onClick={() => {
                    void onCreateAction(item.text.trim().slice(0, 120), item.id).then((actionId) => {
                      if (actionId) patch({ questions: questions.map((q) => (q.id === item.id ? { ...q, actionId } : q)) })
                    })
                  }}
                >
                  {t('转行动项', 'To action')}
                </button>
              ) : null}
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ questions: questions.filter((q) => q.id !== item.id) })}
              >
                {t('移除', 'Remove')}
              </button>
            </div>
          </div>
        ))}
      </section>

      <MaterialsEditor
        materials={materials}
        onChange={(next) => patch({ materials: next })}
        disabled={disabled}
        zh={zh}
      />
    </div>
  )
}
