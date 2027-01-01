import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CheckCircle, RefreshCw } from 'lucide-react';
import shippingApi from '../../services/api/shippingApi';
import { useAuth } from '../../contexts/AuthContext';
import Pagination from '../../components/Pagination';

const STATUS = {
    PREPARING: { label: '배송 준비', color: '#8e24aa', icon: Package },
    SHIPPED: { label: '출고 완료', color: '#0277bd', icon: Truck },
    IN_TRANSIT: { label: '배송 중', color: '#00838f', icon: Truck },
    DELIVERED: { label: '배송 완료', color: '#2e7d32', icon: CheckCircle }
};

const errorMessage = (error: any, fallback: string) => error?.response?.data?.message || error?.message || fallback;

const inputStyle = { padding: '10px 12px', border: '1px solid var(--border-subtle)', borderRadius: '8px' };

type PendingItemProps = {
    item: any;
    onRegister: (orderItemId: number, carrier: string, trackingNumber: string) => Promise<void>;
};

const PendingItem = ({ item, onRegister }: PendingItemProps) => {
    const [carrier, setCarrier] = useState('CJ대한통운');
    const [trackingNumber, setTrackingNumber] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        await onRegister(item.orderItemId, carrier, trackingNumber);
        setSubmitting(false);
    };

    return (
        <form className="card" onSubmit={submit} style={{ padding: '22px 24px' }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                주문번호 {item.orderNumber}{item.paymentDate && ` · ${new Date(item.paymentDate).toLocaleString('ko-KR')} 결제`}
            </div>
            <h3 style={{ margin: '8px 0 6px' }}>{item.productName} · {item.quantity}개</h3>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {item.buyerName} · ({item.zipCode}) {item.baseAddress} {item.detailAddress}
            </div>
            <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input required aria-label="택배사" placeholder="택배사" value={carrier} onChange={(e) => setCarrier(e.target.value)} style={{ ...inputStyle, flex: '1 1 140px' }} />
                <input required aria-label="운송장 번호" placeholder="운송장 번호" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} style={{ ...inputStyle, flex: '2 1 200px' }} />
                <button className="btn btn-primary" type="submit" disabled={submitting}>송장 등록</button>
            </div>
        </form>
    );
};

