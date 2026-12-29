/**
 * 记录抽屉表单原语（D10、D36）：统一的字段输入、分段状态选择、键值对参数/指标表与材料列表编辑。
 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { MaterialRef, ResearchEntry } from '@dsh-scholar-board/contracts'
import { dueToInput, inputToDue, uid } from './types'

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  maxLength,
  type = 'text',
  fieldAttr,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  maxLength?: number
  type?: 'text' | 'url' | 'number' | 'date'
  fieldAttr?: string
}): ReactNode {
  return (
    <label className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <input
        className="dsh-scholar-board__drawer-input"
        type={type}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        data-field={fieldAttr}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  rows = 3,
  hint,
  fieldAttr,
  maxLength,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  rows?: number
  hint?: string
  fieldAttr?: string
  maxLength?: number
}): ReactNode {
  return (
    <label className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <textarea
        className="dsh-scholar-board__drawer-textarea"
        data-field={fieldAttr}
        maxLength={maxLength}
        rows={rows}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? <span className="dsh-scholar-board__drawer-hint">{hint}</span> : null}
    </label>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  disabled,
  zh,
}: {
  label: string
  value: string
  options: readonly { value: string, zh: string, en: string }[]
  onChange: (value: string) => void
  disabled?: boolean
  zh: boolean
}): ReactNode {
  return (
    <label className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <select
        className="dsh-scholar-board__drawer-select"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {zh ? option.zh : option.en}
          </option>
        ))}
      </select>
    </label>
  )
}

export function DateField({
  label,
  due,
  onChange,
  disabled,
}: {
  label: string
  due: unknown
  onChange: (value: ReturnType<typeof inputToDue>) => void
  disabled?: boolean
}): ReactNode {
  return (
    <label className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <input
        className="dsh-scholar-board__drawer-input"
        type="date"
        value={dueToInput(due)}
        disabled={disabled}
        onChange={(event) => onChange(inputToDue(event.target.value))}
      />
    </label>
  )
}

export function PillSelector({
  label,
  value,
  options,
  onChange,
  disabled,
  zh,
}: {
  label: string
  value: string
  options: readonly { value: string, zh: string, en: string }[]
  onChange: (value: string) => void
  disabled?: boolean
  zh: boolean
}): ReactNode {
  return (
    <div className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <div className="dsh-scholar-board__drawer-pills" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            className="dsh-scholar-board__drawer-pill"
            disabled={disabled}
            onClick={() => onChange(option.value)}
          >
            {zh ? option.zh : option.en}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 参数或指标键值对列表编辑器（运行记录与研究记录共用）。 */
