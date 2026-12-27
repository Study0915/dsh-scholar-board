import type { ReactNode } from 'react'
import { useLayoutEffect, useState } from 'react'

interface PageProps {
  labels: Array<[string, string]>
  initial?: string
  onSelect: (id: string) => void
  children: ReactNode[]
}

/** 子页共用抽屉的同一份草稿，切页不写记录。 */
export function EditorPages({ labels, initial, onSelect, children }: PageProps): ReactNode {
  const [index, select] = useState(() => Math.max(0, labels.findIndex(([key]) => key === initial)))
  const id = labels[index]?.[0]
  useLayoutEffect(() => {
    if (id !== undefined) onSelect(id)
  }, [id, onSelect])
  return (
    <>
      <div className="dsh-scholar-board__editor-pages">
        {labels.map(([id, label], i) => (
          <button key={id} type="button" className="dsh-scholar-board__drawer-btn" data-editor-page={id}
            aria-pressed={index === i} onClick={() => select(i)}>{label}</button>
        ))}
      </div>
      {children.map((child, i) => <div key={labels[i]?.[0]} hidden={i !== index}>{child}</div>)}
    </>
  )
}
