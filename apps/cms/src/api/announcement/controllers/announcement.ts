import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::announcement.announcement', ({ strapi }) => ({
  async unifiedList(ctx) {
    try {
      const items = await strapi.documents('api::announcement.announcement').findMany({
        sort: ['createdAt:desc'],
        limit: 100
      });

      const formatted = items.map(item => ({
        id: item.id,
        documentId: item.documentId || String(item.id),
        text: item.text,
        type: item.type || 'info',
        is_active: item.is_active !== false,
        createdAt: item.createdAt,
        publishedAt: item.publishedAt
      }));

      return ctx.send({
        success: true,
        total: formatted.length,
        data: formatted
      });
    } catch (err: any) {
      console.error('Error in unifiedList announcements:', err);
      return ctx.send({ success: false, error: err.message, data: [] });
    }
  },

  async unifiedCreate(ctx) {
    try {
      const body = ctx.request.body || {};
      const { text, type = 'info', is_active = true } = body;

      if (!text || !text.trim()) {
        ctx.status = 400;
        return ctx.send({ success: false, error: 'Announcement text is required.' });
      }

      const created = await strapi.documents('api::announcement.announcement').create({
        data: {
          text: text.trim(),
          type,
          is_active: Boolean(is_active)
        },
        status: 'published'
      });

      return ctx.send({
        success: true,
        data: {
          id: created.id,
          documentId: created.documentId,
          text: created.text,
          type: created.type,
          is_active: created.is_active,
          createdAt: created.createdAt
        }
      });
    } catch (err: any) {
      console.error('Error in unifiedCreate announcement:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async unifiedUpdate(ctx) {
    try {
      const { documentId } = ctx.params;
      const body = ctx.request.body || {};
      const { text, type, is_active } = body;

      const updateData: any = {};
      if (text !== undefined) updateData.text = text.trim();
      if (type !== undefined) updateData.type = type;
      if (is_active !== undefined) updateData.is_active = Boolean(is_active);

      const updated = await strapi.documents('api::announcement.announcement').update({
        documentId,
        data: updateData
      });

      if (!updated) {
        ctx.status = 404;
        return ctx.send({ success: false, error: 'Announcement not found.' });
      }

      await strapi.documents('api::announcement.announcement').publish({ documentId });

      return ctx.send({
        success: true,
        data: {
          id: updated.id,
          documentId: updated.documentId,
          text: updated.text,
          type: updated.type,
          is_active: updated.is_active,
          createdAt: updated.createdAt
        }
      });
    } catch (err: any) {
      console.error('Error in unifiedUpdate announcement:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async unifiedDelete(ctx) {
    try {
      const { documentId } = ctx.params;
      await strapi.documents('api::announcement.announcement').delete({
        documentId
      });

      return ctx.send({
        success: true,
        message: 'Announcement deleted successfully.'
      });
    } catch (err: any) {
      console.error('Error in unifiedDelete announcement:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  }
}));
