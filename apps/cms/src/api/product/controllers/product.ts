import { factories } from '@strapi/strapi';

function formatProduct(p: any, strapiBaseUrl = '') {
  if (!p) return null;

  let imageUrl = '';
  if (p.thumbnail && p.thumbnail.url) {
    imageUrl = p.thumbnail.url.startsWith('http') ? p.thumbnail.url : `${strapiBaseUrl}${p.thumbnail.url}`;
  } else if (p.gallery && p.gallery.length > 0 && p.gallery[0].url) {
    imageUrl = p.gallery[0].url.startsWith('http') ? p.gallery[0].url : `${strapiBaseUrl}${p.gallery[0].url}`;
  } else {
    imageUrl = '/products/placeholder.webp';
  }

  const categoryName = p.category?.name || (typeof p.category === 'string' ? p.category : 'Uncategorized');

  return {
    ID: p.id,
    documentId: p.documentId,
    Name: p.name,
    Description: p.description || '',
    Price: Number(p.selling_price || p.mrp || 0),
    OriginalPrice: Number(p.mrp || 0),
    Category: categoryName,
    Material: p.material || '',
    ImageURL: imageUrl,
    Stock: p.stock || 0,
    UseCase: p.search_keywords || '',
    Dimensions: p.dimensions || '',
    Weight: Number(p.weight || 0),
    SKU: p.sku || '',
    Customizable: p.customizable || false
  };
}

export default factories.createCoreController('api::product.product', ({ strapi }) => ({
  async formattedFind(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;
      const limit = ctx.query.limit ? parseInt(String(ctx.query.limit), 10) : 100;
      const offset = ctx.query.offset ? parseInt(String(ctx.query.offset), 10) : 0;

      const products = await strapi.documents('api::product.product').findMany({
        populate: ['thumbnail', 'gallery', 'category'],
        sort: ['featured_order:asc', 'id:asc'],
        limit
      });

      const formatted = products.map(p => formatProduct(p, strapiBaseUrl));

      return ctx.send({
        success: true,
        count: formatted.length,
        total: formatted.length,
        has_more: false,
        data: formatted
      });
    } catch (err: any) {
      console.error('Error in formattedFind products:', err);
      return ctx.send({ success: false, error: err.message, data: [] });
    }
  },

  async combos(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;

      const products = await strapi.documents('api::product.product').findMany({
        populate: ['thumbnail', 'gallery', 'category'],
        filters: {
          category: {
            name: {
              $eq: 'Combos'
            }
          }
        },
        sort: ['featured_order:asc', 'id:asc']
      });

      const formatted = products.map(p => formatProduct(p, strapiBaseUrl));

      return ctx.send({
        success: true,
        count: formatted.length,
        data: formatted
      });
    } catch (err: any) {
      console.error('Error in combos products:', err);
      return ctx.send({ success: false, error: err.message, data: [] });
    }
  },

  async formattedFindOne(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;
      const { id } = ctx.params;

      let product = await strapi.documents('api::product.product').findOne({
        documentId: id,
        populate: ['thumbnail', 'gallery', 'category']
      });

      if (!product && !isNaN(Number(id))) {
        const found = await strapi.documents('api::product.product').findFirst({
          filters: { id: Number(id) },
          populate: ['thumbnail', 'gallery', 'category']
        });
        product = found;
      }

      if (!product) {
        const foundBySku = await strapi.documents('api::product.product').findFirst({
          filters: { sku: id },
          populate: ['thumbnail', 'gallery', 'category']
        });
        product = foundBySku;
      }

      if (!product) {
        ctx.status = 404;
        return ctx.send({ success: false, error: 'Product not found' });
      }

      return ctx.send({
        success: true,
        data: formatProduct(product, strapiBaseUrl)
      });
    } catch (err: any) {
      console.error('Error in formattedFindOne product:', err);
      return ctx.send({ success: false, error: err.message });
    }
  }
}));
