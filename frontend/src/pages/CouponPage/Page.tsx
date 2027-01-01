import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, LogIn, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import couponApi from '../../services/api/couponApi';

const toArray = (value: any) => Array.isArray(value) ? value : (value?.data || []);
const formatDiscount = (coupon: any) => coupon.discountType === 'PERCENTAGE'
    ? `${coupon.discountValue}% 할인`
    : `${Number(coupon.discountValue || 0).toLocaleString()}원 할인`;

const isExpired = (coupon: any) => new Date(coupon.expiresAt) <= new Date();
const isSoldOut = (coupon: any) => coupon.issuedQuantity >= coupon.totalQuantity;

const getMyCouponStatus = (coupon: any) => {
    if (coupon.status === 'USED') return '사용 완료';
    return isExpired(coupon) ? '기간 만료' : '사용 가능';
};

const CouponPage = () => {
    const navigate = useNavigate();
    const { isLoggedIn, isLoading: authLoading } = useAuth();
    const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
    const [myCoupons, setMyCoupons] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [issuingId, setIssuingId] = useState<number | null>(null);
    const [message, setMessage] = useState('');

    const load = async () => {
        // 쿠폰 API는 로그인해야 부를 수 있다
        if (!isLoggedIn) {
            setAvailableCoupons([]);
            setMyCoupons([]);
            setLoading(false);
            return;
        }

        try {
            const [available, mine] = await Promise.all([couponApi.getAvailableCoupons(), couponApi.getMyCoupons()]);
            setAvailableCoupons(toArray(available));
            setMyCoupons(toArray(mine));
        } catch (error: any) {
            console.error('쿠폰 조회 실패:', error);
            setMessage(error?.message || '쿠폰을 불러오지 못했습니다.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading) load();
    }, [authLoading, isLoggedIn]);

    const issue = async (coupon: any) => {
        const couponId = coupon.id;
        setIssuingId(couponId);

        try {
            await couponApi.issueCoupon(couponId);
            await load();
            setMessage('쿠폰을 발급받았습니다.');
        } catch (error: any) {
            setMessage(error?.response?.data?.message || error?.message || '쿠폰 발급에 실패했습니다.');
        } finally {
            setIssuingId(null);
        }
    };

    const copyCode = async (code: string) => {
        await navigator.clipboard?.writeText(code);
        setMessage(`${code} 쿠폰 코드가 복사되었습니다.`);
    };

    if (loading) return <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>쿠폰을 불러오는 중...</div>;

    return (
        <div className="container" style={{ padding: '42px 20px 80px', maxWidth: '1100px' }}>
            <section className="card" style={{ padding: '34px', marginBottom: '34px', background: 'linear-gradient(135deg, var(--bg-secondary), #eefcff)', border: '1px solid rgba(0, 229, 255, 0.22)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
                    <div>
                        <p style={{ color: 'var(--accent-primary)', fontWeight: 800, letterSpacing: '0.08em', margin: '0 0 8px' }}>THOCK BENEFIT</p>
                        <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>오늘 받을 수 있는 혜택</h1>
                        <p style={{ color: 'var(--text-secondary)', margin: '12px 0 0', lineHeight: 1.6 }}>쿠폰을 미리 담아두고 주문서에서 가장 좋은 혜택을 선택해보세요.</p>
                    </div>
                    <Ticket size={64} color="var(--accent-primary)" strokeWidth={1.5} />
                </div>
            </section>

            {message && <div className="card" style={{ padding: '14px 18px', marginBottom: '22px', color: 'var(--accent-primary)' }}>{message}</div>}

            {!isLoggedIn && (
                <div className="card" style={{ padding: '18px 20px', marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <div>
                        <strong>로그인하면 쿠폰을 받을 수 있어요.</strong>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>받은 쿠폰은 주문서에서 바로 사용할 수 있습니다.</p>
                    </div>
                    <button className="btn btn-outline" onClick={() => navigate('/login')}><LogIn size={16} /> 로그인</button>
                </div>
            )}

            <section style={{ marginBottom: '45px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>받을 수 있는 쿠폰</h2>
                </div>
                {availableCoupons.length === 0 ? (
                    <div className="card" style={{ padding: '35px', color: 'var(--text-secondary)' }}>{isLoggedIn ? '현재 발급 가능한 쿠폰이 없습니다.' : '로그인하면 받을 수 있는 쿠폰을 보여드립니다.'}</div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
                        {availableCoupons.map((coupon) => {
                            const owned = myCoupons.some((mine) => mine.couponId === coupon.id);
                            return (
                                <div className="card" key={coupon.id} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                                        <div>
                                            <div style={{ color: 'var(--accent-primary)', fontWeight: 800, fontSize: '1.45rem' }}>{formatDiscount(coupon)}</div>
                                            <h3 style={{ margin: '8px 0 0' }}>{coupon.name}</h3>
                                        </div>
                                        <Ticket color="var(--accent-primary)" size={28} />
                                    </div>
                                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                                        {Number(coupon.minimumOrderAmount || 0).toLocaleString()}원 이상 구매 시 · {new Date(coupon.expiresAt).toLocaleDateString()}까지
                                    </p>
                                    <button className="btn btn-primary" disabled={owned || isSoldOut(coupon) || issuingId === coupon.id} onClick={() => issue(coupon)}>
                                        {owned ? <><Check size={16} /> 발급 완료</> : isSoldOut(coupon) ? '소진됨' : issuingId === coupon.id ? '발급 중...' : '쿠폰 받기'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <section>
                <h2 style={{ fontSize: '1.25rem', marginBottom: '18px' }}>내 쿠폰 ({myCoupons.length})</h2>
                {myCoupons.length === 0 ? (
                    <div className="card" style={{ padding: '35px', color: 'var(--text-secondary)' }}>아직 보유한 쿠폰이 없습니다. 위에서 마음에 드는 쿠폰을 받아보세요.</div>
                ) : (
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {myCoupons.map((coupon) => (
                            <div className="card" key={coupon.id} style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <Ticket color="var(--accent-primary)" />
                                    <div>
                                        <strong>{coupon.name}</strong>
                                        <div style={{ color: 'var(--accent-primary)', fontWeight: 700, marginTop: '4px' }}>{formatDiscount(coupon)}</div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <code style={{ padding: '8px 10px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>{coupon.code}</code>
                                    <button className="btn btn-outline" onClick={() => copyCode(coupon.code)} aria-label="쿠폰 코드 복사"><Copy size={16} /></button>
                                    <span style={{ color: getMyCouponStatus(coupon) === '사용 가능' ? 'var(--accent-primary)' : 'var(--text-muted)', fontSize: '0.85rem' }}>
                                        {getMyCouponStatus(coupon)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <button className="btn btn-outline" onClick={() => navigate('/products')} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                상품 보러가기 <ArrowRight size={16} />
            </button>
        </div>
    );
};

export default CouponPage;
