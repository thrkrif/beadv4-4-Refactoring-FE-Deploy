
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import PaymentRetryActions from '../../components/payment/PaymentRetryActions';

const PaymentFailPage = () => {
    const [searchParams] = useSearchParams();
    const code = searchParams.get('code');
    const message = searchParams.get('message');

    return (
        <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
            <XCircle size={80} color="var(--accent-error)" style={{ marginBottom: '20px' }} />
            <h1 style={{ marginBottom: '20px' }}>결제 실패</h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '40px' }}>
                결제가 진행되지 않았습니다.<br />
                <span style={{ color: 'var(--accent-error)', fontSize: '0.9rem' }}>{message} ({code})</span>
            </p>

            <PaymentRetryActions />
        </div>
    );
};

export default PaymentFailPage;
