/**
 * 站点级信息。
 */
export const SITE = {
  title: 'sensen1234/星野米诺Mino 的博客',
  shortTitle: 'sensen1234',
  tagline: '记录想法与创作',
  description:
    'sensen1234/星野米诺Mino 的个人博客。这里记录技术、创作与生活。',
  /** 自定义域名（apex 根域）；canonical / og:url / Atom 绝对链接都由它派生 */
  url: 'https://mino.wiki',
  author: 'sensen1234',
  authorUrl: 'https://github.com/sensen1234',
  github: 'https://github.com/sensen1234',
  locale: 'zh-Hans',
  socialCard: '/img/social-card.png',
  themeColor: '#15803d',
  hero: {
    titleLead: '在这里，',
    /** 绿色标题行循环打字的多段文案：逐字打出 → 停留 → 删除 → 换下一段；
     *  首句同时用于无 JS 与 prefers-reduced-motion 下的静态展示 */
    titlePhrases: ['记录想法与创作', '遇见星野米诺Mino', '相遇创作与生活'],
    description: [
      'sensen1234/星野米诺Mino 的个人博客',
      'SenCraft服主、b站UP主、Mfuns2022&2023拜年祭参与者',
      '洛天依怎么这么可爱啊(x)',
    ],
    primaryAction: { label: '阅读博客', href: '/blog' },
    secondaryAction: { label: 'GitHub', href: 'https://github.com/sensen1234' },
  },
  footerColumns: [
    {
      title: '博客',
      items: [
        { label: '全部文章', href: '/blog' },
        { label: '归档', href: '/blog/archive' },
        { label: '标签', href: '/blog/tags' },
      ],
    },
    {
      title: '订阅',
      items: [
        { label: 'RSS', href: '/blog/rss.xml' },
        { label: 'Atom', href: '/blog/atom.xml' },
      ],
    },
    {
      title: 'GitHub',
      items: [{ label: 'sensen1234', href: 'https://github.com/sensen1234', external: true }],
    },
  ],
} as const;

