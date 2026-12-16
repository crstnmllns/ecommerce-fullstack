import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

export default function ProductForm() {
  const { user, isLoading } = useContext(AuthContext);
  const { id } = useParams();
  const isEdit = Boolean(id);
  const nav = useNavigate();
  const [isLoadingProduct, setIsLoadingProduct] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    imageURL: '',
    stock: ''
  });

  useEffect(() => {
    if (!isEdit) {
      setLoadError('');
      setIsNotFound(false);
      setIsLoadingProduct(false);
      return undefined;
    }

    let active = true;
    setIsLoadingProduct(true);
    setLoadError('');
    setIsNotFound(false);

    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setForm({
          name: data.name,
          description: data.description,
          price: data.price,
          imageURL: data.imageURL,
          stock: data.stock
        });
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) {
          setIsNotFound(true);
          return;
        }
        setLoadError(getApiErrorMessage(error, 'No se pudo cargar el producto. Inténtalo nuevamente.'));
      })
      .finally(() => {
        if (active) setIsLoadingProduct(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, reloadKey]);

  if (isLoading) {
    return <p className="text-center mt-12">Verificando sesión...</p>;
  }

  if (!user) {
    return <p className="text-center text-red-500 mt-12">Acceso denegado</p>;
  }

  if (isLoadingProduct) {
    return <p role="status" className="text-center mt-12">Cargando producto...</p>;
  }

  if (isNotFound) {
    return (
      <main className="mx-auto mt-12 max-w-xl space-y-4 text-center">
        <h1 className="text-2xl font-bold">Producto no encontrado</h1>
        <Link to="/products" className="text-indigo-600 underline">Volver al catálogo</Link>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto mt-12 max-w-xl space-y-4 text-center">
        <p role="alert" className="text-red-600">{loadError}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
        >
          Reintentar
        </button>
      </main>
    );
  }

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };
    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      nav('/products');
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'No se pudo guardar el producto. Inténtalo nuevamente.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldLabels = {
    name: 'Nombre',
    description: 'Descripción',
    imageURL: 'URL de imagen',
    price: 'Precio',
    stock: 'Existencias'
  };

  return (
    <main className="mx-3 mt-8 max-w-md rounded-lg bg-white p-5 shadow-lg sm:mx-auto sm:mt-12 sm:p-6">
      <h1 className="mb-4 text-2xl font-bold text-indigo-600">
        {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}
        {Object.entries(fieldLabels).map(([field, label]) => (
          <div key={field} className="space-y-1">
            <label htmlFor={`product-${field}`} className="block font-medium text-gray-700">
              {label}
            </label>
            <input
              id={`product-${field}`}
              name={field}
              type={field === 'price' || field === 'stock' ? 'number' : 'text'}
              min={field === 'price' ? 1 : field === 'stock' ? 0 : undefined}
              step={field === 'price' || field === 'stock' ? 1 : undefined}
              value={form[field]}
              onChange={handleChange}
              required
              className="w-full rounded border px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        ))}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
        >
          {isSubmitting ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Producto'}
        </button>
      </form>
    </main>
  );
}
