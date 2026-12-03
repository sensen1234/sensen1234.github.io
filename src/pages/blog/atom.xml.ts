import { marked } from 'marked';
import type { APIRoute } from 'astro';
import { SITE } from '../../data/site';
import { getPosts, postDescription, postTags, postTitle, postUrl } from '../../lib/blog';
import { absoluteUrl, cdata, escapeXml } from '../../lib/xml';

function feedHtml(markdown: string): string {
  const source = markdown
    .replace(/^import\s.+$/gm, '')
    .replace(/<Admonition([^>]*)>/g, '<div class="theme-admonition admonition alert alert--success"><div class="admonition-content">')
    .replace(/<\/Admonition>/g, '</div></div>')
    .replace(/<div data-blog-truncate><\/div>/g, '');
  return (marked.parse(source, { async: false }) as string).replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/, "").replace(/<div data-blog-truncate[^>]*><\/div>/g, "");
}

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const updated = posts[0]?.data.date ?? new Date();
  const feedUrl = absoluteUrl('/blog/atom.xml');
  const blogUrl = absoluteUrl('/blog');

  const entries = await Promise.all(
    posts.map(async (post) => {
      const url = absoluteUrl(postUrl(post));
      const tags = postTags(post)
        .map((tag) => `<category term="${escapeXml(tag.label)}" label="${escapeXml(tag.label)}" />`)
        .join('\n    ');
      return `  <entry>
    <title type="html">${cdata(postTitle(post))}</title>
    <id>${escapeXml(url)}</id>
    <link href="${escapeXml(url)}" />
    <updated>${post.data.date.toISOString()}</updated>
    <summary type="html">${cdata(postDescription(post))}</summary>
    <content type="html">${cdata(feedHtml(post.body ?? ''))}</content>
    <author>
      <name>${escapeXml(SITE.author)}</name>
      <uri>${escapeXml(SITE.authorUrl)}</uri>
    </author>
    ${tags}
  </entry>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="utf-8"?><?xml-stylesheet type="text/xsl" href="/blog/atom.xsl"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${SITE.locale}">
  <id>${escapeXml(blogUrl)}</id>
  <title>${escapeXml(SITE.title)}</title>
  <updated>${updated.toISOString()}</updated>
  <generator>Astro</generator>
  <link rel="alternate" href="${escapeXml(blogUrl)}" />
  <link rel="self" href="${escapeXml(feedUrl)}" />
  <subtitle>${escapeXml(SITE.description)}</subtitle>
  <icon>${escapeXml(absoluteUrl('/img/favicon.png'))}</icon>
${entries.join('\n')}
</feed>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
    },
  });
};

