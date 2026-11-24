export default {
  routes: [
    {
      method: 'POST',
      path: '/orders',
      handler: 'api::order.order.createOrder',
      config: { auth: false }
    },
    {
      method: 'POST',
      path: '/v1/orders',
      handler: 'api::order.order.createOrder',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/orders',
      handler: 'api::order.order.listOrders',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/orders',
      handler: 'api::order.order.listOrders',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/orders/:orderNumber',
      handler: 'api::order.order.getOrder',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/v1/orders/:orderNumber',
      handler: 'api::order.order.getOrder',
      config: { auth: false }
    }
  ]
};
