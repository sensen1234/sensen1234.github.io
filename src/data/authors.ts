export interface Author {
  key: string;
  name: string;
  title: string;
  url: string;
  imageUrl: string;
  page: boolean;
  socials: { github?: string };
}

/** 作者信息；key 同时用作路由标识。 */
export const AUTHORS: Record<string, Author> = {
  sensen1234: {
    key: 'sensen1234',
    name: 'sensen1234/星野米诺Mino',
    title: 'SenCraft服主、b站UP主、Mfuns2022&2023拜年祭参与者',
    url: 'https://github.com/sensen1234',
    imageUrl: '/img/avatar.jpg',
    page: true,
    socials: {
      github: 'sensen1234',
    },
  },
};

/** 作者页 slug：在小写字母与数字之间插入连字符（sensen1234 → sensen-1234）。 */
export function authorPageSlug(key: string): string {
  return key.replace(/([a-z])(\d)/gi, '$1-$2').toLowerCase();
}

export function getAuthor(key: string): Author {
  return AUTHORS[key] ?? AUTHORS.sensen1234;
}

export function authorUrl(author: Author): string {
  return `/blog/authors/${authorPageSlug(author.key)}`;
}
