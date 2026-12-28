/**
 * 组件库整窗（D17、D8）：按来源分组的实时缩略画面，按住一格拖到看板，轻点加在末尾。
 *
 * 缩略画面与网格本身住在 `widget-grid.tsx`，卡片设置弹窗的换槽也用同一份；这里只剩导入导出、
 * 头部与关闭。面板从底部上拉，关着时由 `open` 停在虚化下沉的关态（D10）。
 */
import { useContext, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { MarketListing, MarketSectionSnapshot, WidgetLibraryEntry, WidgetSummary } from '@dsh-scholar-board/contracts'
import { TASK_GROUPS, libraryImportPath, libraryMarketInstallPath } from '@dsh-scholar-board/contracts'
import { isChinese, t } from './copy'
import { TaskIcon, taskStyle } from './task-card'
import { BoardError, failureOf } from './snapshot'
import type { FrameHost } from './frame-host'
import type { ShellTheme } from './theme'
import { RecordsExchange } from './records-exchange'
import { toolFor, toolMatches } from './tool-catalog'
import { ToolNavigation } from './task-navigation'
import { ToolShelf } from './tool-shelf'
import { WidgetGrid } from './widget-grid'

/** 组件库整窗要画的东西。 */
export interface LibraryPanelProps {
  /** 组件库的全部类型，含读不出来的那些（D17）。 */
  entries: readonly WidgetLibraryEntry[]
  /** 卡片要用的组件元信息：缩略画面按它找组件的哈希与文案。 */
  widgets: Readonly<Record<string, WidgetSummary>>
  /** 市场区：快照里的提供方节；省略时按没有提供方算。 */
  market?: readonly MarketSectionSnapshot[]
  /** 当前主题，缩略画面与看板上的卡片用同一份（D10）。 */
  theme: ShellTheme
  /** 整页唯一的握手中心（D3）。 */
  frames: FrameHost
  /** 正在加卡片或整理：整张网格暂时不可操作。 */
  busy: boolean
  /** 面板是否停在打开态；关态仍留在页面上走完退场过渡。 */
  open: boolean
  /** 轻点或键盘确认：加在末尾。 */
  onAdd: (id: string) => void
  /** 按住一格：交给看板的拖放逻辑。 */
  onBeginDrag: (entry: WidgetLibraryEntry, event: ReactPointerEvent<HTMLElement>) => void
  /** 关掉面板。 */
  onClose: () => void
  /** 导入一个组件包或装一个市场条目之后重读组件库（D8）。 */
  onImported?: () => void
  /** 打开创建卡片（C01、C02）：模板与表单在插件自己的弹窗里，不用离开这一页。 */
  onCreate?: () => void
}

/**
 * 把一个 `.dshw` 交给宿主（D8）。
 *
 * @param file - 用户选的文件。
 * @param replace - 允许覆盖同 id 的另一个版本（冲突后用户点了「覆盖安装」）。
 * @returns 装完之后的结果说明。
 * @throws {BoardError} 宿主拒绝时带上它给的原因；同 id 不同内容是 `widget-conflict`。
 */
async function importWidgetFile(file: File, replace = false): Promise<string> {
  const response = await fetch(`${libraryImportPath()}${replace ? '?replace=true' : ''}`, {
    method: 'POST',
    headers: { 'content-type': 'application/zip' },
    body: await file.arrayBuffer(),
  })
  // 拒绝翻成带 code 的错误：同 id 不同内容是 `widget-conflict`，冲突的下半段协议（覆盖重试）靠它识别。
  if (!response.ok) throw await failureOf(response, '导入失败')
  const body = await response.json() as { entry?: { id: string } }
  return body.entry?.id ?? file.name
}

/**
 * 装一个市场条目（D8 之后的市场契约）：把提供方、条目与版本交给宿主，宿主取包、核对、写进市场来源。
 *
 * @param provider - 提供方名。
 * @param listing - 条目。
 * @param version - 要装的版本。
 * @returns 装好的组件 id。
 * @throws {BoardError} 宿主拒绝时带上它给的原因。
 */
async function installMarketListing(provider: string, listing: MarketListing, version: string): Promise<string> {
  const response = await fetch(libraryMarketInstallPath(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider, id: listing.id, version }),
  })
  if (!response.ok) throw await failureOf(response, '安装失败')
  const body = await response.json() as { entry?: { id: string } }
  return body.entry?.id ?? listing.id
}

