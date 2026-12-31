import { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import StatusState from '../components/StatusState';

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
    category: '',
    description: '',
    price: '',
    imageURL: '',
    stock: ''
  });

  useEffect(() => {
    if (isLoading) return undefined;
    if (!user || user.role !== 'admin') {
      setIsLoadingProduct(false);
      return undefined;
    }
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
          category: data.category || '',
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
  }, [id, isEdit, isLoading, reloadKey, user]);

  if (isLoading) {
    return <StatusState eyebrow="Cuenta" title="Verificando sesión..." />;
  }

  if (!user) {
    return (
      <StatusState
        eyebrow="Cuenta"
        title="Acceso denegado"
        description="Debes iniciar sesión con una cuenta administradora."
        tone="danger"
        actionLabel="Iniciar sesión"
        actionTo="/login"
      />
    );
  }

  if (user.role !== 'admin') {
    return (
      <StatusState
        eyebrow="Cuenta"
        title="Acceso denegado"
        description="Se requiere una cuenta administradora para gestionar productos."
        tone="danger"
        actionLabel="Volver al catálogo"
        actionTo="/products"
      />
    );
  }

  if (isLoadingProduct) {
    return <StatusState eyebrow="Catálogo" title="Cargando producto..." />;
  }

  if (isNotFound) {
    return (
      <StatusState
        eyebrow="Producto"
        title="Producto no encontrado"
        actionLabel="Volver al catálogo"
        actionTo="/products"
      />
    );
  }

  if (loadError) {
    return (
      <StatusState
        eyebrow="Error"
        title="No se pudo cargar"
        description={loadError}
        tone="danger"
        actionLabel="Reintentar"
        onAction={() => setReloadKey((key) => key + 1)}
      />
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
    category: 'Categoría',
    description: 'Descripción',
    imageURL: 'URL de imagen',
    price: 'Precio',
    stock: 'Existencias'
  };

  return (
    <main className="ui-container flex-1 py-10 sm:py-14">
      <Card className="mx-auto max-w-2xl rounded-[1.75rem] border-sand-200 shadow-store">
        <CardContent className="p-6 sm:p-8">
      <p className="ui-eyebrow mb-3">
        {isEdit ? 'Administración' : 'Nuevo ingreso'}
      </p>
      <h1 className="ui-page-heading text-3xl">
        {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
      </h1>
      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        {submitError && <p role="alert" className="ui-alert-error">{submitError}</p>}
        {Object.entries(fieldLabels).map(([field, label]) => (
          <div key={field} className="space-y-1">
            <Label htmlFor={`product-${field}`}>{label}</Label>
            <Input
              id={`product-${field}`}
              name={field}
              type={field === 'price' || field === 'stock' ? 'number' : 'text'}
              min={field === 'price' ? 1 : field === 'stock' ? 0 : undefined}
              step={field === 'price' || field === 'stock' ? 1 : undefined}
              list={field === 'category' ? 'product-category-options' : undefined}
              value={form[field]}
              onChange={handleChange}
              required
            />
            {field === 'category' && (
              <datalist id="product-category-options">
                <option value="Zapatillas" />
                <option value="Televisores" />
                <option value="Parlantes" />
              </datalist>
            )}
          </div>
        ))}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Producto'}
        </Button>
      </form>
        </CardContent>
      </Card>
    </main>
  );
}
