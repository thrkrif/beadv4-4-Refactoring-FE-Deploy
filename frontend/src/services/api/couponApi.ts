import apiClient from '../apiClient';

const couponApi = {
    getAvailableCoupons: async () => apiClient.get('/api/v1/coupons'),
    issueCoupon: async (couponId: number) => apiClient.post(`/api/v1/coupons/${couponId}/issue`, {}),
    getMyCoupons: async () => apiClient.get('/api/v1/coupons/me'),
    getAdminCoupons: async () => apiClient.get('/api/v1/coupons/admin'),
    createCoupon: async (data: any) => apiClient.post('/api/v1/coupons', data),
    updateActive: async (couponId: number, active: boolean) => apiClient.patch(`/api/v1/coupons/${couponId}/active`, { active })
};

export default couponApi;
