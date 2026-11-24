import type { Core } from '@strapi/strapi';

export async function initProductVariantsAndOffers(strapi: Core.Strapi) {
  try {
    console.log('📦 Initializing Product Variants & Offers Schema (tx_product_variants, tx_product_offers)...');

    // 1. Create tx_product_variants table
    await strapi.db.connection.raw(`
      CREATE TABLE IF NOT EXISTS tx_product_variants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id INTEGER,
        product_sku VARCHAR(100),
        product_name VARCHAR(255),
        variant_type VARCHAR(50) NOT NULL, -- 'size', 'color', 'edition', 'multi'
        name VARCHAR(100) NOT NULL,
        full_name VARCHAR(255),
        price DECIMAL(10, 2) NOT NULL,
        original_price DECIMAL(10, 2),
        stock INTEGER DEFAULT 10,
        color_hex VARCHAR(50),
        color_border VARCHAR(100),
        image_url TEXT,
        badge VARCHAR(100),
        description TEXT,
        is_default BOOLEAN DEFAULT false,
        display_order INTEGER DEFAULT 0,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_variant_product_id ON tx_product_variants(product_id);
      CREATE INDEX IF NOT EXISTS idx_variant_product_sku ON tx_product_variants(product_sku);
      CREATE INDEX IF NOT EXISTS idx_variant_type ON tx_product_variants(variant_type);
    `);

    // 2. Create tx_product_offers table
    await strapi.db.connection.raw(`
      CREATE TABLE IF NOT EXISTS tx_product_offers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id INTEGER,
        product_sku VARCHAR(100),
        product_name VARCHAR(255),
        title VARCHAR(255) NOT NULL,
        tagline VARCHAR(255),
        badge VARCHAR(100) DEFAULT 'Special Offer',
        description TEXT,
        discount_percentage INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        conditions JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_offers_product_id ON tx_product_offers(product_id);
      CREATE INDEX IF NOT EXISTS idx_offers_product_sku ON tx_product_offers(product_sku);
      CREATE INDEX IF NOT EXISTS idx_offers_active ON tx_product_offers(is_active);
    `);

    // 3. Ensure Chota Pandit exists in products table
    const existingPandit = await strapi.db.connection.raw(`
      SELECT id, name, sku FROM products WHERE name ILIKE '%chota pandit%' OR sku = '48' LIMIT 1;
    `);

    let panditId = existingPandit.rows?.[0]?.id;
    if (!panditId) {
      console.log('🌱 Seeding Chota Pandit Incense Stick Holder into products table...');
      const insertResult = await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at, published_at
        ) VALUES (
          'chota-pandit-doc-' || substring(gen_random_uuid()::text, 1, 8),
          'Chota Pandit Incense Stick Holder',
          'chota-pandit-incense-stick-holder',
          'Bring home Bollywood''s most unforgettable comedy character with our Chota Pandit Incense Stick Holder. Detailed with his iconic orange hue, yellow garland, and quirky posture, this piece holds standard agarbatti sticks while adding an instant smile to your desk, home temple, or bookshelf. Available as a standalone collectible or with a matching ash catcher tray.',
          499.00,
          699.00,
          '48',
          10,
          'PLA',
          'Work desk, meditation corner, quirky home decor, housewarming & festive gifts.',
          'published',
          false,
          NOW(),
          NOW(),
          NOW()
        ) RETURNING id;
      `);
      panditId = insertResult.rows?.[0]?.id;

      // Insert draft row for Strapi document service compatibility
      await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at
        ) SELECT document_id, name, slug, description, selling_price, mrp, sku, stock, material, search_keywords, 'published', false, NOW(), NOW()
        FROM products WHERE id = ?;
      `, [panditId]);

      // Link to Collectibles category
      const catRes = await strapi.db.connection.raw(`SELECT id FROM categorys WHERE name ILIKE '%collectibles%' LIMIT 1;`);
      const catId = catRes.rows?.[0]?.id;
      if (catId && panditId) {
        await strapi.db.connection.raw(`
          INSERT INTO products_category_lnk (product_id, category_id)
          VALUES (?, ?) ON CONFLICT DO NOTHING;
        `, [panditId, catId]);
      }
    }

    // 4. Ensure Flower Keychain exists in products table
    const existingFlower = await strapi.db.connection.raw(`
      SELECT id, name, sku FROM products WHERE name ILIKE '%flower keychain%' OR sku = '54' LIMIT 1;
    `);
    let flowerId = existingFlower.rows?.[0]?.id;
    if (!flowerId) {
      console.log('🌱 Seeding Flower Keychain into products table...');
      const insertResult = await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at, published_at
        ) VALUES (
          'flower-kc-doc-' || substring(gen_random_uuid()::text, 1, 8),
          'Handcrafted Flower Keychain',
          'flower-keychain',
          'Delicately sculpted flower keychain featuring handcrafted petals and resilient design for keys and bags.',
          199.00,
          299.00,
          '54',
          15,
          'PLA',
          'Floral keychain, aesthetic bag charm, daily carry accessory',
          'published',
          false,
          NOW(),
          NOW(),
          NOW()
        ) RETURNING id;
      `);
      flowerId = insertResult.rows?.[0]?.id;

      // Insert draft row for Strapi document service compatibility
      await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at
        ) SELECT document_id, name, slug, description, selling_price, mrp, sku, stock, material, search_keywords, 'published', false, NOW(), NOW()
        FROM products WHERE id = ?;
      `, [flowerId]);
      const catRes = await strapi.db.connection.raw(`SELECT id FROM categorys WHERE name ILIKE '%keychains%' LIMIT 1;`);
      const catId = catRes.rows?.[0]?.id;
      if (catId && flowerId) {
        await strapi.db.connection.raw(`
          INSERT INTO products_category_lnk (product_id, category_id)
          VALUES (?, ?) ON CONFLICT DO NOTHING;
        `, [flowerId, catId]);
      }
    }

    // 5. Ensure Heart Bookmark (Plain & Designer) exist in products table
    const existingHeartPlain = await strapi.db.connection.raw(`
      SELECT id, name, sku FROM products WHERE name ILIKE '%heart bookmark%' AND name NOT ILIKE '%designer%' LIMIT 1;
    `);
    let heartPlainId = existingHeartPlain.rows?.[0]?.id;
    if (!heartPlainId) {
      console.log('🌱 Seeding Heart Bookmark (Plain) into products table...');
      const insertResult = await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at, published_at
        ) VALUES (
          'heart-bm-doc-' || substring(gen_random_uuid()::text, 1, 8),
          'Heart Bookmark (Plain)',
          'heart-bookmark-plain',
          'Minimalist heart-shaped corner bookmark designed to softly embrace pages without creases.',
          149.00,
          199.00,
          '55',
          20,
          'PLA',
          'Reading accessory, booklover gift, heart bookmark',
          'published',
          false,
          NOW(),
          NOW(),
          NOW()
        ) RETURNING id;
      `);
      heartPlainId = insertResult.rows?.[0]?.id;

      // Insert draft row for Strapi document service compatibility
      await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at
        ) SELECT document_id, name, slug, description, selling_price, mrp, sku, stock, material, search_keywords, 'published', false, NOW(), NOW()
        FROM products WHERE id = ?;
      `, [heartPlainId]);
      const catRes = await strapi.db.connection.raw(`SELECT id FROM categorys WHERE name ILIKE '%book%' LIMIT 1;`);
      const catId = catRes.rows?.[0]?.id;
      if (catId && heartPlainId) {
        await strapi.db.connection.raw(`
          INSERT INTO products_category_lnk (product_id, category_id)
          VALUES (?, ?) ON CONFLICT DO NOTHING;
        `, [heartPlainId, catId]);
      }
    }

    const existingHeartDesigner = await strapi.db.connection.raw(`
      SELECT id, name, sku FROM products WHERE name ILIKE '%heart bookmark (designer)%' OR sku = '56' LIMIT 1;
    `);
    let heartDesignerId = existingHeartDesigner.rows?.[0]?.id;
    if (!heartDesignerId) {
      console.log('🌱 Seeding Heart Bookmark (Designer) into products table...');
      const insertResult = await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at, published_at
        ) VALUES (
          'heart-bm-des-doc-' || substring(gen_random_uuid()::text, 1, 8),
          'Heart Bookmark (Designer)',
          'heart-bookmark-designer',
          'Artisanal hand-painted designer heart bookmark with intricate patterns and vibrant palettes.',
          249.00,
          349.00,
          '56',
          15,
          'PLA / Hand-Painted Acrylic',
          'Designer bookmark, mandala reading accessory, painted gift',
          'published',
          false,
          NOW(),
          NOW(),
          NOW()
        ) RETURNING id;
      `);
      heartDesignerId = insertResult.rows?.[0]?.id;

      // Insert draft row for Strapi document service compatibility
      await strapi.db.connection.raw(`
        INSERT INTO products (
          document_id, name, slug, description, selling_price, mrp, sku, stock,
          material, search_keywords, status, soft_deleted, created_at, updated_at
        ) SELECT document_id, name, slug, description, selling_price, mrp, sku, stock, material, search_keywords, 'published', false, NOW(), NOW()
        FROM products WHERE id = ?;
      `, [heartDesignerId]);
      const catRes = await strapi.db.connection.raw(`SELECT id FROM categorys WHERE name ILIKE '%book%' LIMIT 1;`);
      const catId = catRes.rows?.[0]?.id;
      if (catId && heartDesignerId) {
        await strapi.db.connection.raw(`
          INSERT INTO products_category_lnk (product_id, category_id)
          VALUES (?, ?) ON CONFLICT DO NOTHING;
        `, [heartDesignerId, catId]);
      }
    }

    // 6. Seed Product Variants if none exist
    const variantCountRes = await strapi.db.connection.raw(`SELECT COUNT(*)::int as count FROM tx_product_variants;`);
    const variantCount = variantCountRes.rows?.[0]?.count || 0;

    if (variantCount === 0) {
      console.log('🌱 Seeding variants into tx_product_variants...');

      const getProd = async (sku: string, exactName: string) => {
        const res = await strapi.db.connection.raw(
          `SELECT id, name, sku FROM products WHERE sku = ? OR LOWER(name) = LOWER(?) LIMIT 1;`,
          [sku, exactName]
        );
        return res.rows?.[0];
      };

      const nimbus = await getProd('7', 'Nimbus 2000');
      const snitch = await getProd('5', 'Golden Snitch');
      const thing = await getProd('1', 'Thing Hand');
      const pandit = await getProd('48', 'Chota Pandit Incense Stick Holder');
      const flower = await getProd('54', 'Handcrafted Flower Keychain');
      const heartPlain = await getProd('55', 'Heart Bookmark (Plain)');
      const heartDesigner = await getProd('56', 'Heart Bookmark (Designer)');

      // Seed Nimbus 2000 Sizes
      if (nimbus) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, description, is_default, display_order)
          VALUES
          (?, '7', 'Nimbus 2000', 'size', 'Desk Miniature (15cm)', 'Nimbus 2000 - Desk Miniature (15cm)', 499.00, 699.00, 'Compact 15cm desktop prop with display stand', false, 1),
          (?, '7', 'Nimbus 2000', 'size', 'Standard Edition (25cm)', 'Nimbus 2000 - Standard Edition (25cm)', 899.00, 1199.00, 'Detailed 25cm broom replica with aerodynamic stand', true, 2),
          (?, '7', 'Nimbus 2000', 'size', 'Collector Edition (35cm)', 'Nimbus 2000 - Collector Edition (35cm)', 1499.00, 1999.00, 'Full-scale 35cm centerpiece with golden engravings and mahogany stand', false, 3);
        `, [nimbus.id, nimbus.id, nimbus.id]);
      }

      // Seed Golden Snitch Sizes
      if (snitch) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, description, is_default, display_order)
          VALUES
          (?, '5', 'Golden Snitch', 'size', 'Pocket Miniature (5cm)', 'Golden Snitch - Pocket Miniature (5cm)', 249.00, 349.00, 'Compact 5cm golden snitch keepsake with keychain loop', false, 1),
          (?, '5', 'Golden Snitch', 'size', 'Standard Desk Display (12cm)', 'Golden Snitch - Standard Desk Display (12cm)', 349.00, 499.00, 'Classic 12cm wingspan model with Velvet Base display stand', true, 2),
          (?, '5', 'Golden Snitch', 'size', '1:1 Life-Size Prop (20cm)', 'Golden Snitch - 1:1 Life-Size Prop (20cm)', 699.00, 999.00, 'True-to-movie 1:1 scale with feather-etched gold wings & ornate pedestal', false, 3);
        `, [snitch.id, snitch.id, snitch.id]);
      }

      // Seed Thing Hand Sizes
      if (thing) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, description, is_default, display_order)
          VALUES
          (?, '1', 'Thing Hand', 'size', 'Desk Buddy (10cm)', 'Thing Hand - Desk Buddy (10cm)', 399.00, 499.00, 'Mini 10cm desk companion with cable-holding pose', false, 1),
          (?, '1', 'Thing Hand', 'size', 'Standard Scale (14cm)', 'Thing Hand - Standard Scale (14cm)', 599.00, 699.00, 'Realistic 14cm Addams Family articulated hand replica', true, 2),
          (?, '1', 'Thing Hand', 'size', '1:1 Life-Size Prop (19cm)', 'Thing Hand - 1:1 Life-Size Prop (19cm)', 999.00, 1399.00, 'Screen-accurate 1:1 scale with hyper-detailed stitching and weighted base', false, 3);
        `, [thing.id, thing.id, thing.id]);
      }

      // Seed Chota Pandit Editions
      if (pandit) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, badge, description, is_default, display_order)
          VALUES
          (?, '48', 'Chota Pandit Incense Stick Holder', 'edition', 'Figurine Only (Without Tray)', 'Chota Pandit Incense Stick Holder (Without Tray)', 499.00, 699.00, NULL, 'Solo Collectible: Chota Pandit Agarbatti Figurine Only', true, 1),
          (?, '48', 'Chota Pandit Incense Stick Holder', 'edition', 'With Ash Catcher Tray', 'Chota Pandit Incense Stick Holder (With Ash Catcher Tray)', 699.00, 899.00, 'Diwali Festive Special', 'Complete Set: Chota Pandit Figurine + Custom Ash Catcher Tray', false, 2);
        `, [pandit.id, pandit.id]);
      }

      // Seed Flower Keychain Colors
      if (flower) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, color_hex, color_border, image_url, description, is_default, display_order)
          VALUES
          (?, '54', 'Handcrafted Flower Keychain', 'color', 'Red', 'Handcrafted Flower Keychain (Red)', 199.00, 299.00, '#EF4444', NULL, '/products/flower-kc/flower-red.webp', 'Red edition handcrafted floral keychain', true, 1),
          (?, '54', 'Handcrafted Flower Keychain', 'color', 'Blue', 'Handcrafted Flower Keychain (Blue)', 199.00, 299.00, '#3B82F6', NULL, '/products/flower-kc/flower-blue.webp', 'Blue edition handcrafted floral keychain', false, 2),
          (?, '54', 'Handcrafted Flower Keychain', 'color', 'Green', 'Handcrafted Flower Keychain (Green)', 199.00, 299.00, '#10B981', NULL, '/products/flower-kc/flower-green.webp', 'Green edition handcrafted floral keychain', false, 3),
          (?, '54', 'Handcrafted Flower Keychain', 'color', 'White', 'Handcrafted Flower Keychain (White)', 199.00, 299.00, '#FFFFFF', 'rgba(255, 255, 255, 0.4)', '/products/flower-kc/flower-white.webp', 'White edition handcrafted floral keychain', false, 4);
        `, [flower.id, flower.id, flower.id, flower.id]);
      }

      // Seed Heart Bookmark Plain Colors
      if (heartPlain) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, color_hex, color_border, description, is_default, display_order)
          VALUES
          (?, '55', 'Heart Bookmark (Plain)', 'color', 'Red', 'Heart Bookmark (Plain) (Red)', 149.00, 199.00, '#EF4444', NULL, 'Red edition minimalist heart bookmark', true, 1),
          (?, '55', 'Heart Bookmark (Plain)', 'color', 'Blue', 'Heart Bookmark (Plain) (Blue)', 149.00, 199.00, '#3B82F6', NULL, 'Blue edition minimalist heart bookmark', false, 2),
          (?, '55', 'Heart Bookmark (Plain)', 'color', 'Yellow', 'Heart Bookmark (Plain) (Yellow)', 149.00, 199.00, '#FACC15', NULL, 'Yellow edition minimalist heart bookmark', false, 3),
          (?, '55', 'Heart Bookmark (Plain)', 'color', 'Black', 'Heart Bookmark (Plain) (Black)', 149.00, 199.00, '#171717', 'rgba(255, 255, 255, 0.35)', 'Black edition minimalist heart bookmark', false, 4);
        `, [heartPlain.id, heartPlain.id, heartPlain.id, heartPlain.id]);
      }

      // Seed Heart Bookmark Designer Multi-variants
      if (heartDesigner) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, image_url, description, is_default, display_order, metadata)
          VALUES
          (?, '56', 'Heart Bookmark (Designer)', 'multi', 'Mandala', 'Heart Bookmark (Designer) - Mandala', 249.00, 349.00, '/products/heart-bm/painted/1.webp', 'Intricate mandala hand-painted motif', true, 1, '{"design_id": "mandala"}'::jsonb),
          (?, '56', 'Heart Bookmark (Designer)', 'multi', 'Scenery', 'Heart Bookmark (Designer) - Scenery', 249.00, 349.00, '/products/heart-bm/painted/2.webp', 'Serene mountain landscape hand-painted motif', false, 2, '{"design_id": "scenery"}'::jsonb),
          (?, '56', 'Heart Bookmark (Designer)', 'multi', 'Pastel', 'Heart Bookmark (Designer) - Pastel', 249.00, 349.00, '/products/heart-bm/painted/3.webp', 'Pastel dream gradient hand-painted motif', false, 3, '{"design_id": "pastel"}'::jsonb),
          (?, '56', 'Heart Bookmark (Designer)', 'multi', 'Mystery', 'Heart Bookmark (Designer) - Mystery', 249.00, 349.00, '/products/heart-bm/painted/4.webp', 'Surprise artisan one-off hand-painted motif', false, 4, '{"design_id": "mystery"}'::jsonb);
        `, [heartDesigner.id, heartDesigner.id, heartDesigner.id, heartDesigner.id]);
      }

      // Seed Charm Colors for Charms category
      const charms = await strapi.db.connection.raw(`
        SELECT p.id, p.name, p.sku FROM products p
        JOIN products_category_lnk pcl ON p.id = pcl.product_id
        JOIN categorys c ON pcl.category_id = c.id
        WHERE c.name ILIKE '%charms%' OR p.name ILIKE '%charm%'
        LIMIT 6;
      `);

      for (const ch of charms.rows || []) {
        await strapi.db.connection.raw(`
          INSERT INTO tx_product_variants 
          (product_id, product_sku, product_name, variant_type, name, full_name, price, original_price, color_hex, color_border, description, is_default, display_order)
          VALUES
          (?, ?, ?, 'color', 'Red', ? || ' (Red)', 29.00, 39.00, '#EF4444', NULL, 'Red edition identity charm', true, 1),
          (?, ?, ?, 'color', 'Blue', ? || ' (Blue)', 29.00, 39.00, '#3B82F6', NULL, 'Blue edition identity charm', false, 2),
          (?, ?, ?, 'color', 'Green', ? || ' (Green)', 29.00, 39.00, '#10B981', NULL, 'Green edition identity charm', false, 3),
          (?, ?, ?, 'color', 'White', ? || ' (White)', 29.00, 39.00, '#FFFFFF', 'rgba(255, 255, 255, 0.4)', 'White edition identity charm', false, 4),
          (?, ?, ?, 'color', 'Yellow', ? || ' (Yellow)', 29.00, 39.00, '#FACC15', NULL, 'Yellow edition identity charm', false, 5),
          (?, ?, ?, 'color', 'Peach', ? || ' (Peach)', 29.00, 39.00, '#FFAB91', NULL, 'Peach edition identity charm', false, 6)
          ON CONFLICT DO NOTHING;
        `, [
          ch.id, ch.sku || 'CHRM', ch.name, ch.name,
          ch.id, ch.sku || 'CHRM', ch.name, ch.name,
          ch.id, ch.sku || 'CHRM', ch.name, ch.name,
          ch.id, ch.sku || 'CHRM', ch.name, ch.name,
          ch.id, ch.sku || 'CHRM', ch.name, ch.name,
          ch.id, ch.sku || 'CHRM', ch.name, ch.name
        ]);
      }

      console.log('✅ Variants seeded successfully into tx_product_variants!');
    }

    // 7. Seed Offers in tx_product_offers
    const offerCountRes = await strapi.db.connection.raw(`SELECT COUNT(*)::int as count FROM tx_product_offers;`);
    const offerCount = offerCountRes.rows?.[0]?.count || 0;

    if (offerCount === 0) {
      console.log('🌱 Seeding promotions/offers into tx_product_offers...');
      const panditRes = await strapi.db.connection.raw(
        `SELECT id, sku FROM products WHERE name ILIKE '%chota pandit%' OR sku = '48' LIMIT 1;`
      );
      const pandit = panditRes.rows?.[0];

      await strapi.db.connection.raw(`
        INSERT INTO tx_product_offers 
        (product_id, product_sku, product_name, title, tagline, badge, description, is_active)
        VALUES
        (?, ?, 'Chota Pandit Incense Stick Holder', 'Diwali Festive Special', 'Includes FREE matching Ash Catcher Tray on Tray Edition!', 'Diwali Offer', 'Special festive season offer: Get the custom handcrafted Ash Catcher Tray included with the Chota Pandit collectible set.', true);
      `, [pandit?.id || null, pandit?.sku || '48']);

      console.log('✅ Offers seeded successfully into tx_product_offers!');
    }

    console.log('✨ Product variants and offers database setup complete!');
  } catch (err: any) {
    console.error('⚠️ Error initializing product variants and offers schema:', err.message);
  }
}
