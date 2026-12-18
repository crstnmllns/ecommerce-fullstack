import { Link } from 'react-router-dom';
import { Button } from './ui/Button';

export default function ProductCard({ product, onAdd, isDeleting, onEdit, onDelete, canManage }) {
  return (
    <article className="group min-w-0 overflow-hidden rounded-card border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card">
      <Link
        to={`/product/${product._id}`}
        aria-label={`Ver ${product.name}`}
        className="block aspect-[4/5] overflow-hidden bg-slate-100"
      >
        {product.imageURL ? (
          <img
            src={product.imageURL}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-500">Sin imagen</div>
        )}
      </Link>
      <div className="p-4 sm:p-5">
        <Link to={`/product/${product._id}`}>
          <h2 className="line-clamp-2 text-base font-bold leading-snug text-ink-900 group-hover:text-brand-700">
            {product.name}
          </h2>
        </Link>
        {product.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-500">{product.description}</p>
        )}
        <p className="mt-4 text-lg font-black tracking-tight text-ink-900">
          ${Number(product.price).toLocaleString()}
        </p>
        <Button type="button" onClick={() => onAdd(product)} className="mt-4 w-full">
          Añadir al carrito
        </Button>
        {canManage && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={onEdit}>
              Editar
            </Button>
            <Button type="button" variant="outline" onClick={onDelete} disabled={isDeleting}>
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
