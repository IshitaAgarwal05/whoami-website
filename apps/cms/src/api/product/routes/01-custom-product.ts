export default {
  routes: [
    {
      method: 'GET',
      path: '/products',
      handler: 'api::product.product.formattedFind',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/products',
      handler: 'api::product.product.formattedFind',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/products/combos',
      handler: 'api::product.product.combos',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/products/combos',
      handler: 'api::product.product.combos',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/products/:id/variants',
      handler: 'api::product.product.getVariants',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/products/:id/offers',
      handler: 'api::product.product.getOffers',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/products/:id',
      handler: 'api::product.product.formattedFindOne',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/products/:id',
      handler: 'api::product.product.formattedFindOne',
      config: { auth: false }
    }
  ]
};
