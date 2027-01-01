
import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import paymentApi from '../../services/api/paymentApi';
import { CheckCircle, AlertTriangle, Clock } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import PaymentRetryActions from '../../components/payment/PaymentRetryActions';
import { clearPendingPayment, toOrderNumber } from '../../utils/pendingPayment';

const PaymentSuccessPage = () => {
    const [searchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [failure, setFailure] = useState<'REJECTED' | 'UNKNOWN' | 'CANCELED'>('REJECTED');
    const { updateCartCount } = useCart();

    const paymentKey = searchParams.get('paymentKey');
    const orderId = searchParams.get('orderId');
    const amount = searchParams.get('amount');
    const amountNumber = Number(amount || 0);
    const hasAmountParam = amount !== null;
    const isWalletPayment = paymentKey === 'INTERNAL_WALLET' || (hasAmountParam && !!orderId && amountNumber <= 0);
    const confirmed = useRef(false);
    const updateCartCountRef = useRef(updateCartCount);

    useEffect(() => {
        updateCartCountRef.current = updateCartCount;
    }, [updateCartCount]);

    const syncCartCountInBackground = async () => {
        const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
        for (let attempt = 0; attempt < 5; attempt += 1) {
            try {
                await updateCartCountRef.current();
            } catch (e) {
                console.warn('cart count sync failed:', e);
            }
            if (attempt < 4) await sleep(300);
        }
    };

    useEffect(() => {
        const run = async () => {
            if (isWalletPayment) {
                setResult({ paymentMethod: 'INTERNAL_WALLET' });
                setLoading(false);
                void syncCartCountInBackground();
                return;
            }

            if (!paymentKey || !orderId || !amount) {
                setError('결제 정보가 부족합니다.');
                setLoading(false);
                return;
            }

            if (confirmed.current) return;
            confirmed.current = true;

            console.log(`💳 결제 승인 요청 시작: orderId=${orderId}, amount=${amount}`);

            try {
                const res = await paymentApi.confirmToss(paymentKey, orderId, amount);
                clearPendingPayment();
                setResult(res);
                setLoading(false);
                void syncCartCountInBackground();
            } catch (err: any) {
                const status = err?.response?.status;
                const code = err?.response?.data?.code;
                const message = err?.response?.data?.message || err?.message || '';

                // 이미 승인 처리된 주문을 success URL 재진입으로 다시 confirm 호출한 경우
                // 백엔드가 PAYMENT_NOT_REQUEST(400)를 줄 수 있으므로 UI는 성공으로 처리
                if (
                    status === 400 &&
                    (code === 'PAYMENT-400-9' || String(message).includes('결제 상태가 요청이 아닙니다'))
                ) {
                    console.info('Payment already confirmed. Rendering success page.');
                    setResult({ paymentMethod: 'CARD', alreadyConfirmed: true });
                    setLoading(false);
                    void syncCartCountInBackground();
                    return;
                }

                console.error('Payment Confirm Error:', err);
                if (code === 'PAYMENT-409-2') {
                    // 기한이 지났거나 취소된 주문. 승인을 요청하기 전에 거절되므로 돈은 나가지 않는다
                    clearPendingPayment();
                    setFailure('CANCELED');
                } else if (code === 'PAYMENT-409-1' || !status || status >= 500) {
                    // 응답을 받지 못했어도 결제됐을 수 있다. 다시 결제하게 하지 않고 백엔드가 확정하기를 기다린다
                    setFailure('UNKNOWN');
                }
                setError(message || '결제 승인 중 오류가 발생했습니다.');
                setLoading(false);
            }
        };

        run();
    }, [paymentKey, orderId, amount, isWalletPayment]);

    if (loading) return <div className="container" style={{ padding: '50px', textAlign: 'center' }}>결제 승인 처리 중...</div>;

    if (error && failure === 'UNKNOWN') {
        return (
            <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
                <Clock size={60} color="#fb8c00" style={{ marginBottom: '20px' }} />
                <h2>결제 결과를 확인하고 있습니다</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
                    다시 결제하지 마시고, 잠시 후 주문 내역에서 결과를 확인해주세요.
                </p>
                <Link to="/mypage" className="btn btn-primary">주문 내역에서 확인하기</Link>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
                <AlertTriangle size={60} color="var(--accent-error)" style={{ marginBottom: '20px' }} />
                <h2>{failure === 'CANCELED' ? '이미 취소된 주문입니다' : '결제 승인 실패'}</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
                    {failure === 'CANCELED' ? '결제 기한이 지났거나 취소된 주문이라 결제하지 않았습니다. 다시 주문해주세요.' : error}
                </p>
                {failure === 'CANCELED'
                    ? <Link to="/cart" className="btn btn-primary">장바구니로 돌아가기</Link>
                    : <PaymentRetryActions />}
            </div>
        );
    }

    return (
        <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
            <CheckCircle size={80} color="#00E5FF" style={{ marginBottom: '20px', filter: 'drop-shadow(0 0 10px rgba(0, 229, 255, 0.5))' }} />
            <h1 style={{ marginBottom: '20px' }}>결제가 완료되었습니다!</h1>
            <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '30px', textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>주문번호</span>
                    <span>{toOrderNumber(orderId)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>결제금액</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--accent-primary)' }}>{amountNumber.toLocaleString()}원</span>
                </div>
            </div>

            <div style={{ marginTop: '40px', display: 'flex', gap: '15px', justifyContent: 'center' }}>
                <Link to="/products" className="btn btn-outline">계속 쇼핑하기</Link>
                <Link to="/" className="btn btn-primary">홈으로 이동</Link>
            </div>
        </div>
    );
};

export default PaymentSuccessPage;
