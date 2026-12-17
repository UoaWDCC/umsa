import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
} from "react-icons/fi";
export default function Pagination({
  page,
  pages,
  onChange,
  label = "Pages",
  className = "",
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  label?: string;
  className?: string;
}) {
  if (pages <= 1) return null;
  const button =
    "grid h-10 min-w-10 place-items-center rounded-full border border-gray-150 bg-white p-2 text-accent1-primary disabled:opacity-30";
  return (
    <nav
      aria-label={label}
      className={`relative z-10 my-8 flex flex-wrap items-center justify-center gap-2 ${className}`}
    >
      <button
        className={button}
        aria-label="First page"
        disabled={page === 1}
        onClick={() => onChange(1)}
      >
        <FiChevronsLeft />
      </button>
      <button
        className={button}
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        <FiChevronLeft />
      </button>
      <span className="px-3 text-sm text-accent1-primary">
        {page} / {pages}
      </span>
      <button
        className={button}
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
      >
        <FiChevronRight />
      </button>
      <button
        className={button}
        aria-label="Last page"
        disabled={page === pages}
        onClick={() => onChange(pages)}
      >
        <FiChevronsRight />
      </button>
    </nav>
  );
}
