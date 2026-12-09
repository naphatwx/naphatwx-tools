# Checkout (my-app)

Participants: User (browser), web-app, api-gateway, order-service, inventory-service, payment-service,
pluto-pay (external card processor), Postgres (`orders.*`), notification-service.

1. The user presses Pay on `/checkout`. web-app calls api-gateway `POST /v1/orders`.
2. api-gateway checks permission `orders.create`, then calls order-service `CreateOrder` (cartId, userId).
3. order-service calls inventory-service `ReserveStock` (sku list, quantity).
   - Out of stock: inventory-service returns `OUT_OF_STOCK`; order-service returns it to the user and stops.
4. order-service writes `INSERT orders.order` with status `PENDING`.
5. order-service calls payment-service `ChargeCard` (orderId, amount).
6. payment-service calls pluto-pay `POST /v1/charges` (timeout 10 s).
   - Declined: pluto-pay returns 402; payment-service returns `PAYMENT_DECLINED`; order-service calls
     inventory-service to release the stock (that RPC has no name yet) and sets `UPDATE orders.order` status `FAILED`.
7. Approved: order-service sets `UPDATE orders.order` status `PAID` and publishes `order.placed`.
8. notification-service reads `order.placed` and sends the receipt email.
9. The user sees `/orders/:id`.
