import React from 'react';
import { Link } from 'react-router-dom';
import CancelOrderButton from './CancelOrderButton';
import { PAYMENT_TIMEOUT_MINUTES, readPendingPayment } from '../../utils/pendingPayment';

// 결제하지 못한 주문을 어떻게 할지 고르게 한다. 그냥 두면 기한이 지날 때까지 재고가 묶이고 새로 주문할 수도 없다.
const PaymentRetryActions = () => {
    const pendingPayment = readPendingPayment();

    if (!pendingPayment?.orderId) {
        return <Link to="/mypage" className="btn btn-primary">주문 내역에서 확인하기</Link>;
    }

    return (
        <div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                주문하고 {PAYMENT_TIMEOUT_MINUTES}분 안에 결제하지 않으면 자동으로 취소됩니다.
            </p>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to={`/payment/${pendingPayment.orderId}`} className="btn btn-primary">다시 결제하기</Link>
                <CancelOrderButton orderId={pendingPayment.orderId} />
            </div>
        </div>
    );
};

export default PaymentRetryActions;
