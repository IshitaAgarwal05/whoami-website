import { factories } from '@strapi/strapi';

function buildVariantGroup(product: any, variants: any[]) {
  if (!variants || variants.length === 0) return null;

  const isMulti = variants.some(v => v.variant_type === 'multi');
  if (isMulti) {
    const designs = variants.filter(v => v.variant_type === 'multi').map(v => ({
      id: v.metadata?.design_id || v.name.toLowerCase().replace(/\s+/g, '-'),
      name: v.name,
      image: v.image_url || null,
      price: Number(v.price),
      originalPrice: v.original_price ? Number(v.original_price) : null
    }));

    const colors = [
      { id: 'black', name: 'Black', hex: '#171717', border: 'rgba(255, 255, 255, 0.35)' },
      { id: 'white', name: 'White', hex: '#FFFFFF', border: 'rgba(255, 255, 255, 0.4)' },
      { id: 'yellow', name: 'Yellow', hex: '#FACC15' }
    ];

    return {
      type: 'multi',
      designs,
      colors
    };
  }

  const primaryType = variants[0]?.variant_type || 'edition';
  const label = primaryType === 'size' ? 'Choose Size:' :
                primaryType === 'color' ? 'Choose Color:' : 'Choose Edition:';

  const items = variants.map(v => ({
    id: v.id || `${product.id}-${v.name.toLowerCase().replace(/\s+/g, '-')}`,
    name: v.name,
    fullName: v.full_name || `${product.name} (${v.name})`,
    price: Number(v.price),
    originalPrice: v.original_price ? Number(v.original_price) : null,
    stock: v.stock ?? 10,
    colorHex: v.color_hex || null,
    colorBorder: v.color_border || null,
    image: v.image_url || null,
    badge: v.badge || null,
    description: v.description || '',
    isDefault: Boolean(v.is_default),
    variantType: v.variant_type
  }));

  return {
    type: primaryType,
    label,
    items
  };
}

function matchVariantsForProduct(product: any, allVariants: any[]) {
  if (!allVariants || allVariants.length === 0) return [];
  const pId = product.id;
  const pSku = product.sku ? String(product.sku).trim().toLowerCase() : '';
  const pName = product.name ? String(product.name).trim().toLowerCase() : '';

  return allVariants.filter(v => {
    if (v.product_id && v.product_id === pId) return true;
    if (pSku && v.product_sku && String(v.product_sku).trim().toLowerCase() === pSku) return true;
    if (v.product_name && pName && (
      pName.includes(v.product_name.toLowerCase()) || 
      v.product_name.toLowerCase().includes(pName)
    )) return true;
    return false;
  });
}

function matchOffersForProduct(product: any, allOffers: any[]) {
  if (!allOffers || allOffers.length === 0) return [];
  const pId = product.id;
  const pSku = product.sku ? String(product.sku).trim().toLowerCase() : '';
  const pName = product.name ? String(product.name).trim().toLowerCase() : '';

  return allOffers.filter(o => {
    if (o.product_id && o.product_id === pId) return true;
    if (pSku && o.product_sku && String(o.product_sku).trim().toLowerCase() === pSku) return true;
    if (o.product_name && pName && (
      pName.includes(o.product_name.toLowerCase()) || 
      o.product_name.toLowerCase().includes(pName)
    )) return true;
    return false;
  });
}

function formatProduct(p: any, strapiBaseUrl = '', allVariants: any[] = [], allOffers: any[] = []) {
  if (!p) return null;

  let imageUrl = '';
  if (p.thumbnail && p.thumbnail.url) {
    imageUrl = p.thumbnail.url.startsWith('http') ? p.thumbnail.url : `${strapiBaseUrl}${p.thumbnail.url}`;
  } else if (p.gallery && p.gallery.length > 0 && p.gallery[0].url) {
    imageUrl = p.gallery[0].url.startsWith('http') ? p.gallery[0].url : `${strapiBaseUrl}${p.gallery[0].url}`;
  } else if (p.image_url) {
    imageUrl = p.image_url;
  } else {
    imageUrl = '/products/placeholder.webp';
  }

  const categoryName = p.category?.name || (typeof p.category === 'string' ? p.category : 'Uncategorized');

  const matchedVariants = matchVariantsForProduct(p, allVariants);
  const matchedOffers = matchOffersForProduct(p, allOffers);
  const variantGroup = buildVariantGroup(p, matchedVariants);

  const defaultVariant = matchedVariants.find(v => v.is_default);

  return {
    ID: p.id,
    documentId: p.documentId,
    Name: p.name,
    Description: p.description || '',
    Price: defaultVariant ? Number(defaultVariant.price) : Number(p.selling_price || p.mrp || 0),
    OriginalPrice: defaultVariant && defaultVariant.original_price ? Number(defaultVariant.original_price) : Number(p.mrp || 0),
    Category: categoryName,
    Material: p.material || '',
    ImageURL: imageUrl,
    Stock: p.stock || 0,
    UseCase: p.search_keywords || '',
    Dimensions: p.dimensions || '',
    Weight: Number(p.weight || 0),
    SKU: p.sku || '',
    Customizable: p.customizable || false,
    variants: matchedVariants.map(v => ({
      id: v.id,
      name: v.name,
      fullName: v.full_name || `${p.name} (${v.name})`,
      price: Number(v.price),
      originalPrice: v.original_price ? Number(v.original_price) : null,
      stock: v.stock ?? 10,
      variantType: v.variant_type,
      colorHex: v.color_hex,
      colorBorder: v.color_border,
      image: v.image_url,
      badge: v.badge,
      description: v.description,
      isDefault: Boolean(v.is_default),
      metadata: v.metadata || {}
    })),
    variant_group: variantGroup,
    offers: matchedOffers.map(o => ({
      id: o.id,
      title: o.title,
      tagline: o.tagline,
      badge: o.badge,
      description: o.description,
      discountPercentage: o.discount_percentage
    })),
    offer: matchedOffers[0] || null
  };
}