const ShippingPage = () => {
    const { user, isLoading: authLoading } = useAuth();
    const canManage = user?.role === 'SELLER' || user?.role === 'ADMIN';
    const [pending, setPending] = useState({ items: [] as any[], page: 0, totalPages: 0, total: 0 });
    const [shipments, setShipments] = useState({ items: [] as any[], page: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [message, setMessage] = useState('');

    const loadPending = async (targetPage: number): Promise<void> => {
        const response: any = await shippingApi.getPending(targetPage);
        const items = response?.content || [];
        // 마지막 페이지의 상품을 모두 등록하면 그 페이지가 없어진다
        if (items.length === 0 && targetPage > 0) return loadPending(targetPage - 1);
        setPending({ items, page: targetPage, totalPages: response?.totalPages || 0, total: response?.totalElements || 0 });
    };

    const loadShipments = async (targetPage: number) => {
        const response: any = await shippingApi.getMine(targetPage);
        setShipments({ items: response?.content || [], page: targetPage, totalPages: response?.totalPages || 0 });
    };

    const load = async (pendingPage = pending.page, shipmentPage = shipments.page) => {
        setRefreshing(true);
        try {
            await Promise.all([loadPending(pendingPage), loadShipments(shipmentPage)]);
        } catch (error) {
            console.error('배송 조회 실패:', error);
            setMessage('배송 정보를 불러오지 못했습니다.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (canManage) load();
    }, [canManage]);

    const changeStatus = async (shipment: any, nextStatus: string) => {
        try {
            await shippingApi.updateStatus(shipment.shipmentId, nextStatus);
            setMessage('배송 상태가 변경되었습니다.');
            await load();
        } catch (error) {
            setMessage(errorMessage(error, '배송 상태 변경에 실패했습니다.'));
        }
    };

    const register = async (orderItemId: number, carrier: string, trackingNumber: string) => {
        try {
            await shippingApi.create({ orderItemId, carrier, trackingNumber });
            setMessage('송장이 등록되었습니다.');
        } catch (error) {
            setMessage(errorMessage(error, '송장 등록에 실패했습니다.'));
        }
        // 그사이 구매자가 취소해서 실패했을 수도 있으므로 실패해도 목록을 새로 읽는다
        await load(pending.page, 0);
    };

    if (!authLoading && !canManage) {
        return (
            <div className="container" style={{ padding: '100px 20px', textAlign: 'center' }}>
                <Truck size={52} color="var(--accent-primary)" />
                <h1>판매자 전용 페이지입니다.</h1>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>주문한 상품의 택배사와 송장번호는 주문 상세에서 확인할 수 있습니다.</p>
                <Link to="/mypage" className="btn btn-primary">주문 내역 보기</Link>
            </div>
        );
    }

    if (loading) return <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>배송 정보를 불러오는 중...</div>;

    return (
        <div className="container" style={{ padding: '50px 20px', maxWidth: '1100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: '20px', marginBottom: '30px' }}>
                <div>
                    <p style={{ color: 'var(--accent-primary)', fontWeight: 700, marginBottom: '8px' }}>DELIVERY</p>
                    <h1 style={{ margin: 0, fontSize: '2.2rem' }}>배송 관리</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>송장을 등록하고 배송 상태를 변경합니다.</p>
                </div>
                <button className="btn btn-outline" onClick={() => load()} disabled={refreshing}><RefreshCw size={16} style={{ marginRight: '6px' }} /> 새로고침</button>
            </div>

            {message && <div className="card" style={{ padding: '14px 18px', marginBottom: '20px', color: 'var(--accent-primary)' }}>{message}</div>}

            <h2 style={{ fontSize: '1.3rem', margin: '0 0 14px' }}>발송할 상품 ({pending.total})</h2>
            {pending.items.length === 0 ? (
                <div className="card" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>발송할 상품이 없습니다.</div>
            ) : (
                <div style={{ display: 'grid', gap: '16px' }}>
                    {pending.items.map((item) => <PendingItem key={item.orderItemId} item={item} onRegister={register} />)}
                    <Pagination page={pending.page} totalPages={pending.totalPages} onChange={(next) => load(next)} />
                </div>
            )}

            <h2 style={{ fontSize: '1.3rem', margin: '40px 0 14px' }}>배송 목록</h2>
            {shipments.items.length === 0 ? (
                <div className="card" style={{ padding: '70px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}><Package size={44} style={{ opacity: 0.35, marginBottom: '12px' }} /><div>등록한 배송이 없습니다.</div></div>
            ) : (
                <div style={{ display: 'grid', gap: '16px' }}>
                    {shipments.items.map((shipment) => {
                        const status = STATUS[shipment.status] || STATUS.PREPARING;
                        const Icon = status.icon;
                        const next = shipment.status === 'PREPARING' ? 'SHIPPED' : shipment.status === 'SHIPPED' ? 'IN_TRANSIT' : shipment.status === 'IN_TRANSIT' ? 'DELIVERED' : null;
                        return (
                            <div className="card" key={shipment.shipmentId} style={{ padding: '22px 24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                                    <div>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>주문번호 {shipment.orderNumber}</div>
                                        <h3 style={{ margin: '8px 0 6px' }}>{shipment.productName}</h3>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>상품 ID {shipment.productId}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: status.color, fontWeight: 700 }}><Icon size={19} /> {status.label}</div>
                                </div>
                                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>택배사 <strong style={{ color: 'var(--text-primary)' }}>{shipment.carrier}</strong> · 운송장 <strong style={{ color: 'var(--text-primary)' }}>{shipment.trackingNumber}</strong></div>
                                    {next && <button className="btn btn-outline" onClick={() => changeStatus(shipment, next)}>{STATUS[next].label} 처리</button>}
                                </div>
                            </div>
                        );
                    })}
                    <Pagination page={shipments.page} totalPages={shipments.totalPages} onChange={(next) => load(pending.page, next)} />
                </div>
            )}
        </div>
    );
};

export default ShippingPage;
