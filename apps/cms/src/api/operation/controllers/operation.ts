import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async contact(ctx: any) {
    try {
      const { name, email, subject = '', message } = ctx.request.body || {};

      if (!name || !email || !message) {
        ctx.status = 400;
        return ctx.send({ success: false, error: 'Name, email, and message are required.' });
      }

      // 1. Insert into tx_contact_submissions
      await strapi.db.connection('tx_contact_submissions').insert({
        name,
        email,
        subject,
        message,
        created_at: new Date(),
        updated_at: new Date()
      });

      // 2. Also register in Strapi contact-submission collection
      try {
        await strapi.documents('api::contact-submission.contact-submission').create({
          data: {
            name,
            email,
            subject,
            message,
            resolved: false,
            reply_status: 'pending'
          },
          status: 'published'
        });
      } catch (cmsErr: any) {
        console.warn('Could not mirror contact submission in Strapi document:', cmsErr.message);
      }

      return ctx.send({
        success: true,
        message: 'Message sent successfully. Our team will contact you shortly.'
      });
    } catch (err: any) {
      console.error('Error submitting contact form:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async newsletter(ctx: any) {
    try {
      const { email } = ctx.request.body || {};

      if (!email || !email.includes('@')) {
        ctx.status = 400;
        return ctx.send({ success: false, error: 'Valid email address is required.' });
      }

      // 1. Insert into tx_newsletter_subscribers (ignore duplicate)
      try {
        await strapi.db.connection('tx_newsletter_subscribers')
          .insert({
            email,
            subscribed_at: new Date(),
            is_active: true
          })
          .onConflict('email')
          .ignore();
      } catch (dbErr: any) {
        console.warn('DB note on newsletter subscribe:', dbErr.message);
      }

      // 2. Also register in Strapi newsletter-subscriber collection
      try {
        const existing = await strapi.documents('api::newsletter-subscriber.newsletter-subscriber').findFirst({
          filters: { email }
        });
        if (!existing) {
          await strapi.documents('api::newsletter-subscriber.newsletter-subscriber').create({
            data: { email, is_active: true },
            status: 'published'
          });
        }
      } catch (cmsErr: any) {
        console.warn('Could not mirror newsletter in Strapi document:', cmsErr.message);
      }

      return ctx.send({
        success: true,
        message: 'Subscribed to newsletter successfully!'
      });
    } catch (err: any) {
      console.error('Error in newsletter subscribe:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async review(ctx: any) {
    try {
      const { author_name, rating, comment, product_sku } = ctx.request.body || {};

      let productId: string | null = null;
      if (product_sku) {
        const prod = await strapi.documents('api::product.product').findFirst({
          filters: { sku: product_sku }
        });
        if (prod) {
          productId = prod.documentId;
        }
      }

      await strapi.documents('api::review.review').create({
        data: {
          author_name,
          rating: Number(rating || 5),
          comment,
          ...(productId ? { product: productId } : {})
        },
        status: 'published'
      });

      ctx.status = 201;
      return ctx.send({
        success: true,
        message: 'Review submitted successfully.'
      });
    } catch (err: any) {
      console.error('Error submitting review:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async health(ctx: any) {
    return ctx.send({
      status: 'ok',
      server: 'Strapi v5 (Unified Backend)',
      message: 'WhoAmI Unified Strapi Backend is healthy and running.',
      timestamp: new Date().toISOString()
    });
  }
});
