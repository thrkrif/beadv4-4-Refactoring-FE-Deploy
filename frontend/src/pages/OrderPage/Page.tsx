
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import cartApi from '../../services/api/cartApi';
import orderApi from '../../services/api/orderApi';
import couponApi from '../../services/api/couponApi';

const OrderPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [cartData, setCartData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        zipCode: '',
        baseAddress: '',
        detailAddress: ''
    });
    const idempotencyKeyRef = useRef(crypto.randomUUID());
    const [myCoupons, setMyCoupons] = useState<any[]>([]);
    const [selectedCouponId, setSelectedCouponId] = useState('');

    useEffect(() => {
        const selectedCartItemIds = Array.isArray(location.state?.selectedCartItemIds)
            ? location.state.selectedCartItemIds
                .map(id => Number(id))
                .filter(id => Number.isFinite(id))
            : [];

        // Fetch cart items to display what's being ordered
        cartApi.getCart().then(res => {
            const data = res;
            const allItems = data.items || [];
            const selectedItems = selectedCartItemIds.length > 0
                ? allItems.filter(item => selectedCartItemIds.includes(item.cartItemId))
                : allItems;

            if (selectedItems.length === 0) {
                alert('주문할 상품을 찾을 수 없습니다. 다시 선택해주세요.');
                navigate('/cart');
                return;
            }

            const selectedTotalAmount = selectedItems.reduce(
                (sum, item) => sum + (item.totalSalePrice || item.totalPrice || 0),
                0
            );

            setCartData({
                items: selectedItems,
                totalAmount: selectedTotalAmount
            });
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
            alert('장바구니 정보를 불러오는데 실패했습니다.');
            navigate('/cart');
        });
    }, [location.state, navigate]);

    useEffect(() => {
        couponApi.getMyCoupons()
            .then((response) => {
                const coupons = Array.isArray(response) ? response : (response?.data || []);
                setMyCoupons(coupons.filter((coupon) => coupon.status === 'AVAILABLE' && new Date(coupon.expiresAt) > new Date()));
            })
            .catch(() => setMyCoupons([]));
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!cartData || cartData.items.length === 0) {
            alert('주문할 상품이 없습니다.');
            return;
        }

        if (!confirm('주문하시겠습니까?')) return;

        try {
            const orderRequest: any = {
                cartItemIds: cartData.items.map(item => item.cartItemId),
                zipCode: formData.zipCode,
                baseAddress: formData.baseAddress,
                detailAddress: formData.detailAddress
            };
            if (selectedCouponId) orderRequest.couponId = Number(selectedCouponId);

            // 1. Create Order
            const response = await orderApi.createOrder(orderRequest, idempotencyKeyRef.current);
            const orderPk = response.orderId ?? response.data?.orderId;
            const orderNumber = response.orderNumber ?? response.data?.orderNumber;
            const amount = Number(response.pgAmount ?? response.data?.pgAmount ?? 0);
            const orderName = `주문번호 ${orderNumber}`;

            if (!orderPk || !orderNumber) {
                throw new Error('주문 생성 응답에 주문 식별값이 없습니다.');
            }

            // 0원 결제 처리 (예치금으로 모두 결제된 경우)
            if (amount <= 0) {
                alert('예치금으로 전액 결제되었습니다.');
                navigate(`/payment/success?orderId=${orderNumber}&amount=0&paymentKey=INTERNAL_WALLET`);
                return;
            }

            navigate(`/payment/${orderPk}?amount=${amount}&orderNumber=${encodeURIComponent(String(orderNumber))}`, {
                state: {
                    amount: Number(amount),
                    orderName,
                    orderNumber: String(orderNumber)
                }
            });

        } catch (error) {
            console.error('❌ 주문 처리 중 에러:', error);
            // 응답을 받았으면 새 주문으로 다시 시도한다. 응답이 없으면 주문이 만들어졌을 수 있어 같은 키를 쓴다
            if (error.response) idempotencyKeyRef.current = crypto.randomUUID();
            alert(error.message || '주문 처리 중 오류가 발생했습니다.');
        }
    };

    if (loading) return <div className="container" style={{ padding: '50px', textAlign: 'center' }}>로딩 중...</div>;

    return (
        <div className="container" style={{ padding: '40px 20px', maxWidth: '1100px' }}>
            <h1 style={{ marginBottom: '30px' }}>주문 / 결제</h1>

            <div style={{ display: 'grid', gap: '30px' }}>
                {/* Order Summary */}
                <div className="card" style={{ padding: '20px' }}>
                    <h3 style={{ marginBottom: '15px' }}>주문 상품 ({cartData.items.length}개)</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {cartData.items.map(item => (
                            <div key={item.cartItemId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                                <span>{item.productName} x {item.quantity}</span>
                                <span>{(item.totalSalePrice || item.totalPrice).toLocaleString()}원</span>
                            </div>
                        ))}
                    </div>
                    <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-subtle)', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.1rem' }}>
                        <span>총 결제금액</span>
                        <span style={{ color: 'var(--accent-primary)' }}>{cartData.totalAmount.toLocaleString()}원</span>
                    </div>
                    <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 700 }}>쿠폰 사용</label>
                        <select value={selectedCouponId} onChange={(e) => setSelectedCouponId(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: '#fff', color: 'var(--text-primary)' }}>
                            <option value="">사용할 쿠폰을 선택하세요</option>
                            {myCoupons.map((coupon) => (
                                <option key={coupon.id} value={coupon.couponId} disabled={cartData.totalAmount < coupon.minimumOrderAmount}>
                                    {coupon.name} · {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}%` : `${coupon.discountValue.toLocaleString()}원`} 할인 ({coupon.minimumOrderAmount.toLocaleString()}원 이상)
                                </option>
                            ))}
                        </select>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>할인된 금액은 주문한 뒤 결제 화면에서 확인할 수 있습니다.</p>
                    </div>
                </div>

                {/* Delivery Info Form */}
                <form onSubmit={handleSubmit} className="card" style={{ padding: '30px', background: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
                    <h3 style={{ marginBottom: '20px' }}>배송지 정보</h3>

                    <div style={{ display: 'grid', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>우편번호</label>
                            <input name="zipCode" value={formData.zipCode} onChange={handleChange} required placeholder="00000"
                                   style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: '#fff', color: 'var(--text-primary)' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>기본 주소</label>
                            <input name="baseAddress" value={formData.baseAddress} onChange={handleChange} required placeholder="서울시 강남구..."
                                   style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: '#fff', color: 'var(--text-primary)' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>상세 주소</label>
                            <input name="detailAddress" value={formData.detailAddress} onChange={handleChange} required placeholder="101호"
                                   style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: '#fff', color: 'var(--text-primary)' }} />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '30px', padding: '15px', fontSize: '1.1rem' }}>
                        주문하기
                    </button>
                </form>
            </div>
        </div>
    );
};

export default OrderPage;
