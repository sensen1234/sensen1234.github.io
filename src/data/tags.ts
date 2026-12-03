export interface BlogTag {
  key: string;
  label: string;
  permalink: string;
  description: string;
}

/** 标签信息；路由使用 key 作为 slug。 */
export const TAGS: Record<string, BlogTag> = {
  facebook: {
    key: 'facebook',
    label: 'Facebook',
    permalink: '/facebook',
    description: 'Facebook tag description',
  },
  update: {
    key: 'update',
    label: '更新',
    permalink: '/update',
    description: '更新公告',
  },
};

export function getTag(key: string): BlogTag {
  return (
    TAGS[key] ?? {
      key,
      label: key,
      permalink: `/${key}`,
      description: '',
    }
  );
}

export function tagUrl(key: string): string {
  return `/blog/tags/${key}`;
}