/**
 * 添加组件的整窗：按来源分组，把每个组件画成一格实时缩略画面，按住一格可以拖到看板上。
 *
 * @param props - 组件库、主题、打开状态、操作回调与关闭。
 * @returns 组件库面板。
 */
export function LibraryPanel({
  entries,
  widgets,
  market,
  theme,
  frames,
  busy,
  open,
  onAdd,
  onBeginDrag,
  onClose,
  onImported,
  onCreate,
}: LibraryPanelProps): ReactNode {
  const zh = isChinese()
  const tools = useContext(ToolNavigation)
  const [grouped, setGrouped] = useState(!!tools?.board.taskHome)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const groups = [
    ['all', '全部', 'All'], ['research', '科研', 'Research'], ['campus', '课程与个人', 'Campus & personal'],
    ['utility', '效率工具', 'Utilities'], ['data', '数据与开发', 'Data & code'], ['display', '内容与动效', 'Content & effects'],
  ]
  const keyword = query.trim().toLowerCase()
  const visible = entries.filter(entry => {
    const task = TASK_GROUPS.find(group => group.widgets.includes(entry.id))
    const tool = toolFor(entry.id)
    const group = task ? 'research' : tool?.category ?? (entry.id === 'flip-group' ? 'utility' : 'data')
    const aliasMatch = tool && toolMatches(tool, tool.widgets.indexOf(entry.id), keyword, widgets[entry.id])
    const words = [entry.id, entry.title.zh, entry.title.en, entry.description?.zh, entry.description?.en,
      task?.zh, task?.en, task?.labels.join(' ')].join(' ').toLowerCase()
    return (category === 'all' || category === group) && (aliasMatch || words.includes(keyword))
  })
  const research = TASK_GROUPS.filter(task => task.widgets.every(id => widgets[id]?.source === 'builtin') &&
    visible.some(entry => task.widgets.includes(entry.id)))
  /** 导入的失败原因：画在头部，不把整个面板换成错误页。 */
  const [importError, setImportError] = useState<string | null>(null)
  /** 同名不同内容的导入：等用户决定要不要覆盖（D8 的冲突协议下半段）。 */
  const [conflict, setConflict] = useState<File | null>(null)
  /** 正在安装的市场条目；安装中时整张网格暂时不可操作由 busy 决定，这里只记失败原因。 */
  const [marketError, setMarketError] = useState<string | null>(null)

  /** 装一个包；冲突时把决定权交给用户，其余失败画在头部。 */
  const install = (file: File, replace: boolean): void => {
    setImportError(null)
    importWidgetFile(file, replace).then(() => {
      setConflict(null)
      onImported?.()
    }, (error: Error) => {
      if (error instanceof BoardError && error.code === 'widget-conflict') {
        setConflict(file)
        return
      }
      setConflict(null)
      setImportError(error.message)
    })
  }

  /** 装一个市场条目；失败原因画在市场区上方。 */
  const installMarket = (provider: string, listing: MarketListing, version: string): void => {
    setMarketError(null)
    installMarketListing(provider, listing, version).then(() => {
      onImported?.()
    }, (error: Error) => {
      setMarketError(error.message)
    })
  }

  return (
    // 面板不占 `dialog` 这个角色：别的插件给所有对话窗统一定尺寸时，那条规则会盖过 library.css 里
    // 按看板这一栏算出的四边，面板会被拉出看板之外。
    <div
      className="dsh-scholar-board__library"
      data-dsh-scholar-board-library=""
      data-open={open ? 'true' : 'false'}
      role="region"
      aria-label={t('library')}
    >
      <header className="dsh-scholar-board__library-head">
        <div>
          <h2 className="dsh-scholar-board__library-title">{grouped ? (zh ? '工具箱' : 'Tools') : t('library')}</h2>
          <p className="dsh-scholar-board__library-hint">{grouped
            ? (zh ? '每组工具只占一张卡，切换标签即可继续使用。' : 'Select a tab to open its tool. Each group uses one space.')
            : t('libraryHint')}</p>
          {importError === null ? null : <p className="dsh-scholar-board__library-error" role="status">{importError}</p>}
          {conflict === null ? null : (
            <p className="dsh-scholar-board__library-error" role="status">
              {t('importConflict')}
              {' '}
              <button
                type="button"
                data-dsh-scholar-board-import-replace=""
                onClick={() => { install(conflict, true) }}
              >
                {t('overwrite')}
              </button>
              <button type="button" onClick={() => { setConflict(null) }}>{t('cancel')}</button>
            </p>
          )}
        </div>
        <div className="dsh-scholar-board__library-actions">
          {onCreate === undefined
            ? null
            : (
              <button
                type="button"
                className="dsh-scholar-board__library-create"
                data-dsh-scholar-board-library-create=""
                onClick={onCreate}
              >
                {t('create')}
              </button>
            )}
          <label className="dsh-scholar-board__library-import">
            {t('import')}
            <input
              type="file"
              accept=".dshw"
              data-dsh-scholar-board-import=""
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file === undefined) return
                setConflict(null)
                install(file, false)
              }}
            />
          </label>
          <button type="button" className="dsh-scholar-board__library-close" onClick={onClose}>{t('close')}</button>
        </div>
      </header>
      <div className="dsh-scholar-board__library-body">
        {marketError === null ? null : <p className="dsh-scholar-board__library-error" role="status">{marketError}</p>}
        <div className="dsh-scholar-board__tool-search">
          {tools && <>
            <button type="button" data-tool-mode="groups" aria-pressed={grouped} onClick={() => setGrouped(true)}>{zh ? '组合卡' : 'Groups'}</button>
            <button type="button" data-tool-mode="single" aria-pressed={!grouped} onClick={() => setGrouped(false)}>{zh ? '单卡' : 'Cards'}</button>
          </>}
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            aria-label={zh ? '搜索工具' : 'Search tools'} placeholder={zh ? '搜索卡片、功能或旧名称' : 'Search cards or features'} />
          {groups.map(([id, cn, en]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>{zh ? cn : en}</button>
          ))}
        </div>
        {grouped && tools && research.length > 0 && (
          <div className="dsh-scholar-board__tool-search">
            {research.map(task =>
              <button type="button" disabled={tools.busy} key={task.id} style={taskStyle(task.id)} data-add-task={task.id}
                onClick={() => tools.open(task)}>
                <TaskIcon id={task.id} />{tools.board.instances.some(i => i.group?.template === 'tabs' && i.widget === task.widgets[0])
                  ? '' : '＋ '}{zh ? task.zh : task.en}
              </button>)}
          </div>
        )}
        {grouped && <ToolShelf category={category} keyword={keyword} hasResearch={research.length > 0} />}
        {(category === 'all' || category === 'campus') && !keyword &&
          <p className="dsh-scholar-board__library-section-hint">{zh
            ? '科研任务用「行动项」关联组会。随手记用「临时清单」，报销、证件等用「个人事务」。'
            : 'Use Actions for meeting follow-up, Quick list for reminders, and Errands for personal tasks.'}</p>}
        <details className="dsh-scholar-board__tool-backup">
          <summary>{zh ? '数据与备份 · 导入导出、日历和示例数据' : 'Data & backup · import, export, calendar and samples'}</summary>
          <RecordsExchange />
        </details>
        {!grouped && <WidgetGrid
          entries={visible}
          widgets={widgets}
          theme={theme}
          frames={frames}
          mode="add"
          busy={busy}
          onActivate={onAdd}
          onBeginDrag={onBeginDrag}
          {...(market === undefined ? {} : { market })}
          onMarketInstall={installMarket}
        />}
      </div>
    </div>
  )
}
