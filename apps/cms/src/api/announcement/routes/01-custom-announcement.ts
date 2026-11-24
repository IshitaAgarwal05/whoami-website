export default {
  routes: [
    {
      method: 'GET',
      path: '/announcements',
      handler: 'api::announcement.announcement.unifiedList',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/announcements',
      handler: 'api::announcement.announcement.unifiedList',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/announcements',
      handler: 'api::announcement.announcement.unifiedCreate',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/announcements',
      handler: 'api::announcement.announcement.unifiedCreate',
      config: { auth: false }
    },
    {
      method: 'PUT',
      path: '/announcements/:documentId',
      handler: 'api::announcement.announcement.unifiedUpdate',
      config: { auth: false }
    },
    {
      method: 'PUT',
      path: '/v1/announcements/:documentId',
      handler: 'api::announcement.announcement.unifiedUpdate',
      config: { auth: false }
    },
    {
      method: 'DELETE',
      path: '/announcements/:documentId',
      handler: 'api::announcement.announcement.unifiedDelete',
      config: { auth: false }
    },
    {
      method: 'DELETE',
      path: '/v1/announcements/:documentId',
      handler: 'api::announcement.announcement.unifiedDelete',
      config: { auth: false }
    }
  ]
};
