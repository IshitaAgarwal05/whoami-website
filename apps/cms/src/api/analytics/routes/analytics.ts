export default {
  routes: [
    {
      method: 'POST',
      path: '/v1/analytics/track',
      handler: 'api::analytics.analytics.track',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/analytics/track',
      handler: 'api::analytics.analytics.track',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/analytics/stats',
      handler: 'api::analytics.analytics.stats',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/analytics/stats',
      handler: 'api::analytics.analytics.stats',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/analytics/simulate',
      handler: 'api::analytics.analytics.simulate',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/analytics/simulate',
      handler: 'api::analytics.analytics.simulate',
      config: { auth: false }
    },
    {
      method: 'DELETE',
      path: '/v1/analytics/reset',
      handler: 'api::analytics.analytics.reset',
      config: { auth: false }
    },
    {
      method: 'DELETE',
      path: '/analytics/reset',
      handler: 'api::analytics.analytics.reset',
      config: { auth: false }
    }
  ]
};
