export default {
  routes: [
    {
      method: 'POST',
      path: '/contact',
      handler: 'api::operation.operation.contact',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/contact',
      handler: 'api::operation.operation.contact',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/newsletter/subscribe',
      handler: 'api::operation.operation.newsletter',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/newsletter/subscribe',
      handler: 'api::operation.operation.newsletter',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/reviews',
      handler: 'api::operation.operation.review',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/reviews',
      handler: 'api::operation.operation.review',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/health',
      handler: 'api::operation.operation.health',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/health',
      handler: 'api::operation.operation.health',
      config: { auth: false }
    }
  ]
};
