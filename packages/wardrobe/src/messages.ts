// Raised while reading a file whose structure or values break the format. The
// reader cannot repair it, so one plain message serves them all.
const damaged = new Set(
  (
    'ARRAY COLOR DEPTH DIMENSIONS DUPLICATE ENUM FIELDS FORMAT JSON LENGTH MOTION_IDLE MOTION_INDICES ' +
    'MOTION_PALETTE MOTION_TIMING PIXELS SLOTS TEXT TRANSPARENT'
  ).split(' '),
)
export function failure(code: string, translate: (zh: string, en: string) => string) {
  if (damaged.has(code))
    return translate(
      '这份角色包不完整或内容有误，没有打开。请向作者要一份修正过的文件。',
      'This pack is incomplete or contains invalid data, so it was not opened. Ask the author for a corrected file.',
    )
  const error: Record<string, [string, string]> = {
    MAGIC: [
      '这不是可识别的角色包。请确认选中的是 .aur 文件，或向作者确认这个版本是否受支持。',
      'This is not a recognizable character pack. Choose a .aur file, or ask the author whether this version is supported.',
    ],
    CRYPTO: [
      '当前环境暂时无法校验角色包。请保留原文件，改用 HTTPS，或在运行站点的电脑上打开本机地址。换地址后可能需要重新导入。',
      'Packs cannot be verified in this environment. Keep the original file and use HTTPS, or open the local address on the computer that runs the site. You may have to import again at another address.',
    ],
    INSTALLED_UNVERIFIED: [
      '现在无法读取已安装的角色包，数据没有删除。请用安装时的地址重新打开站点，再重新读取。不要清除浏览器数据。',
      'Installed packs cannot be read right now. Nothing was deleted. Open the site at the address you installed them from and refresh the list. Do not clear the browser data.',
    ],
    DIRECTORY_ENTRY: ['此版本已下架或不在目录中。', 'This edition is not listed.'],
    DIRECTORY_CONTEXT: [
      '请通过 HTTPS 或本机开发服务器打开站点。',
      'Use HTTPS or a local development server.',
    ],
    DIRECTORY_UNAVAILABLE: [
      '无法从本站获取这份文件。请稍后重试或导入本地副本。',
      'The file is unavailable. Retry or import a local copy.',
    ],
    DIRECTORY_LENGTH: [
      '下载长度与目录记录不符，已停止读取。',
      'The file size differs from the catalog. Download stopped.',
    ],
    DIRECTORY_CHANGED: [
      '内容和目录记录不一致，已保留原外观。',
      'The downloaded content does not match this edition. Your look is unchanged.',
    ],
    DIRECTORY_TIMEOUT: ['获取文件超时。请重新预览。', 'The download timed out. Try again.'],
    SIZE: [
      '文件为空或超出大小限制。请选择 16 MiB 以内的 .aur 文件。',
      'Choose a nonempty .aur file up to 16 MiB.',
    ],
    REQUIRED: [
      '包需要新版基座支持的能力。请向作者询问兼容版本。',
      'This pack needs additional capabilities. Ask for a compatible edition.',
    ],
    SCHEMA: ['无法读取此版本的角色包。', 'This pack format is not supported.'],
    CHECKSUM: [
      '文件校验未通过，请重新获取原文件。',
      'The file failed integrity checks. Get the original again.',
    ],
    CONTRAST: ['有文字或焦点难以辨认。请作者复核色对。', 'Some text or focus indicators lack contrast.'],
    POLARITY: [
      '文字和底色的深浅与这个模式相反。请作者复核色对。',
      'Text and background are inverted for this mode. The author needs to revise the colors.',
    ],
    CAPABILITY: [
      '包声明的功能与内容对不上。请向作者要一份修正过的文件。',
      'The declared features do not match the content. Ask the author for a corrected file.',
    ],
    VIVID_PAIR: [
      '请作者调整过于鲜艳的红蓝文字。',
      'The author needs to revise the vivid red and blue combination.',
    ],
    RADIUS: ['圆角应为 2 到 20 之间的整数。', 'Radius must be an integer from 2 to 20.'],
    VERSION_CONFLICT: [
      '已有同名同版本的不同内容。请核对来源和版本。',
      'A different file has the same identity and version. Check the source.',
    ],
    DOWNGRADE: [
      '此文件版本较早，已保留当前版本。如有备份，可从已安装列表回退。',
      'This file is older. Your current version is unchanged. If a backup exists, restore it from the installed list.',
    ],
    STALE: [
      '文件、版本或搭配发生了变化，请核对当前列表再操作。',
      'The file, version or selection changed. Review the current list before continuing.',
    ],
    BROWSER_CONFLICT: [
      '此浏览器已保存不同的角色包或搭配，没有覆盖任何内容。请先导出本页想保留的包，再从新标签页的“保存位置”打开浏览器收藏。',
      'This browser already has a different collection or selection. Nothing was overwritten. Export any packs you want to keep. In a fresh tab, open the saved collection under Storage.',
    ],
    NO_COMPANION: [
      '这份角色包只有配色，请选择其他桌宠。',
      'This pack only has colors. Choose a different companion.',
    ],
    NOT_FOUND: ['找不到这份角色包，请重新打开已安装列表。', 'Pack not found. Reopen the installed list.'],
    NO_ROLLBACK: [
      '找不到可用的上一版。请重新预览当前版本。',
      'There is no working backup. Preview the current version again.',
    ],
    CLOSED: [
      '收藏已关闭，请重新打开角色包抽屉。',
      'The collection is closed. Reopen the character drawer.',
    ],
    REVOKED: ['此版本已被停用，请联系发布者。', 'This version was withdrawn. Contact its publisher.'],
    STORAGE_UNAVAILABLE: [
      '暂时无法访问浏览器存储。请重新读取，或在没有已装记录时切换到临时模式。',
      'Browser storage is unavailable. Refresh the list or use memory mode with an empty collection.',
    ],
    STORAGE_INVALID: [
      '本机目录损坏，无法确认已装版本。请保留原文件并重新读取。',
      'The local catalog is unreadable. Keep your original files and retry.',
    ],
    LIMIT: ['已达本地容量或数量上限，请先移除不用的包。', 'Remove an unused pack to free space.'],
  }
  const [zh, en] = Object.hasOwn(error, code)
    ? error[code]
    : [
        '无法完成这一步，请核对文件与当前版本后重试。',
        'This action failed. Check the file and the current version before retrying.',
      ]
  return translate(zh, en)
}