export function KeyValueEditor({
  title,
  entries,
  onChange,
  disabled,
  zh,
  namePlaceholder,
  valuePlaceholder,
}: {
  title: string
  entries: ResearchEntry[]
  onChange: (next: ResearchEntry[]) => void
  disabled?: boolean
  zh: boolean
  namePlaceholder?: string
  valuePlaceholder?: string
}): ReactNode {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState('')

  const add = (): void => {
    const cleanName = name.trim()
    const cleanValue = value.trim()
    if (!cleanName || !cleanValue) return
    const next: ResearchEntry = {
      name: cleanName,
      value: cleanValue,
      ...(unit.trim() ? { unit: unit.trim() } : {}),
    }
    onChange([...entries, next])
    setName('')
    setValue('')
    setUnit('')
  }

  return (
    <section className="dsh-scholar-board__drawer-section">
      <h4 className="dsh-scholar-board__drawer-section-title">{title}</h4>
      {entries.length > 0 ? (
        <ul className="dsh-scholar-board__drawer-list">
          {entries.map((entry, index) => (
            <li key={`${entry.name}-${index}`} className="dsh-scholar-board__drawer-kv-row">
              <span className="dsh-scholar-board__drawer-kv-name">{entry.name}</span>
              <span className="dsh-scholar-board__drawer-kv-val">
                {entry.value}{entry.unit ? ` ${entry.unit}` : ''}
              </span>
              <button
                type="button"
                className="dsh-scholar-board__drawer-icon-btn"
                disabled={disabled}
                aria-label={zh ? '移除' : 'Remove'}
                onClick={() => onChange(entries.filter((_, i) => i !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="dsh-scholar-board__drawer-inline-add">
        <input
          className="dsh-scholar-board__drawer-input"
          value={name}
          disabled={disabled}
          placeholder={namePlaceholder ?? (zh ? '名称（如 SNR / Loss）' : 'Name')}
          onChange={(event) => setName(event.target.value)}
        />
        <input
          className="dsh-scholar-board__drawer-input"
          value={value}
          disabled={disabled}
          placeholder={valuePlaceholder ?? (zh ? '数值' : 'Value')}
          onChange={(event) => setValue(event.target.value)}
        />
        <input
          className="dsh-scholar-board__drawer-input dsh-scholar-board__drawer-input--unit"
          value={unit}
          disabled={disabled}
          placeholder={zh ? '单位' : 'Unit'}
          onChange={(event) => setUnit(event.target.value)}
        />
        <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled || !name.trim() || !value.trim()} onClick={add}>
          {zh ? '添加' : 'Add'}
        </button>
      </div>
    </section>
  )
}

/** 网页链接与本地路径材料编辑器（本地路径只记文本不打开）。 */
export function MaterialsEditor({
  materials,
  onChange,
  disabled,
  zh,
  title,
}: {
  materials: MaterialRef[]
  onChange: (next: MaterialRef[]) => void
  disabled?: boolean
  zh: boolean
  title?: string
}): ReactNode {
  const [kind, setKind] = useState<'web' | 'local'>('web')
  const [target, setTarget] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const add = (): void => {
    const cleanTarget = target.trim()
    const cleanLabel = label.trim()
    if (!cleanLabel) {
      setError(zh ? '请填写材料说明。' : 'Enter a title for the material.')
      return
    }
    if (kind === 'web') {
      if (!/^https?:\/\/\S+$/i.test(cleanTarget)) {
        setError(zh ? '网页材料需要完整的 http/https 地址。' : 'Web materials require a complete http/https URL.')
        return
      }
      onChange([...materials, { id: uid('mat'), kind: 'web', url: cleanTarget, title: cleanLabel }])
    } else {
      if (!cleanTarget || /^https?:\/\//i.test(cleanTarget)) {
        setError(zh ? '请填写本地路径而非网页地址。' : 'Enter a local path instead of a web URL.')
        return
      }
      onChange([...materials, { id: uid('mat'), kind: 'local', path: cleanTarget, title: cleanLabel }])
    }
    setTarget('')
    setLabel('')
    setError('')
  }

  return (
    <section className="dsh-scholar-board__drawer-section">
      <h4 className="dsh-scholar-board__drawer-section-title">{title ?? (zh ? '相关材料' : 'Materials')}</h4>
      {materials.length > 0 ? (
        <ul className="dsh-scholar-board__drawer-list">
          {materials.map((item) => (
            <li key={item.id} className="dsh-scholar-board__drawer-mat-row">
              <div className="dsh-scholar-board__drawer-mat-main">
                <span className="dsh-scholar-board__drawer-mat-title">{item.title}</span>
                {item.kind === 'local' ? (
                  <code className="dsh-scholar-board__drawer-mat-path">{item.path}</code>
                ) : (
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="dsh-scholar-board__drawer-link">
                    {item.url}
                  </a>
                )}
              </div>
              <button
                type="button"
                className="dsh-scholar-board__drawer-icon-btn"
                disabled={disabled}
                aria-label={zh ? '移除' : 'Remove'}
                onClick={() => onChange(materials.filter((m) => m.id !== item.id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="dsh-scholar-board__drawer-mat-add">
        <select
          className="dsh-scholar-board__drawer-select dsh-scholar-board__drawer-select--compact"
          value={kind}
          disabled={disabled}
          onChange={(event) => setKind(event.target.value === 'local' ? 'local' : 'web')}
        >
          <option value="web">{zh ? '网页' : 'Web'}</option>
          <option value="local">{zh ? '本地路径' : 'Local'}</option>
        </select>
        <input
          className="dsh-scholar-board__drawer-input"
          value={label}
          disabled={disabled}
          placeholder={zh ? '说明' : 'Title'}
          onChange={(event) => setLabel(event.target.value)}
        />
        <input
          className="dsh-scholar-board__drawer-input"
          value={target}
          disabled={disabled}
          placeholder={kind === 'web' ? 'https://…' : '/papers/…'}
          onChange={(event) => setTarget(event.target.value)}
        />
        <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled} onClick={add}>
          {zh ? '添加' : 'Add'}
        </button>
      </div>
      {error ? <p className="dsh-scholar-board__drawer-error" role="status">{error}</p> : null}
    </section>
  )
}
