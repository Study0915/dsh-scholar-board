/*
 * 科研总览卡的两份文案：manifest 的 `text` 有就用它，组件单独打开时用这里的一份。
 */
;(function (root) {
  'use strict'

  root.OverviewCopy = {
    title: { zh: '科研总览', en: 'Research overview' },
    kicker: { zh: '', en: '' },
    refresh: { zh: '刷新', en: 'Refresh' },
    quickAdd: { zh: '记一项', en: 'Add action' },
    actions: { zh: '接下来做什么', en: 'Up next' },
    actionsEmpty: { zh: '暂无待办。点「记一项」记录下一步。', en: 'No open items. Select Add action to record a next step.' },
    actionsMore: { zh: '还有 {n} 项没列出。', en: '{n} more not shown.' },
    meetings: { zh: '最近组会', en: 'Latest meetings' },
    meetingsEmpty: { zh: '还没有组会记录。', en: 'No meetings yet.' },
    manuscripts: { zh: '最近稿件期限', en: 'Next manuscript deadline' },
    stageIdea: { zh: '构思', en: 'Idea' },
    stageExperiment: { zh: '实验', en: 'Experiment' },
    stageWriting: { zh: '写作', en: 'Writing' },
    stageInternalReview: { zh: '内审', en: 'Internal review' },
    stageSubmitted: { zh: '已投稿', en: 'Submitted' },
    stageRevision: { zh: '修回', en: 'Revision' },
    stageAccepted: { zh: '已接收', en: 'Accepted' },
    stageArchived: { zh: '阶段归档', en: 'Stage archived' },
    dueNone: { zh: '无期限', en: 'No due' },
    overdue: { zh: '已逾期', en: 'Overdue' },
    dueToday: { zh: '今天到期', en: 'Due today' },
    dateUnknown: { zh: '日期未定', en: 'No date' },
    quickDone: { zh: '完成', en: 'Done' },
    quickFailed: { zh: '更新失败：{reason}', en: 'Could not update: {reason}' },
    blocked: { zh: '受阻', en: 'Blocked' },
    saving: { zh: '保存中…', en: 'Saving…' },
    completed: { zh: '已完成行动项', en: 'Action item completed' },
    source: { zh: '来源', en: 'Source' },
    sourceTitle: { zh: '来源会议', en: 'Source meeting' },
    sourceMissing: { zh: '来源缺失', en: 'Source missing' },
    sourceTrashed: { zh: '来源已在回收站', en: 'Source in trash' },
    feedback: { zh: '讨论反馈', en: 'Feedback' },
    openQuestions: { zh: '未决问题', en: 'Open questions' },
    close: { zh: '关闭', en: 'Close' },
    actionTitle: { zh: '行动项标题', en: 'Action title' },
    actionDue: { zh: '期限（可选）', en: 'Due date (optional)' },
    create: { zh: '保存', en: 'Save' },
    cancel: { zh: '取消', en: 'Cancel' },
    titleRequired: { zh: '标题不能是空的。', en: 'The title is required.' },
    created: { zh: '已记下行动项', en: 'Action item recorded' },
    createFailed: { zh: '记录失败', en: 'Could not record it' },
    loading: { zh: '正在读取记录…', en: 'Reading records…' },
    failed: { zh: '读取失败', en: 'Records unavailable' },
    retry: { zh: '重试', en: 'Retry' }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)
