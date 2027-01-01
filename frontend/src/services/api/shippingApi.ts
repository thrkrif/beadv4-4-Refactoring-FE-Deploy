import apiClient from '../apiClient';

const shippingApi = {
    getMine: async () => apiClient.get('/api/v1/shipments/me'),
    getOne: async (shipmentId: number) => apiClient.get(`/api/v1/shipments/${shipmentId}`),
    create: async (data: { orderItemId: number; carrier: string; trackingNumber: string }) =>
        apiClient.post('/api/v1/shipments', data),
    updateStatus: async (shipmentId: number, status: string) =>
        apiClient.patch(`/api/v1/shipments/${shipmentId}/status`, { status }),
    updateTracking: async (shipmentId: number, carrier: string, trackingNumber: string) =>
        apiClient.patch(`/api/v1/shipments/${shipmentId}/tracking`, { carrier, trackingNumber })
};

export default shippingApi;
