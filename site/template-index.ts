import type { ThemeName } from '@loie-ui/react'

export const groups = {
  all: ['全部', 'All'],
  ai: ['AI 应用', 'AI apps'],
  work: ['协作管理', 'Productivity'],
  content: ['内容创作', 'Publishing'],
} as const

type Entry = {
  group: Exclude<keyof typeof groups, 'all'>
  theme: ThemeName
  title: [string, string]
  summary: [string, string]
  // Relative to the static template download directory.
  files: string[]
}
export const templates = {
  playground: {
    group: 'ai',
    theme: 'tide',
    title: ['提示词实验室', 'Prompt lab'],
    summary: ['用同一组输入并排试跑两版提示词。', 'Run two prompts side by side on the same input.'],
    files: ['playground.tsx', 'playground.css'],
  },
  kanban: {
    group: 'work',
    theme: 'lyre',
    title: ['项目看板', 'Project board'],
    summary: ['分配任务，移动卡片，跟踪交付进度。', 'Assign tasks and move work between stages.'],
    files: ['kanban.tsx', 'kanban.css'],
  },
  analytics: {
    group: 'ai',
    theme: 'neutral',
    title: ['模型用量分析', 'Model usage'],
    summary: [
      '对比调用趋势，按天查看 Token 用量。',
      'Compare request trends and inspect daily token usage.',
    ],
    files: ['analytics.tsx', 'analytics.css'],
  },
  schedule: {
    group: 'work',
    theme: 'sakura',
    title: ['日程安排', 'Calendar'],
    summary: [
      '规划一周日程，调整时间，发现冲突。',
      'Plan your week, reschedule events and spot conflicts.',
    ],
    files: ['schedule.tsx', 'schedule.css'],
  },
  assets: {
    group: 'content',
    theme: 'thunder',
    title: ['素材管理', 'Asset library'],
    summary: ['按标签查找、预览和整理创作素材。', 'Find, preview and organize artwork by tag.'],
    files: ['assets.tsx', 'assets.css'],
  },
  copilot: {
    group: 'ai',
    theme: 'verdant',
    title: ['工单 AI 助手', 'Ticket copilot'],
    summary: ['跟进对话，核对引用，再决定是否批准。', 'Review replies, sources and approval requests.'],
    files: ['copilot.tsx', 'copilot.css', 'copilot-session.ts'],
  },
  inventory: {
    group: 'work',
    theme: 'amber',
    title: ['库存管理', 'Inventory'],
    summary: ['筛选库存，批量选择，编辑单件商品。', 'Filter stock, select rows and update products.'],
    files: ['inventory.tsx', 'style.css'],
  },
  knowledge: {
    group: 'ai',
    theme: 'cloudbell',
    title: ['知识库', 'Knowledge base'],
    summary: [
      '在本地资料里提问，回看答案出处。',
      'Ask a question and trace the answer to local sources.',
    ],
    files: ['knowledge.tsx', 'style.css'],
  },
  workbench: {
    group: 'work',
    theme: 'neutral',
    title: ['个人工作台', 'Personal workspace'],
    summary: [
      '记录待办，筛选进度，撤销刚才的修改。',
      'Capture tasks, filter by status and undo changes.',
    ],
    files: ['personal/Workbench.tsx', 'personal/workbench.css'],
  },
  portfolio: {
    group: 'content',
    theme: 'sakura',
    title: ['作品集', 'Portfolio'],
    summary: [
      '按系列筛选作品，展开大图和创作说明。',
      'Browse collections, enlarge artwork and read the story.',
    ],
    files: ['portfolio.tsx', 'style.css'],
  },
  community: {
    group: 'content',
    theme: 'clover',
    title: ['营地社区', 'Community'],
    summary: ['发布动态，点赞和回复其他成员。', 'Share an update, like posts and join the conversation.'],
    files: ['community.tsx', 'style.css'],
  },
  blog: {
    group: 'content',
    theme: 'lyre',
    title: ['风物博客', 'Blog'],
    summary: ['在文章列表和阅读视图之间切换。', 'Explore stories and open a distraction-free reader.'],
    files: ['blog.tsx', 'style.css'],
  },
} satisfies Record<string, Entry>
export type TemplateId = keyof typeof templates
export const templateIds = Object.keys(templates) as TemplateId[]
export const templateHref = (id: TemplateId) => (id === 'workbench' ? '#/workbench' : '#/templates/' + id)
