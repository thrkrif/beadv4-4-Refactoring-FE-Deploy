
import apiClient from '../apiClient';

const orderApi = {
    // POST /api/v1/orders
    // idempotencyKey가 같으면 여러 번 요청해도 주문은 하나만 만들어진다
    createOrder: async (data, idempotencyKey: string) => {
        // data structure: { cartItemIds: [], zipCode: '', baseAddress: '', detailAddress: '', couponId?: number }
        return apiClient.post('/api/v1/orders', data, {
            isCritical: true,
            headers: { 'X-Idempotency-Key': idempotencyKey }
        });
    },

    // POST /api/v1/orders/{orderId}/cancel (Cancel Order)
    cancelOrder: async (orderId, reasonType = 'CHANGE_OF_MIND', reasonDetail = '') => {
        return apiClient.post(`/api/v1/orders/${orderId}/cancel`, { cancelReasonType: reasonType, cancelReasonDetail: reasonDetail });
    },

    // POST /api/v1/orders/{orderId}/items/cancel (Partial Cancel)
    cancelOrderItem: async (orderId, orderItemIds, reasonType = 'CHANGE_OF_MIND', reasonDetail = '') => {
        const normalizedOrderItemIds = (orderItemIds || [])
            .map(id => Number(id))
            .filter(id => Number.isFinite(id));

        return apiClient.post(`/api/v1/orders/${orderId}/items/cancel`, {
            orderItemIds: normalizedOrderItemIds,
            cancelReasonType: reasonType,
            cancelReasonDetail: reasonDetail
        });
    },

    // GET /api/v1/orders (Order History)
    // 응답: { content: [{ orderId, orderNumber, state, totalSalePrice, createdAt, representativeProductName, itemCount }], totalPages, ... }
    getMyOrders: async (page = 0) => {
        return apiClient.get('/api/v1/orders', { params: { page } });
    },

    // GET /api/v1/orders/{orderId} (Order Detail)
    getOrderDetail: async (orderId) => {
        return apiClient.get(`/api/v1/orders/${orderId}`);
    }
};

export default orderApi;
