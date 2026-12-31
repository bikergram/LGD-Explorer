export const PAGE_SIZES = [25, 50, 100, 200];

interface Props {
  total: number; page: number; size: number;
  onPage: (page: number) => void; onSize: (size: number) => void;
}

export function Pagination({ total, page, size, onPage, onSize }: Props) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <nav className="pagination" aria-label="Pagination">
      <label>Rows per page{' '}
        <select value={size} onChange={(e) => onSize(Number(e.target.value))}>
          {PAGE_SIZES.map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <span>Page {page.toLocaleString('en-IN')} of {pages.toLocaleString('en-IN')}</span>
      <span className="buttons">
        <button disabled={page <= 1} onClick={() => onPage(1)}>First</button>
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
        <button disabled={page >= pages} onClick={() => onPage(pages)}>Last</button>
      </span>
    </nav>
  );
}
