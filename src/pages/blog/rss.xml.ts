import { marked } from 'marked';
import type { APIRoute } from 'astro';
import rss from '@astrojs/rss';
import { SITE } from '../../data/site';
import { getPosts, postDescription, postTags, postTitle, postUrl } from '../../lib/blog';

function feedHtml(markdown: string): string {
  const source = markdown
    .replace(/^import\s.+$/gm, '')
    .replace(/<Admonition([^>]*)>/g, '<div class="theme-admonition admonition alert alert--success"><div class="admonition-content">')
    .replace(/<\/Admonition>/g, '</div></div>')
    .replace(/<div data-blog-truncate><\/div>/g, '');
  return (marked.parse(source, { async: false }) as string).replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/, "").replace(/<div data-blog-truncate[^>]*><\/div>/g, "");
}

export const GET: APIRoute = async (context) => {
  const posts = await getPosts();
  const blogUrl = new URL('/blog', context.site ?? SITE.url);
  return rss({
    title: SITE.title,
    description: SITE.description,
    site: blogUrl,
    items: await Promise.all(
      posts.map(async (post) => ({
        title: postTitle(post),
        pubDate: post.data.date,
        description: postDescription(post),
        link: postUrl(post),
        content: feedHtml(post.body ?? ''),
        categories: postTags(post).map((tag) => tag.label),
        customData: `<dc:creator>${SITE.author}</dc:creator>`,
      })),
    ),
    xmlns: {
      dc: 'http://purl.org/dc/elements/1.1/',
    },
    customData: '<language>zh-Hans</language>',
    stylesheet: '/blog/rss.xsl',
    trailingSlash: false,
  });
};

