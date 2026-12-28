# 给桌宠点播动作

在已有 React 项目里，播放器使用宿主提供的本地图集或当前角色包自己的索引帧。宿主只在看得见、允许播放时加载相应动作。不要根据模型文本拼接图片路径。

## 本地图集

不传 variant 时优先标准版。只有 Q 版具备可用动作的旧皮肤默认沿用 Q 版。需要固定造型时传 variant="classic" 或 variant="chibi"。宿主可用 defaultCompanionVariant(skin, actionSet) 让比例控件与桌宠保持一致，不会开启播放权限。

准备有权使用的本地图集和描述文件，分别为每种比例传入类型约束的轨道。

图集示例为 classic.heart 对应 { src: "./my-motion/classic-heart.webp", columns: 8, rows: 6, frames: 48, fps: 18 }。本地路径以 ./ 开头，使用小写扩展名 .webp 或 .png。每个动作一张静态等格图，按行从左到右排列。单格边长 32–512，整图单边最多 4096，总像素最多 8388608。行列各 1–10，2–64 帧，6–24 fps，时长最多 8 秒。

```tsx
import { useRef, useState } from 'react'
import {
  Alert,
  Button,
  DeskCompanion,
  PasswordInput,
  Switch,
  ThemeProvider,
  type CompanionAction,
  type CompanionActionSet,
} from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Player({ set }: { set: CompanionActionSet }) {
  const next = useRef(0)
  const [action, play] = useState<CompanionAction>()
  const [paused, pause] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [scope, setScope] = useState<HTMLDivElement | null>(null)
  const [rotate, setRotate] = useState(true)
  const [warning, setWarning] = useState(0)
  return (
    <ThemeProvider locale="zh-CN">
      <DeskCompanion
        actionSet={set}
        action={action}
        idleRotation={rotate}
        scope={scope}
        playbackPaused={paused}
        onActionEnd={(result) => {
          if (result.requestId !== next.current) return
          setUnavailable(result.status === 'unavailable')
        }}
      />
      <Switch checked={rotate} onChange={setRotate}>
        随机待机
      </Switch>
      <div ref={setScope}>
        <PasswordInput aria-label="演示用密码框，请勿输入真实密码" autoComplete="off" />
        <Button onClick={() => setWarning((n) => n + 1)}>预览警告</Button>
        {warning > 0 && (
          <Alert key={warning} type="warning" closable message="示例任务即将到期" />
        )}
      </div>
      <Button
        onClick={() => {
          pause(false)
          setUnavailable(false)
          play({ name: 'heart', requestId: ++next.current })
        }}
      >
        比心
      </Button>
      <Button onClick={() => pause(!paused)}>{paused ? '继续' : '暂停'}</Button>
      {unavailable && <p role="status">当前无法播放，请检查动作资源或动效设置。</p>}
    </ThemeProvider>
  )
}
```

## 特别表演

将示例中的 heart 改为 hearing 可试侧耳倾听，sidestep 是闪身步，routine 是花影舞。routine 是播放器的点播指令，图集和角色包中只提供 routine01 到 routine10。宿主按固定顺序播放同一造型的十段，缺段或总时长超过 60 秒时返回 unavailable。暂停、继续和完成回调都以整支舞为单位。随机待机不会触发演出。

## 随机待机

idleRotation 默认关闭。传 true 后，空闲 15–35 秒时随机播放一个当前比例可用的日常动作，再回到普通待机。也可传 { minDelay: 8000, maxDelay: 16000 }，单位毫秒。每个端点限制在 3000–300000，未提供或不是有限数时取默认，次序颠倒时自动交换。可用动作轮完再洗牌，至少两个可选时避免相邻重复。点播、表单反馈、拖动与休眠优先。暂停、隐藏、关闭或减少动效时不会继续抽选。动作不代表用户状态或业务结果。

## 组件联动与密码

将 scope 绑定到表单或工作区的真实元素。只向最近的已绑定区域报告固定事件。Alert、Result、可见的 Toast 和 Notification 根据提示类型响应。useNotification 按 holder 所在位置响应。Progress 只认显式成功或错误，Spin、LoadingOverlay、加载中的 Button 和 Empty 各有反馈。CopyButton 在写入后才报告 copied，失败报告 error。UploadQueue 在同一次上传从排队或上传中转为成功时才报告 upload。选择文件和 100% 进度都不能代表上传成功。下载完成由宿主确认后调用 notifyCompanion(scope, "download")。

