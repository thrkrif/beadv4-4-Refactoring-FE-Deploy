import apiClient from '../apiClient';

const shippingApi = {
    // 결제가 끝났고 아직 송장을 등록하지 않은 주문상품. 먼저 주문한 순서로 온다
    getPending: async (page = 0) => apiClient.get('/api/v1/shipments/pending', { params: { page } }),
    // 판매자는 본인 판매분, 관리자는 전체를 페이지로 받는다. 구매자는 403이고, 주문 상세에서 송장번호를 본다
    getMine: async (page = 0) => apiClient.get('/api/v1/shipments/me', { params: { page } }),
    getOne: async (shipmentId: number) => apiClient.get(`/api/v1/shipments/${shipmentId}`),
    create: async (data: { orderItemId: number; carrier: string; trackingNumber: string }) =>
        apiClient.post('/api/v1/shipments', data),
    updateStatus: async (shipmentId: number, status: string) =>
        apiClient.patch(`/api/v1/shipments/${shipmentId}/status`, { status }),
    updateTracking: async (shipmentId: number, carrier: string, trackingNumber: string) =>
        apiClient.patch(`/api/v1/shipments/${shipmentId}/tracking`, { carrier, trackingNumber })
};

export default shippingApi;
