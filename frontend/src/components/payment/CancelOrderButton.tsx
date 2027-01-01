import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import orderApi from '../../services/api/orderApi';
import { clearPendingPayment } from '../../utils/pendingPayment';

type CancelOrderButtonProps = {
    orderId: string;
    style?: React.CSSProperties;
};

// 결제하지 않은 주문을 취소한다. 취소하면 잡아 둔 재고와 쿠폰이 바로 풀리고, 장바구니에서 다시 주문할 수 있다.
const CancelOrderButton = ({ orderId, style }: CancelOrderButtonProps) => {
    const navigate = useNavigate();
    const [isCancelling, setIsCancelling] = useState(false);

    const handleCancel = async () => {
        if (!confirm('주문을 취소하시겠습니까?')) return;

        setIsCancelling(true);
        try {
            await orderApi.cancelOrder(orderId, 'PAYMENT_CANCELLED_BY_USER');
            clearPendingPayment();
            alert('주문이 취소되었습니다.');
            navigate('/cart');
        } catch (error: any) {
            console.error('Cancel failed:', error);
            alert(error?.message || '주문을 취소하지 못했습니다.');
            setIsCancelling(false);
        }
    };

    return (
        <button type="button" onClick={handleCancel} disabled={isCancelling} className="btn btn-outline" style={style}>
            {isCancelling ? '취소하는 중...' : '주문 취소'}
        </button>
    );
};

export default CancelOrderButton;