PasswordInput、原生密码框和 data-au-sensitive 标记的区域只按焦点变化触发遮眼，不读取内容、长度或按键。进入时播出一次，保持最后的遮眼姿态，离开后恢复。不要把 password 传给 notifyCompanion，也不要把密码或剪贴板资料放进事件、日志或动作参数。手动点播同名片段仅预览美术。

## 可信 PNG 创作稿

应用已审核的角色稿可通过 skin.motion 提供当前比例的 PNG 图集。包含有效扩展动作的比例才支持点播。旧版基础动作继续跟随事件。只要提供 skin，播放器就不再读 actionSet。禁止将陌生文件的路径、样式、回调或模型文本传入 skin。

## 触发与中断

每次点播传入 name 和新的 requestId。请求结果包括 finished、interrupted 和 unavailable。缺少资源时保留待机或静态造型。拖动、休眠、收起或离屏会打断已经开始的点播。暂停保留帧位置，关闭 motion 或系统减少动效会释放动画。表单联动要传入 scope，仅在实际保存成功后调用 notifyCompanion(scope, "saved")。点播本身不触发保存或校验。

## 角色包

第四代 .aur 可带常用点播动作。第五代增加独立的日常与联动槽。使用 [换装抽屉](./wardrobe.md)时把它返回的 skin 和播放许可传给 DeskCompanion。使用读取器时先确认版本指纹，用户对本次版本单独允许后才传 motion={true}。有 skin 时 actionSet 不参与选图。旧版仍能读取，不能识别新格式时请更新读取器或改用旧文件。只为实际带有独立机甲素材的比例显示变身入口。

## 可用动作名

| 分组 | 名称 | 请求 name |
| --- | --- | --- |
| 问候 | 挥手 | `hello` |
| 问候 | 点头点赞 | `nod` |
| 问候 | 鞠躬 | `bow` |
| 问候 | 比心 | `heart` |
| 问候 | 比耶 | `peace` |
| 问候 | 眨眼 | `wink` |
| 专注 | 敲键盘 | `typing` |
| 专注 | 托腮思考 | `think` |
| 专注 | 记笔记 | `write` |
| 专注 | 翻书 | `read` |
| 专注 | 指方向 | `point` |
| 专注 | 放纸飞机 | `send` |
| 回应 | 跳起来 | `saved` |
| 回应 | 扶额 | `invalid` |
| 回应 | 交叉手臂 | `disabled` |
| 回应 | 鼓掌 | `applause` |
| 回应 | 有主意了 | `idea` |
| 回应 | 捂嘴惊讶 | `surprise` |
| 休息 | 静静陪伴 | `idle` |
| 休息 | 听歌 | `headphones` |
| 休息 | 伸懒腰 | `stretch` |
| 休息 | 喝茶 | `tea` |
| 休息 | 打哈欠 | `yawn` |
| 休息 | 跳两步 | `dance` |
| 日常 | 扶正发结 | `ribbon` |
| 日常 | 顺顺头发 | `hair` |
| 日常 | 整理领带 | `tie` |
| 日常 | 理平袖口 | `cuffs` |
| 日常 | 转转瓷扣 | `button` |
| 日常 | 等一阵风 | `breeze` |
| 日常 | 踮脚远眺 | `skyline` |
| 日常 | 金鸡独立 | `balance` |
| 日常 | 背手轻晃 | `sway` |
| 日常 | 轻点鞋尖 | `shoes` |
| 日常 | 托脸发呆 | `daydream` |
| 日常 | 打个盹儿 | `drowsy` |
| 日常 | 有点冷 | `shiver` |
| 日常 | 扇扇凉风 | `fan` |
| 日常 | 活动手指 | `hands` |
| 日常 | 侧耳听听 | `listen` |
| 日常 | 接一片花瓣 | `petal` |
| 日常 | 小鸟来访 | `bird` |
| 日常 | 瓷上点花 | `painting` |
| 日常 | 吹个泡泡 | `bubbles` |
| 联动 | 捂眼偷瞄 | `password` |
| 联动 | 出错了 | `error` |
| 联动 | 小心一点 | `warning` |
| 联动 | 完成啦 | `success` |
| 联动 | 有新消息 | `info` |
| 联动 | 再等一会 | `loading` |
| 联动 | 没找到 | `empty` |
| 联动 | 复制一份 | `copied` |
| 联动 | 送上云端 | `upload` |
| 联动 | 接住文件 | `download` |
| 表演 | 侧耳倾听 | `hearing` |
| 表演 | 闪身步 | `sidestep` |
| 表演 | 花影舞 | `routine` |
