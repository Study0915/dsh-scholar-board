/**
 * 可选的合成科研示例数据（零真实隐私信息）：在设置页显式点击后写入，
 * 所有创建的记录 ID 单独记在 `<home>/showcase.json`；清理时只删除该清单中的 ID，绝不碰用户记录。
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type { RecordRef } from '@dsh-scholar-board/contracts'
import { createWriteQueue, writeJsonFile } from '../disk'
import type { RecordsStore } from './store'

const ACTOR = { widget: 'showcase', instance: 'settings' }

export interface ShowcaseStore {
  count(): number
  load(): Promise<{ loaded: number, total: number }>
  clear(): Promise<{ removed: number, total: number }>
}

function isoDate(offsetDays: number): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000)
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dueDate(offsetDays: number): { kind: 'date', date: string, timeZone: string } {
  return { kind: 'date', date: isoDate(offsetDays), timeZone: 'UTC' }
}

async function seedSynthetic(store: RecordsStore): Promise<string[]> {
  const ids: string[] = []
  const put = async (input: Record<string, unknown>): Promise<string> => {
    const res = await store.create(input, ACTOR)
    ids.push(res.record.id)
    return res.record.id
  }

  const m1 = await put({ kind: 'member', title: '成员 A（示例）', role: '实验复现', enabled: true })
  const m2 = await put({ kind: 'member', title: '成员 B（示例）', role: '数据校对', enabled: true })

  const topicId = await put({
    kind: 'topic',
    title: '低信噪比语义语音鲁棒传输（示例）',
    question: '在 0 dB 以下 Rayleigh 衰落信道中，如何平衡语义保真度与码率？',
    goal: '完成端到端基线复现与消融对照。',
    hypothesis: '联合量化瓶颈与信道感知重加权可降低 2 dB 失真门限。',
    judgment: '仿真初步支持该假设，待补多随机种子统计。',
    nextStep: '整理 3 组种子均值与方差并更新稿件图表。',
    questions: [{ id: 'q1', text: '是否需要引入多用户干扰基准？', status: 'open' }],
  })

  const lit1 = await put({
    kind: 'literature',
    title: 'Deep Joint Source-Channel Coding for Wireless Speech Transmission',
    authors: 'Example Author, Sample Coauthor',
    venue: 'IEEE TCOM',
    year: 2025,
    format: 'published',
    doi: '10.1109/tcom.2025.000001',
    url: 'https://doi.org/10.1109/tcom.2025.000001',
    stage: 'reading',
    understanding: '示例笔记：端到端编码在低 SNR 区间避免传统分立编码的悬崖效应。',
    reading: [{ id: 'r1', at: dueDate(-2), location: 'Sec. III · Eq. (8)', note: '核对信道噪声层建模假设' }],
    related: [{ kind: 'topic', id: topicId } satisfies RecordRef],
  })

  await put({
    kind: 'literature',
    title: 'Physics-Informed Optical Fault Detection with Sparse Fiber Sensors',
    authors: 'Lin Sample, Chen Demo',
    venue: 'Optica',
    year: 2026,
    format: 'preprint',
    arxivId: '2501.00001',
    arxivVersion: 'v2',
    url: 'https://arxiv.org/abs/2501.00001v2',
    stage: 'queued',
    questions: '待核实虚警率恒定条件下的窗口长度设定。',
  })

  await put({
    kind: 'literature',
    title: 'Efficient Transformer Fine-Tuning under Compute Budgets',
    authors: 'Alex Demo',
    venue: 'NeurIPS',
    year: 2024,
    format: 'published',
    stage: 'understood',
    understanding: '示例笔记：低秩旁路在显存受限时能保持相近收敛速度。',
  })

  const resId = await put({
    kind: 'research',
    title: '恒虚警率检测窗口与信道估计消融方案（示例）',
    method: 'simulation',
    question: '窗口长度与信噪比变化对检测率曲线的影响',
    purpose: '固定基线划分，验证改进模块的净收益。',
    hypothesis: '自适应窗口在低 SNR 下提升 3% 以上召回率。',
    steps: '1. 生成合成信道数据\n2. 运行基线与消融\n3. 统计 3 个随机种子均值',
    environment: 'Python 3.12 · PyTorch · 单卡示例环境',
    seed: '42',
    parameters: [{ id: 'p1', name: 'SNR', value: '-2 dB' }, { id: 'p2', name: 'Batch', value: '64' }],
    metrics: [{ id: 'mt1', name: 'PESQ', value: '2.84', unit: '' }, { id: 'mt2', name: 'FPR', value: '0.01', unit: '' }],
    conclusion: '示例阶段记录：待补完整 5 组随机种子验证。',
    related: [{ kind: 'topic', id: topicId }, { kind: 'literature', id: lit1 }],
  })

  const run1 = await put({
    kind: 'run',
    title: 'Baseline JSCC · seed 42（示例）',
    plan: { kind: 'research', id: resId },
    status: 'succeeded',
    code: { repo: 'example/semantic-jscc', commit: 'a1b2c3d' },
    datasets: [{ id: 'ds1', name: 'SyntheticSpeech-v1', split: 'test-1k' }],
    seed: '42',
    metrics: [{ id: 'rm1', name: 'PESQ', value: '2.84' }, { id: 'rm2', name: 'WER', value: '11.2', unit: '%' }],
    results: [{ id: 'rr1', kind: 'single', text: 'PESQ 2.84 / WER 11.2%（合成示例）' }],
    note: '合成演示数据，非真实实验结果。',
  })

  await put({
    kind: 'run',
    title: 'Channel-Aware Reweight · seed 7（示例）',
    plan: { kind: 'research', id: resId },
    status: 'running',
    code: { repo: 'example/semantic-jscc', commit: 'd4e5f6a' },
    datasets: [{ id: 'ds1', name: 'SyntheticSpeech-v1', split: 'test-1k' }],
    seed: '7',
  })

  const msId = await put({
    kind: 'manuscript',
    title: '低信噪比语义语音鲁棒传输方法（示例稿件）',
    question: '如何在带宽受限与信道恶化时保持可懂度？',
    stage: 'writing',
    stageNote: '完成第三节方法框架初稿',
    target: 'IEEE ICASSP 2027（示例）',
    due: dueDate(14),
    nextStep: '补充图 2 消融柱状图与参数表格。',
    related: [{ kind: 'topic', id: topicId }, { kind: 'run', id: run1 }, { kind: 'literature', id: lit1 }],
  })

  const meetId = await put({
    kind: 'meeting',
    title: '第 12 次周会：信道建模与图表校对（示例）',
    date: dueDate(-1),
    topics: '1. 汇报 Baseline 复现曲线\n2. 讨论审稿意见回复口径',
    feedback: '补充与经典分立编码的同预算对照实验。',
    openQuestions: '核对测试集划分是否与文献一致。',
    participants: [m1, m2],
    related: [{ kind: 'manuscript', id: msId }, { kind: 'topic', id: topicId }],
  })

  await put({
    kind: 'action',
    title: '整理多随机种子方差表格并更新图 2（示例）',
    status: 'todo',
    due: dueDate(3),
    source: { kind: 'meeting', id: meetId },
    owner: m1,
    related: [{ kind: 'manuscript', id: msId }],
  })

  await put({
    kind: 'action',
    title: '核对文献 2501.00001 的虚警率公式（示例）',
    status: 'blocked',
    due: dueDate(6),
    blockedNote: '等待补充仿真附录对照。',
    related: [{ kind: 'topic', id: topicId }],
  })

  await put({
    kind: 'thesis',
    title: '面向智能通信的鲁棒语义传输研究（学位论文示例）',
    question: '围绕低信噪比场景建立理论界与算法框架。',
    chapters: [
      { id: 'c1', title: '第一章 绪论', status: 'done' },
      { id: 'c2', title: '第二章 信道模型与基线', status: 'drafting' },
      { id: 'c3', title: '第三章 鲁棒语义编码', status: 'planned' },
    ],
    milestones: [
      { id: 'tm1', label: '中期检查（示例）', status: 'todo', due: dueDate(30) },
      { id: 'tm2', label: '预答辩材料提交（示例）', status: 'todo', due: dueDate(90) },
    ],
    related: [{ kind: 'manuscript', id: msId }],
  })

  const projectId = await put({
    kind: 'project',
    title: '光纤链路异常检测原型（横向示例）',
    summary: '个人维护的需求、交付物与验证节点演示。',
    requirements: [{ id: 'req1', title: '记录检测窗口的虚警率', version: '1.0', status: 'confirmed' }],
    deliverables: [{ id: 'report', name: '检测性能测试报告', version: '1.0', status: 'draft', requirements: [{ id: 'req1', version: '1.0' }] }],
    milestones: [{ id: 'pm1', label: '原型验收评审（示例）', status: 'doing', due: dueDate(21) }],
    tasks: [{ id: 'pt1', title: '整理测试数据集说明', status: 'todo', owner: m2 }],
    related: [{ kind: 'topic', id: topicId }],
  })

  const specification = { kind: 'standard', title: '光链路检测与评估（示例）', organization: '示例工作组', number: 'TS 01.210', release: '18' }
  const previousId = await put({
    ...specification,
    version: '18.2.0',
    publishedAt: isoDate(-42),
    checkedAt: isoDate(-14),
    sections: [{
      id: 'window', location: '§ 5.2 · 噪声窗口', understanding: '虚警率需按相同采样窗口比较。',
      design: '固定基线窗口，再比较自适应算法。', question: '是否需要按链路长度分组？',
      projectId, requirementId: 'req1', deliverableId: 'report', researchId: resId, runId: run1,
    }],
    changes: [{ id: 'cr1', number: 'CR 012', summary: '补充采样间隔', impact: '重新核对基线配置' }],
  })

  await put({
    ...specification,
    version: '18.3.0',
    publishedAt: isoDate(-1),
    previousId,
  })

  await put({
    kind: 'course',
    title: '现代数字信号处理（示例）',
    term: { label: '2026 秋' },
    code: 'DSP-501',
    work: [{ id: 'w1', title: '自适应滤波实验报告', kind: 'assignment', status: 'todo', due: dueDate(5) }],
  })

  await put({
    kind: 'chore',
    title: '更新实验室算力预约表格（示例）',
    category: '日常事务',
    status: 'todo',
    due: dueDate(2),
  })

  return ids
}

export async function openShowcase(file: string, store: RecordsStore): Promise<ShowcaseStore> {
  let trackedIds: string[] = []
  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(await readFile(file, 'utf8')) as unknown
      if (Array.isArray(parsed)) trackedIds = parsed.filter((id): id is string => typeof id === 'string')
    } catch {
      trackedIds = []
    }
  }
  const queue = createWriteQueue()
  const liveCount = (): number => trackedIds.filter((id) => store.get(id) !== undefined).length

  return {
    count: liveCount,
    load: () => queue(async () => {
      const existing = liveCount()
      if (existing > 0) return { loaded: 0, total: existing }
      const ids = await seedSynthetic(store)
      await writeJsonFile(file, ids)
      trackedIds = ids
      return { loaded: ids.length, total: ids.length }
    }),
    clear: () => queue(async () => {
      const target = trackedIds
      const removed = target.length > 0 ? await store.removeMany(target) : 0
      await writeJsonFile(file, [])
      trackedIds = []
      return { removed, total: 0 }
    }),
  }
}
