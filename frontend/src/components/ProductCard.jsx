import { Link } from 'react-router-dom';
import { Button } from './ui/Button';

export default function ProductCard({ product, onAdd, isDeleting, onEdit, onDelete, canManage }) {
  const imageUrl = product.images?.[0]?.url || product.imageURL;
  return (
    <article className="ui-store-card group min-w-0 overflow-hidden p-3 transition duration-300 hover:-translate-y-1 hover:border-accent-300 hover:shadow-store">
      <Link
        to={`/product/${product._id}`}
        aria-label={`Ver ${product.name}`}
        className="block aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-sand-100"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-graphite-500">Sin imagen</div>
        )}
      </Link>
      <div className="px-2 py-4">
        <Link to={`/product/${product._id}`}>
          <h2 className="line-clamp-2 font-display text-lg font-bold leading-snug text-graphite-900 group-hover:text-accent-700">
            {product.name}
          </h2>
        </Link>
        {product.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-graphite-500">{product.description}</p>
        )}
        <p className="mt-4 text-xl font-black tracking-tight text-graphite-900">
          ${Number(product.price).toLocaleString()}
        </p>
        <Button
          type="button"
          onClick={() => onAdd(product)}
          className="mt-4 w-full"
          disabled={Number(product.stock) <= 0}
        >
          {Number(product.stock) <= 0 ? 'Sin stock' : 'Añadir al carrito'}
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
