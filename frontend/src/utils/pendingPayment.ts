// 결제 실패 화면에서 다시 결제하거나 주문을 취소하려면 어떤 주문이었는지 알아야 한다.
// 토스는 결제창을 닫으면 실패 화면에 주문 번호를 넘겨주지 않으므로, 결제창을 열기 전에 직접 저장해 둔다.
const STORAGE_KEY = 'pendingPayment';

// 백엔드의 market.order.payment-timeout-minutes와 같은 값이어야 한다
export const PAYMENT_TIMEOUT_MINUTES = 5;

export type PendingPayment = {
    orderId: string;
    orderNumber: string;
    amount: number;
};

export const savePendingPayment = (payment: PendingPayment) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payment));
};

export const readPendingPayment = (): PendingPayment | null => {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
        return null;
    }
};

export const clearPendingPayment = () => {
    sessionStorage.removeItem(STORAGE_KEY);
};

// 결제에 실패한 주문 번호를 토스가 다시 받아 준다는 보장이 없어서, 결제창을 열 때마다 구분값을 붙여 다른 번호를 쓴다.
// 백엔드의 PgOrderNumber가 구분값을 떼고 주문을 찾는다.
export const toPgOrderNumber = (orderNumber: string) => `${orderNumber}-${Date.now().toString(36)}`;

export const toOrderNumber = (pgOrderNumber: string | null) =>
    (pgOrderNumber || '').replace(/^(ORDER-\d{8}-[0-9A-F]{12})-.+$/, '$1');
