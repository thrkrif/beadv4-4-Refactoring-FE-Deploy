import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import couponApi from '../../services/api/couponApi';

const emptyForm = {
    code: '', name: '', discountType: 'PERCENTAGE', discountValue: '10',
    minimumOrderAmount: '0', maximumDiscountAmount: '', totalQuantity: '100',
    startsAt: '', expiresAt: ''
};

const toArray = (value: any) => Array.isArray(value) ? value : (value?.data || []);
const formatDiscount = (coupon: any) => coupon.discountType === 'PERCENTAGE'
    ? `${coupon.discountValue}% 할인`
    : `${Number(coupon.discountValue || 0).toLocaleString()}원 할인`;

const toDateTimeLocal = (date: Date) => {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const AdminCouponPage = () => {
    const { user } = useAuth();
    const [coupons, setCoupons] = useState<any[]>([]);
    const [form, setForm] = useState({
        ...emptyForm,
        startsAt: toDateTimeLocal(new Date()),
        expiresAt: toDateTimeLocal(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            setCoupons(toArray(await couponApi.getAdminCoupons()));
        } catch (error: any) {
            setMessage(error?.response?.data?.message || '관리자 쿠폰 목록을 불러오지 못했습니다.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.role === 'ADMIN') load();
        else setLoading(false);
    }, [user?.role]);

    const updateField = (name: string, value: string) => setForm((previous) => ({ ...previous, [name]: value }));

    const create = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setMessage('');
        try {
            await couponApi.createCoupon({
                ...form,
                discountValue: Number(form.discountValue),
                minimumOrderAmount: Number(form.minimumOrderAmount),
                maximumDiscountAmount: form.maximumDiscountAmount ? Number(form.maximumDiscountAmount) : null,
                totalQuantity: Number(form.totalQuantity)
            });
            setMessage('쿠폰이 생성되었습니다.');
            setForm({ ...emptyForm, startsAt: form.startsAt, expiresAt: form.expiresAt });
            await load();
        } catch (error: any) {
            setMessage(error?.response?.data?.message || error?.message || '쿠폰 생성에 실패했습니다.');
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (coupon: any) => {
        try {
            await couponApi.updateActive(coupon.id, !coupon.active);
            await load();
        } catch (error: any) {
            setMessage(error?.response?.data?.message || '쿠폰 상태 변경에 실패했습니다.');
        }
    };

    if (loading) return <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>관리자 쿠폰을 불러오는 중...</div>;
    if (user?.role !== 'ADMIN') return <div className="container" style={{ padding: '100px 20px', textAlign: 'center' }}><ShieldCheck size={52} color="var(--accent-secondary)" /><h1>관리자 전용 페이지입니다.</h1><p style={{ color: 'var(--text-secondary)' }}>관리자 계정으로 로그인해주세요.</p></div>;

    return (
        <div className="container" style={{ padding: '50px 20px', maxWidth: '1150px' }}>
            <div style={{ marginBottom: '30px' }}>
                <p style={{ color: 'var(--accent-primary)', fontWeight: 700, marginBottom: '8px' }}>ADMIN CONSOLE</p>
                <h1 style={{ margin: 0, fontSize: '2.2rem' }}>쿠폰 관리</h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>쿠폰을 생성하고 발급 가능 상태를 관리합니다.</p>
            </div>

            {message && <div className="card" style={{ padding: '14px 18px', marginBottom: '20px', color: 'var(--accent-primary)' }}>{message}</div>}

            <form className="card" onSubmit={create} style={{ padding: '26px', marginBottom: '36px', display: 'grid', gap: '16px' }}>
                <h2 style={{ fontSize: '1.2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Plus size={19} /> 새 쿠폰 만들기</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <input required placeholder="쿠폰 코드" value={form.code} onChange={(e) => updateField('code', e.target.value)} />
                    <input required placeholder="쿠폰 이름" value={form.name} onChange={(e) => updateField('name', e.target.value)} />
                    <select value={form.discountType} onChange={(e) => updateField('discountType', e.target.value)}><option value="PERCENTAGE">퍼센트 할인</option><option value="FIXED">정액 할인</option></select>
                    <input required type="number" min="1" placeholder="할인 값" value={form.discountValue} onChange={(e) => updateField('discountValue', e.target.value)} />
                    <input required type="number" min="0" placeholder="최소 주문 금액" value={form.minimumOrderAmount} onChange={(e) => updateField('minimumOrderAmount', e.target.value)} />
                    <input type="number" min="1" placeholder="최대 할인 금액(선택)" value={form.maximumDiscountAmount} onChange={(e) => updateField('maximumDiscountAmount', e.target.value)} />
                    <input required type="number" min="1" placeholder="발급 수량" value={form.totalQuantity} onChange={(e) => updateField('totalQuantity', e.target.value)} />
                    <label style={{ display: 'grid', gap: '5px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>시작일<input required type="datetime-local" value={form.startsAt} onChange={(e) => updateField('startsAt', e.target.value)} /></label>
                    <label style={{ display: 'grid', gap: '5px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>종료일<input required type="datetime-local" value={form.expiresAt} onChange={(e) => updateField('expiresAt', e.target.value)} /></label>
                </div>
                <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? '생성 중...' : '쿠폰 생성'}</button>
            </form>

            <section>
                <h2 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>전체 쿠폰 ({coupons.length})</h2>
                <div style={{ display: 'grid', gap: '12px' }}>
                    {coupons.map((coupon) => (
                        <div className="card" key={coupon.id} style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><strong>{coupon.name}</strong><code>{coupon.code}</code><span style={{ color: coupon.active ? 'var(--accent-primary)' : 'var(--text-muted)', fontSize: '0.8rem' }}>{coupon.active ? '발급 중' : '중지'}</span></div>
                                <div style={{ color: 'var(--accent-primary)', fontWeight: 800, marginTop: '7px' }}>{formatDiscount(coupon)}</div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', marginTop: '5px' }}>발급 {coupon.issuedQuantity} / {coupon.totalQuantity} · {new Date(coupon.startsAt).toLocaleString()} ~ {new Date(coupon.expiresAt).toLocaleString()}</div>
                            </div>
                            <button className="btn btn-outline" onClick={() => toggle(coupon)}>{coupon.active ? <><Ban size={16} /> 발급 중지</> : <><CheckCircle size={16} /> 발급 재개</>}</button>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default AdminCouponPage;
