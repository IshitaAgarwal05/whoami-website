import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::order.order', ({ strapi }) => ({
  async createOrder(ctx) {
    try {
      const {
        email,
        first_name,
        last_name,
        phone,
        shipping_address = {},
        billing_address = {},
        items = [],
        total_amount,
        payment_method = 'online',
        payment_reference_id = '',
        coupon_used = null,
        discount_applied = 0.00,
        shipping_charges = 0.00,
        tax_breakdown = {}
      } = ctx.request.body || {};

      if (!email || !total_amount) {
        ctx.status = 400;
        return ctx.send({ success: false, error: 'Customer email and total amount are required.' });
      }

      // 1. Get or create Customer in tx_customers
      let customerId: string | null = null;
      const customerCheck = await strapi.db.connection('tx_customers')
        .where({ email })
        .first();

      if (customerCheck) {
        customerId = customerCheck.id;
        await strapi.db.connection('tx_customers')
          .where({ id: customerId })
          .update({
            first_name: first_name || customerCheck.first_name,
            last_name: last_name || customerCheck.last_name,
            phone: phone || customerCheck.phone,
            address: JSON.stringify(shipping_address),
            updated_at: new Date()
          });
      } else {
        const [insertedCust] = await strapi.db.connection('tx_customers')
          .insert({
            first_name: first_name || '',
            last_name: last_name || '',
            email,
            phone: phone || '',
            address: JSON.stringify(shipping_address),
            created_at: new Date(),
            updated_at: new Date()
          })
          .returning('id');
        customerId = insertedCust?.id || insertedCust;
      }

      // 2. Generate unique order number
      const orderNumber = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const timeline = JSON.stringify([
        { status: 'unfulfilled', note: 'Order placed successfully', timestamp: new Date().toISOString() }
      ]);

      // 3. Insert into tx_orders
      const [order] = await strapi.db.connection('tx_orders')
        .insert({
          order_number: orderNumber,
          customer_id: customerId,
          status: 'unfulfilled',
          payment_status: payment_reference_id ? 'paid' : 'pending',
          payment_method,
          payment_reference_id,
          shipping_address: JSON.stringify(shipping_address),
          billing_address: JSON.stringify(billing_address),
          tax_breakdown: JSON.stringify(tax_breakdown),
          shipping_charges,
          discount_applied,
          coupon_used,
          timeline,
          items: JSON.stringify(items),
          total_amount,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');

      // 4. Update Inventory & register transaction
      for (const item of items) {
        const { product_sku, quantity = 1 } = item;
        if (!product_sku) continue;

        // Log transaction in tx_inventory_transactions
        await strapi.db.connection('tx_inventory_transactions')
          .insert({
            product_sku,
            type: 'sale',
            quantity: -Math.abs(Number(quantity)),
            reference_id: orderNumber,
            notes: `Sale from order ${orderNumber}`,
            created_at: new Date()
          });

        // Deduct stock in Strapi product document
        try {
          const product = await strapi.documents('api::product.product').findFirst({
            filters: { sku: product_sku }
          });

          if (product) {
            const currentStock = Number(product.stock || 0);
            const newStock = Math.max(0, currentStock - Number(quantity));
            await strapi.documents('api::product.product').update({
              documentId: product.documentId,
              data: { stock: newStock }
            });
          }
        } catch (stockErr: any) {
          console.warn(`Could not update stock for SKU ${product_sku}:`, stockErr.message);
        }
      }

      ctx.status = 201;
      return ctx.send({
        success: true,
        data: order
      });
    } catch (err: any) {
      console.error('Error creating order:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async listOrders(ctx) {
    try {
      const orders = await strapi.db.connection('tx_orders')
        .select('*')
        .orderBy('created_at', 'desc')
        .limit(100);

      return ctx.send({
        success: true,
        count: orders.length,
        data: orders
      });
    } catch (err: any) {
      console.error('Error fetching orders:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async getOrder(ctx) {
    try {
      const { orderNumber } = ctx.params;
      const order = await strapi.db.connection('tx_orders')
        .where({ order_number: orderNumber })
        .first();

      if (!order) {
        ctx.status = 404;
        return ctx.send({ success: false, error: 'Order not found' });
      }

      return ctx.send({
        success: true,
        data: order
      });
    } catch (err: any) {
      console.error('Error fetching order by number:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  }
}));
