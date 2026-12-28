// The host owns copy and grouping. The motion player receives only local
// sheets and a request name, never instructions embedded in artwork.
const group = (id: string, zh: string, en: string, labels: readonly [string, string, string][]) => ({
  id,
  zh,
  en,
  items: labels.map(([name, zh, en]) => ({ name, zh, en })),
})

export const loieGroups = [
  group('talk', '问候', 'Greetings', [
    ['hello', '挥手', 'Wave'],
    ['nod', '点头点赞', 'Thumbs up'],
    ['bow', '鞠躬', 'Bow'],
    ['heart', '比心', 'Heart'],
    ['peace', '比耶', 'Peace sign'],
    ['wink', '眨眼', 'Wink'],
  ]),
  group('work', '专注', 'Focus', [
    ['typing', '敲键盘', 'Type'],
    ['think', '托腮思考', 'Ponder'],
    ['write', '记笔记', 'Take notes'],
    ['read', '翻书', 'Read'],
    ['point', '指方向', 'Point'],
    ['send', '放纸飞机', 'Paper plane'],
  ]),
  group('feel', '回应', 'Reactions', [
    ['saved', '跳起来', 'Jump'],
    ['invalid', '扶额', 'Facepalm'],
    ['disabled', '交叉手臂', 'No, thanks'],
    ['applause', '鼓掌', 'Clap'],
    ['idea', '有主意了', 'Idea'],
    ['surprise', '捂嘴惊讶', 'Surprise'],
  ]),
  group('break', '休息', 'Break', [
    ['idle', '静静陪伴', 'Idle'],
    ['headphones', '听歌', 'Listen'],
    ['stretch', '伸懒腰', 'Stretch'],
    ['tea', '喝茶', 'Tea'],
    ['yawn', '打哈欠', 'Yawn'],
    ['dance', '跳两步', 'Dance'],
  ]),
] as const

// These catalogs describe art only. The host chooses when a gesture plays.
export const dailyActions = [
  { name: 'ribbon', zh: '扶正发结', en: 'Straighten bow' },
  { name: 'hair', zh: '顺顺头发', en: 'Smooth hair' },
  { name: 'tie', zh: '整理领带', en: 'Adjust tie' },
  { name: 'cuffs', zh: '理平袖口', en: 'Tidy a cuff' },
  { name: 'button', zh: '转转瓷扣', en: 'Spin a button' },
  { name: 'breeze', zh: '等一阵风', en: 'Catch a breeze' },
  { name: 'skyline', zh: '踮脚远眺', en: 'Look into the distance' },
  { name: 'balance', zh: '金鸡独立', en: 'Find balance' },
  { name: 'sway', zh: '背手轻晃', en: 'Gentle sway' },
  { name: 'shoes', zh: '轻点鞋尖', en: 'Tap a toe' },
  { name: 'daydream', zh: '托脸发呆', en: 'Daydream' },
  { name: 'drowsy', zh: '打个盹儿', en: 'Nod off' },
  { name: 'shiver', zh: '有点冷', en: 'Little shiver' },
  { name: 'fan', zh: '扇扇凉风', en: 'Cool off' },
  { name: 'hands', zh: '活动手指', en: 'Flex fingers' },
  { name: 'listen', zh: '侧耳听听', en: 'Listen closely' },
  { name: 'petal', zh: '接一片花瓣', en: 'Catch a petal' },
  { name: 'bird', zh: '小鸟来访', en: 'Little visitor' },
  { name: 'painting', zh: '瓷上点花', en: 'Paint porcelain' },
  { name: 'bubbles', zh: '吹个泡泡', en: 'Blow a bubble' },
] as const

export const reactionActions = [
  { name: 'password', zh: '捂眼偷瞄', en: 'Peeking through fingers' },
  { name: 'error', zh: '出错了', en: 'Error' },
  { name: 'warning', zh: '小心一点', en: 'Warning' },
  { name: 'success', zh: '完成啦', en: 'Success' },
  { name: 'info', zh: '有新消息', en: 'New message' },
  { name: 'loading', zh: '再等一会', en: 'Working' },
  { name: 'empty', zh: '没找到', en: 'No results' },
  { name: 'copied', zh: '复制一份', en: 'Copied' },
  { name: 'upload', zh: '送上云端', en: 'Uploaded' },
  { name: 'download', zh: '接住文件', en: 'Downloaded' },
] as const

export const showActions = [
  { name: 'hearing', zh: '侧耳倾听', en: 'Listen up' },
  { name: 'sidestep', zh: '闪身步', en: 'Flash step' },
  { name: 'routine', zh: '花影舞', en: 'Petal dance' },
] as const

export const routineClips = [
  'routine01',
  'routine02',
  'routine03',
  'routine04',
  'routine05',
  'routine06',
  'routine07',
  'routine08',
  'routine09',
  'routine10',
] as const

export function hasPerformance(track: object, name: string) {
  return name === 'routine'
    ? routineClips.every((id) => Object.hasOwn(track, id))
    : Object.hasOwn(track, name)
}

// Keep idle gestures out of the feedback pool. Only the engine may schedule
// them. Selecting a feedback clip previews its artwork without doing any work.
export const playerGroups = [
  ...loieGroups,
  { id: 'daily', zh: '日常', en: 'Daily', items: dailyActions },
  { id: 'signal', zh: '联动', en: 'Signals', items: reactionActions },
  { id: 'encore', zh: '表演', en: 'Encore', items: showActions },
] as const
