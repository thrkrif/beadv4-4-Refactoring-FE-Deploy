import React, { useEffect, useState } from 'react';
import { Package, Truck, CheckCircle, RefreshCw } from 'lucide-react';
import shippingApi from '../../services/api/shippingApi';
import { useAuth } from '../../contexts/AuthContext';

const STATUS = {
    PREPARING: { label: '배송 준비', color: '#8e24aa', icon: Package },
    SHIPPED: { label: '출고 완료', color: '#0277bd', icon: Truck },
    IN_TRANSIT: { label: '배송 중', color: '#00838f', icon: Truck },
    DELIVERED: { label: '배송 완료', color: '#2e7d32', icon: CheckCircle }
};

const toArray = (value: any) => Array.isArray(value) ? value : (value?.data || []);

const ShippingPage = () => {
    const { user } = useAuth();
    const [shipments, setShipments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [message, setMessage] = useState('');
    const [createForm, setCreateForm] = useState({ orderItemId: '', carrier: 'CJ대한통운', trackingNumber: '' });

    const load = async (silent = false) => {
        if (silent) setRefreshing(true); else setLoading(true);
        try {
            setShipments(toArray(await shippingApi.getMine()));
        } catch (error) {
            console.error('배송 조회 실패:', error);
            setMessage('배송 정보를 불러오지 못했습니다.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => { load(); }, []);

    const changeStatus = async (shipment: any, nextStatus: string) => {
        try {
            await shippingApi.updateStatus(shipment.shipmentId, nextStatus);
            setMessage('배송 상태가 변경되었습니다.');
            await load(true);
        } catch (error: any) {
            setMessage(error?.response?.data?.message || error?.message || '배송 상태 변경에 실패했습니다.');
        }
    };

    const createShipment = async (event: React.FormEvent) => {
        event.preventDefault();
        try {
            await shippingApi.create({ ...createForm, orderItemId: Number(createForm.orderItemId) });
            setCreateForm({ orderItemId: '', carrier: 'CJ대한통운', trackingNumber: '' });
            setMessage('배송 정보가 등록되었습니다.');
            await load(true);
        } catch (error: any) {
            setMessage(error?.response?.data?.message || error?.message || '배송 등록에 실패했습니다.');
        }
    };

    if (loading) return <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>배송 정보를 불러오는 중...</div>;

    return (
        <div className="container" style={{ padding: '50px 20px', maxWidth: '1100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: '20px', marginBottom: '30px' }}>
                <div>
                    <p style={{ color: 'var(--accent-primary)', fontWeight: 700, marginBottom: '8px' }}>DELIVERY</p>
                    <h1 style={{ margin: 0, fontSize: '2.2rem' }}>배송 조회</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>주문 상품의 배송 상태와 운송장 정보를 확인하세요.</p>
                </div>
                <button className="btn btn-outline" onClick={() => load(true)} disabled={refreshing}><RefreshCw size={16} /> 새로고침</button>
            </div>

            {message && <div className="card" style={{ padding: '14px 18px', marginBottom: '20px', color: 'var(--accent-primary)' }}>{message}</div>}

            {user?.role === 'SELLER' && (
                <form className="card" onSubmit={createShipment} style={{ padding: '22px 24px', marginBottom: '28px', display: 'grid', gap: '14px' }}>
                    <h2 style={{ fontSize: '1.1rem', margin: 0 }}>배송 등록</h2>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>주문 상세의 주문상품 ID를 입력해 배송을 시작하세요.</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.4fr auto', gap: '10px' }}>
                        <input required type="number" min="1" placeholder="주문상품 ID" value={createForm.orderItemId} onChange={(e) => setCreateForm({ ...createForm, orderItemId: e.target.value })} />
                        <input required placeholder="택배사" value={createForm.carrier} onChange={(e) => setCreateForm({ ...createForm, carrier: e.target.value })} />
                        <input required placeholder="운송장 번호" value={createForm.trackingNumber} onChange={(e) => setCreateForm({ ...createForm, trackingNumber: e.target.value })} />
                        <button className="btn btn-primary" type="submit">등록</button>
                    </div>
                </form>
            )}

            {shipments.length === 0 ? (
                <div className="card" style={{ padding: '70px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}><Package size={44} style={{ opacity: 0.35, marginBottom: '12px' }} /><div>조회할 배송 정보가 없습니다.</div></div>
            ) : (
                <div style={{ display: 'grid', gap: '16px' }}>
                    {shipments.map((shipment) => {
                        const status = STATUS[shipment.status] || STATUS.PREPARING;
                        const Icon = status.icon;
                        const next = shipment.status === 'PREPARING' ? 'SHIPPED' : shipment.status === 'SHIPPED' ? 'IN_TRANSIT' : shipment.status === 'IN_TRANSIT' ? 'DELIVERED' : null;
                        return (
                            <div className="card" key={shipment.shipmentId} style={{ padding: '22px 24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                                    <div>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>주문번호 {shipment.orderNumber}</div>
                                        <h3 style={{ margin: '8px 0 6px' }}>{shipment.productName}</h3>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>주문상품 ID {shipment.orderItemId} · 상품 ID {shipment.productId}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: status.color, fontWeight: 700 }}><Icon size={19} /> {status.label}</div>
                                </div>
                                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>택배사 <strong style={{ color: 'var(--text-primary)' }}>{shipment.carrier}</strong> · 운송장 <strong style={{ color: 'var(--text-primary)' }}>{shipment.trackingNumber}</strong></div>
                                    {user?.role === 'SELLER' && next && <button className="btn btn-outline" onClick={() => changeStatus(shipment, next)}>{STATUS[next].label} 처리</button>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ShippingPage;