export default factories.createCoreController('api::product.product', ({ strapi }) => ({
  async formattedFind(ctx) {
    try {
      const strapiBaseUrl = `${ctx.request.protocol}://${ctx.request.host}`;
      const limit = ctx.query.limit ? parseInt(String(ctx.query.limit), 10) : 100;
      const offset = ctx.query.offset ? parseInt(String(ctx.query.offset), 10) : 0;

      const [products, variantsRes, offersRes] = await Promise.all([
        strapi.documents('api::product.product').findMany({
          populate: ['thumbnail', 'gallery', 'category'],
          sort: ['featured_order:asc', 'id:asc'],
          limit
        }),
        strapi.db.connection.raw(`SELECT * FROM tx_product_variants ORDER BY display_order ASC, price ASC`),
        strapi.db.connection.raw(`SELECT * FROM tx_product_offers WHERE is_active = true`)
      ]);

      const allVariants = variantsRes.rows || [];
      const allOffers = offersRes.rows || [];

      const formatted = products.map(p => formatProduct(p, strapiBaseUrl, allVariants, allOffers));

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

      const [products, variantsRes, offersRes] = await Promise.all([
        strapi.documents('api::product.product').findMany({
          populate: ['thumbnail', 'gallery', 'category'],
          filters: {
            category: {
              name: {
                $eq: 'Combos'
              }
            }
          },
          sort: ['featured_order:asc', 'id:asc']
        }),
        strapi.db.connection.raw(`SELECT * FROM tx_product_variants ORDER BY display_order ASC, price ASC`),
        strapi.db.connection.raw(`SELECT * FROM tx_product_offers WHERE is_active = true`)
      ]);

      const allVariants = variantsRes.rows || [];
      const allOffers = offersRes.rows || [];

      const formatted = products.map(p => formatProduct(p, strapiBaseUrl, allVariants, allOffers));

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

      const [variantsRes, offersRes] = await Promise.all([
        strapi.db.connection.raw(
          `SELECT * FROM tx_product_variants WHERE product_id = ? OR product_sku = ? ORDER BY display_order ASC, price ASC`,
          [product.id, product.sku || '']
        ),
        strapi.db.connection.raw(
          `SELECT * FROM tx_product_offers WHERE (product_id = ? OR product_sku = ?) AND is_active = true`,
          [product.id, product.sku || '']
        )
      ]);

      return ctx.send({
        success: true,
        data: formatProduct(product, strapiBaseUrl, variantsRes.rows || [], offersRes.rows || [])
      });
    } catch (err: any) {
      console.error('Error in formattedFindOne product:', err);
      return ctx.send({ success: false, error: err.message });
    }
  },

  async getVariants(ctx) {
    try {
      const { id } = ctx.params;
      const res = await strapi.db.connection.raw(
        `SELECT * FROM tx_product_variants WHERE product_id = ? OR product_sku = ? ORDER BY display_order ASC, price ASC`,
        [isNaN(Number(id)) ? 0 : Number(id), id]
      );
      return ctx.send({ success: true, count: res.rows?.length || 0, data: res.rows || [] });
    } catch (err: any) {
      return ctx.send({ success: false, error: err.message });
    }
  },

  async getOffers(ctx) {
    try {
      const { id } = ctx.params;
      const res = await strapi.db.connection.raw(
        `SELECT * FROM tx_product_offers WHERE (product_id = ? OR product_sku = ?) AND is_active = true`,
        [isNaN(Number(id)) ? 0 : Number(id), id]
      );
      return ctx.send({ success: true, data: res.rows || [] });
    } catch (err: any) {
      return ctx.send({ success: false, error: err.message });
    }
  }
}));
