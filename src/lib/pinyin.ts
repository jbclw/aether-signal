/** 命令面板的拼音首字母关键词（按命令 id 映射，避免引入拼音库） */
export const COMMAND_PINYIN: Record<string, string> = {
  'n-hero-anchor': 'qw db',
  'n-chronos': 'qw sj chronos',
  'n-pulse': 'qw xt pulse',
  'n-notes': 'qw sj notes',
  'n-focus': 'qw zz focus',
  'n-ambient': 'qw hj ambient',
  'n-tasks': 'qw rw tasks',
  'n-synth': 'qw hcsc synth',
  'n-orbit': 'qw xggd orbit',
  'n-prism': 'qw gcsys prism',
  'a-lime': 'zts yss',
  'a-cyan': 'zts yss',
  'a-magenta': 'zts yss',
  'a-amber': 'zts yss',
  't-grid': 'wgdw wg',
  't-scan': 'smx',
  't-bg': 'bj ltg ll wl',
  't-hud': 'xn xnhud',
  't-reactive': 'yplx yp',
  't-lang': 'yy qhyy',
  'act-focus-25': 'zz fqz 25',
  'act-focus-toggle': 'zz zt jx',
  'act-focus-fullscreen': 'zz qp',
  'act-note': 'sj xj',
  'act-music-toggle': 'yy bf zt',
  'act-music-next': 'yy xys',
  'act-music-prev': 'yy sys',
  'act-export': 'dc bf sj',
  'act-synth-toggle': 'hcsc hc yyz',
  'act-task-new': 'rw xj rw',
  'act-reset-layout': 'hf bj hf sd',
  about: 'gy about',
  music: 'yy bfq music',
  help: 'bz kjj help',
}

export function pinyinForCommand(id: string): string {
  return COMMAND_PINYIN[id] ?? ''
}

/** 查询是否匹配某条命令的拼音首字母（空查询返回 true） */
export function matchesCommandPinyin(id: string, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return pinyinForCommand(id).toLowerCase().includes(q)
}
