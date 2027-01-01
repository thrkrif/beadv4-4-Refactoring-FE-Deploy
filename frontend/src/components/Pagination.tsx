import React from 'react';

type PaginationProps = {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
};

// page는 백엔드와 같이 0부터 시작한다
const Pagination = ({ page, totalPages, onChange }: PaginationProps) => {
    if (totalPages <= 1) return null;

    return (
        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
            <button type="button" className="btn btn-outline" disabled={page <= 0} onClick={() => onChange(page - 1)}>이전</button>
            <span style={{ color: 'var(--text-secondary)' }}>{page + 1} / {totalPages}</span>
            <button type="button" className="btn btn-outline" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>다음</button>
        </div>
    );
};

export default Pagination;
