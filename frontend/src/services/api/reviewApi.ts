import apiClient from '../apiClient';

type ReviewSummary = {
    productId: number;
    averageRating: number;
    reviewCount: number;
};

const reviewApi = {
    getProductReviews: async (productId: number, page = 0, size = 20) => {
        return apiClient.get(`/api/v1/products/${productId}/reviews`, {
            params: { page, size, sort: 'createdAt,desc' }
        });
    },

    createReview: async (
        productId: number,
        { rating, content }: { rating: number; content: string }
    ) => {
        return apiClient.post(`/api/v1/products/${productId}/reviews`, {
            rating,
            content
        });
    },

    deleteReview: async (productId: number, reviewId: number) => {
        return apiClient.delete(`/api/v1/products/${productId}/reviews/${reviewId}`);
    },

    getProductReviewSummary: async (productId: number) => {
        const summaries = await apiClient.get('/api/v1/products/reviews/summaries', {
            params: { productIds: String(productId) }
        }) as ReviewSummary[];
        return summaries[0] || { productId, averageRating: 0, reviewCount: 0 };
    },

    getProductReviewSummaryMap: async (productIds: Array<number | string> = []) => {
        const ids = Array.from(new Set(productIds.map(Number).filter(Number.isInteger)));
        if (!ids.length) return {};

        const summaries = await apiClient.get('/api/v1/products/reviews/summaries', {
            params: { productIds: ids.join(',') }
        }) as ReviewSummary[];

        return Object.fromEntries(
            summaries.map((summary) => [String(summary.productId), summary])
        );
    }
};

export default reviewApi;
