import { playerGroups } from '../examples/personal-workbench/action-labels'

/** Shared with the on-demand action panel, so IDs in prompts are real keys. */
export function companionGuide(chinese: boolean) {
  const t = (zh: string, en: string) => (chinese ? zh : en)
  const sample = `import {useRef, useState} from 'react'
import { Alert, Button, DeskCompanion, PasswordInput, Switch, ThemeProvider, type CompanionAction, type CompanionActionSet } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Player({set}: {set: CompanionActionSet}) {
  const next = useRef(0)
  const [action, play] = useState<CompanionAction>()
  const [paused, pause] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [scope, setScope] = useState<HTMLDivElement | null>(null)
  const [rotate, setRotate] = useState(true)
  const [warning, setWarning] = useState(0)
  return <ThemeProvider locale="${chinese ? 'zh-CN' : 'en-US'}">
    <DeskCompanion actionSet={set} action={action} idleRotation={rotate} scope={scope}
      playbackPaused={paused} onActionEnd={(result) => {
        if (result.requestId !== next.current) return
        setUnavailable(result.status === 'unavailable')
      }}/>
    <Switch checked={rotate} onChange={setRotate}>${t('随机待机', 'Random idle')}</Switch>
    <div ref={setScope}>
      <PasswordInput aria-label="${t('演示用密码框，请勿输入真实密码', 'Demo field. Do not enter a real password.')}" autoComplete="off" />
      <Button onClick={() => setWarning(n => n + 1)}>${t('预览警告', 'Show warning')}</Button>
      {warning > 0 && <Alert key={warning} type="warning" closable message="${t('示例任务即将到期', 'The sample task is due soon.')}" />}
    </div>
    <Button onClick={() => {
      pause(false)
      setUnavailable(false)
      play({ name:'heart', requestId: ++next.current })
    }}>${t('比心', 'Heart')}</Button>
    <Button onClick={() => pause(!paused)}>{paused ? '${t('继续', 'Resume')}' : '${t('暂停', 'Pause')}'}</Button>
    {unavailable && <p role="status">${t('当前无法播放，请检查动作资源或动效设置。', 'Check the local files and motion preferences.')}</p>}
  </ThemeProvider>
}`
  return [
    '# ' + t('给桌宠点播动作', 'Companion actions'),
    t(
      '在已有 React 项目里，播放器使用宿主提供的本地图集或当前角色包自己的索引帧。宿主只在看得见、允许播放时加载相应动作。不要根据模型文本拼接图片路径。',
      'The player uses either trusted local sheets or indexed frames in the current pack. It loads the requested action only when visible and permitted. Never build asset paths from model output.',
    ),
    t('## 本地图集', '## Local sheets'),
    t(
      '不传 variant 时优先标准版。只有 Q 版具备可用动作的旧皮肤默认沿用 Q 版。需要固定造型时传 variant="classic" 或 variant="chibi"。宿主可用 defaultCompanionVariant(skin, actionSet) 让比例控件与桌宠保持一致，不会开启播放权限。',
      'Omit variant to prefer classic. A legacy skin with motion only in its chibi style starts in chibi. Set variant="classic" or variant="chibi" to lock the selection. Use defaultCompanionVariant(skin, actionSet) to keep a selector in sync. This does not grant permission to play animations.',
    ),
    t(
      '准备有权使用的本地图集和描述文件，分别为每种比例传入类型约束的轨道。',
      'Supply your own licensed local action sheets and pass them as a typed action set for each style.',
    ),
    t(
      '图集示例为 classic.heart 对应 { src: "./my-motion/classic-heart.webp", columns: 8, rows: 6, frames: 48, fps: 18 }。本地路径以 ./ 开头，使用小写扩展名 .webp 或 .png。每个动作一张静态等格图，按行从左到右排列。单格边长 32–512，整图单边最多 4096，总像素最多 8388608。行列各 1–10，2–64 帧，6–24 fps，时长最多 8 秒。',
      'Example entry for classic.heart is { src: "./my-motion/classic-heart.webp", columns: 8, rows: 6, frames: 48, fps: 18 }. Use local ./ paths with .webp or .png. Each still sheet uses equal cells, left to right then top to bottom. Cell sides are 32–512 px. Sheet sides are at most 4096 with at most 8388608 total pixels. Use 1–10 rows and columns, 2–64 frames, 6–24 fps and at most 8 seconds.',
    ),
    ['```tsx', sample, '```'].join('\n'),
    t('## 特别表演', '## Special performances'),
    t(
      '将示例中的 heart 改为 hearing 可试侧耳倾听，sidestep 是闪身步，routine 是花影舞。routine 是播放器的点播指令，图集和角色包中只提供 routine01 到 routine10。宿主按固定顺序播放同一造型的十段，缺段或总时长超过 60 秒时返回 unavailable。暂停、继续和完成回调都以整支舞为单位。随机待机不会触发演出。',
      'Replace heart with hearing to lean in, sidestep for a flash step, or routine for Petal Dance. The player handles routine as one request. Assets contain routine01 through routine10 for the same style. Missing segments or more than 60 seconds in total return unavailable. Pause, resume and completion apply to the entire routine. Random idle never starts a performance.',
    ),
    t('## 随机待机', '## Random idle'),
    t(
      'idleRotation 默认关闭。传 true 后，空闲 15–35 秒时随机播放一个当前比例可用的日常动作，再回到普通待机。也可传 { minDelay: 8000, maxDelay: 16000 }，单位毫秒。每个端点限制在 3000–300000，未提供或不是有限数时取默认，次序颠倒时自动交换。可用动作轮完再洗牌，至少两个可选时避免相邻重复。点播、表单反馈、拖动与休眠优先。暂停、隐藏、关闭或减少动效时不会继续抽选。动作不代表用户状态或业务结果。',
      'idleRotation is off by default. Set it to true to play one available idle gesture after 15–35 quiet seconds, then return to rest. Alternatively pass { minDelay: 8000, maxDelay: 16000 } in milliseconds. Bounds are clamped to 3000–300000, defaulted when missing or non-finite, and sorted. Each style shuffles its available idle clips without immediate repeats when at least two exist. Input, manual actions, dragging and rest take priority. No new draws while paused, hidden, minimized or in reduced motion.',
    ),
    t('## 组件联动与密码', '## Component feedback and password focus'),
    t(
      '将 scope 绑定到表单或工作区的真实元素。只向最近的已绑定区域报告固定事件。Alert、Result、可见的 Toast 和 Notification 根据提示类型响应。useNotification 按 holder 所在位置响应。Progress 只认显式成功或错误，Spin、LoadingOverlay、加载中的 Button 和 Empty 各有反馈。CopyButton 在写入后才报告 copied，失败报告 error。UploadQueue 在同一次上传从排队或上传中转为成功时才报告 upload。选择文件和 100% 进度都不能代表上传成功。下载完成由宿主确认后调用 notifyCompanion(scope, "download")。',
      'Bind scope to a form or workspace element. The nearest bound area receives a fixed event for Alert, Result, a visible Toast or Notification, including the holder of useNotification. Progress reacts only to explicit success or error. Spin, LoadingOverlay, a loading Button and Empty can respond too. CopyButton reports copied only after a successful write and error on failure. UploadQueue needs the same pending attempt to transition to success. File selection and 100% progress alone do not confirm an upload. After confirming a download, call notifyCompanion(scope, "download").',
    ),
    t(
      'PasswordInput、原生密码框和 data-au-sensitive 标记的区域只按焦点变化触发遮眼，不读取内容、长度或按键。进入时播出一次，保持最后的遮眼姿态，离开后恢复。不要把 password 传给 notifyCompanion，也不要把密码或剪贴板资料放进事件、日志或动作参数。手动点播同名片段仅预览美术。',
      'PasswordInput, native password fields and a data-au-sensitive region use focus changes only. The companion does not read values, lengths or keystrokes. It plays once, holds the covered pose and releases it on blur. Do not send password to notifyCompanion. Keep secrets out of events, logs and action props. A manual password clip previews only the artwork.',
    ),
    t('## 可信 PNG 创作稿', '## Trusted local PNG artwork'),
    t(
      '应用已审核的角色稿可通过 skin.motion 提供当前比例的 PNG 图集。包含有效扩展动作的比例才支持点播。旧版基础动作继续跟随事件。只要提供 skin，播放器就不再读 actionSet。禁止将陌生文件的路径、样式、回调或模型文本传入 skin。',
      'For trusted local drafts, provide PNG sheets on skin.motion. A proportion needs a valid extended clip to accept manual requests. Older tracks keep their event-based behavior. Supplying skin bypasses actionSet. Never pass untrusted paths, styles, callbacks or model output to skin.',
    ),
    t('## 触发与中断', '## Playback and interruptions'),
    t(
      '每次点播传入 name 和新的 requestId。请求结果包括 finished、interrupted 和 unavailable。缺少资源时保留待机或静态造型。拖动、休眠、收起或离屏会打断已经开始的点播。暂停保留帧位置，关闭 motion 或系统减少动效会释放动画。表单联动要传入 scope，仅在实际保存成功后调用 notifyCompanion(scope, "saved")。点播本身不触发保存或校验。',
      'Send a new requestId with the name for each play. Outcomes are finished, interrupted and unavailable. Missing assets fall back to idle or a still portrait. Dragging, resting, minimizing and leaving the viewport interrupt active playback. Pause preserves the frame. Disabling motion or requesting reduced motion releases it. Pass scope for form feedback. Call notifyCompanion(scope, "saved") only after a successful save. Playback never saves or validates a form.',
    ),
    t('## 角色包', '## Character packs'),
    t(
      '第四代 .aur 可带常用点播动作。第五代增加独立的日常与联动槽。使用 [换装抽屉](./wardrobe.md)时把它返回的 skin 和播放许可传给 DeskCompanion。使用读取器时先确认版本指纹，用户对本次版本单独允许后才传 motion={true}。有 skin 时 actionSet 不参与选图。旧版仍能读取，不能识别新格式时请更新读取器或改用旧文件。只为实际带有独立机甲素材的比例显示变身入口。',
      'Version 4 supports manual actions. Version 5 adds gesture and reaction slots. Pass the skin and motion permission from [the wardrobe](./wardrobe.md) to DeskCompanion. When managing imports yourself, check the fingerprint and obtain consent for this revision before setting motion={true}. With a skin, actionSet is ignored. Older files remain readable. Older readers can use a still pack or upgrade. Armor requires dedicated artwork for that proportion.',
    ),
    t('## 可用动作名', '## Supported action IDs'),
    [
      t('| 分组 | 名称 | 请求 name |', '| Group | Label | Request name |'),
      '| --- | --- | --- |',
      ...playerGroups.flatMap((g) =>
        g.items.map(
          (item) => '| ' + t(g.zh, g.en) + ' | ' + t(item.zh, item.en) + ' | `' + item.name + '` |',
        ),
      ),
    ].join('\n'),
  ].join('\n\n')
}
