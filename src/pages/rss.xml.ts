import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf()
  );

  return rss({
    title: '天顶雨 · ZenithRains',
    description: '张睿溢的随笔、读书与音乐札记。',
    site: context.site ?? 'https://zenithrains.github.io',
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.summary ?? post.data.subtitle ?? '',
      link: `/posts/${post.id}/`,
    })),
  });
}
