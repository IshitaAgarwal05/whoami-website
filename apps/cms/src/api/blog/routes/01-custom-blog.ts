export default {
  routes: [
    {
      method: 'GET',
      path: '/blog',
      handler: 'api::blog.blog.formattedList',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/blog',
      handler: 'api::blog.blog.formattedList',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/blog/:slug',
      handler: 'api::blog.blog.formattedFindOne',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/blog/:slug',
      handler: 'api::blog.blog.formattedFindOne',
      config: { auth: false }
    }
  ]
};
