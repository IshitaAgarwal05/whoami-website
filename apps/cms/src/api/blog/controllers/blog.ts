import { factories } from '@strapi/strapi';

function formatBlogPost(b: any, strapiBaseUrl = '') {
  if (!b) return null;

  let imageUrl = '';
  if (b.image && b.image.url) {
    imageUrl = b.image.url.startsWith('http') ? b.image.url : `${strapiBaseUrl}${b.image.url}`;
  } else {
    imageUrl = '/products/grogu/grogu-1.webp';
  }

  return {
    id: b.slug,
    slug: b.slug,
    title: b.title,
    category: b.category || 'Collectibles',
    excerpt: b.excerpt || '',
    content: b.content || '',
    image: imageUrl,
    date: b.date || (b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Recent'),
    tags: b.tags || [],
    readingTime: b.reading_time || '3 min read',
    wordpressPostId: b.wordpressPostId || null,
    wordpressPostUrl: b.wordpressPostUrl || null
  };
}

export default factories.createCoreController('api::blog.blog', ({ strapi }) => ({
  async formattedList(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;
      const posts = await strapi.documents('api::blog.blog').findMany({
        populate: ['image'],
        sort: ['createdAt:desc'],
        limit: 100
      });

      const formatted = posts.map(p => formatBlogPost(p, strapiBaseUrl));

      return ctx.send({
        success: true,
        count: formatted.length,
        data: formatted
      });
    } catch (err: any) {
      console.error('Error in formattedList blog:', err);
      return ctx.send({ success: false, error: err.message, data: [] });
    }
  },

  async formattedFindOne(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;
      const { slug } = ctx.params;

      const post = await strapi.documents('api::blog.blog').findFirst({
        filters: { slug },
        populate: ['image']
      });

      if (!post) {
        ctx.status = 404;
        return ctx.send({ success: false, error: 'Article not found' });
      }

      const formatted = formatBlogPost(post, strapiBaseUrl);

      // Fetch up to 3 related posts (same category or recent)
      const relatedDocs = await strapi.documents('api::blog.blog').findMany({
        filters: {
          slug: { $ne: slug }
        },
        populate: ['image'],
        limit: 3
      });

      const related = relatedDocs.map(r => formatBlogPost(r, strapiBaseUrl));

      return ctx.send({
        success: true,
        data: formatted,
        related
      });
    } catch (err: any) {
      console.error('Error in formattedFindOne blog:', err);
      return ctx.send({ success: false, error: err.message });
    }
  }
}));
