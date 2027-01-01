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

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
  reader.readAsDataURL(file);
});

export default function ProductForm() {
  const { user, isLoading } = useContext(AuthContext);
  const { id } = useParams();
  const isEdit = Boolean(id);
  const nav = useNavigate();
  const [isLoadingProduct, setIsLoadingProduct] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    imageURL: '',
    sku: '',
    isActive: true,
    stock: '',
    images: []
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
          description: data.description || '',
          price: data.price,
          imageURL: data.imageURL || '',
          sku: data.sku || '',
          isActive: data.isActive !== false,
          stock: data.stock,
          images: Array.isArray(data.images) ? data.images : []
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

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    if (form.images.length + files.length > MAX_IMAGES) {
      setSubmitError(`El producto admite como máximo ${MAX_IMAGES} imágenes.`);
      return;
    }

    const invalid = files.find((file) => !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES);
    if (invalid) {
      setSubmitError('Solo se permiten imágenes JPEG, PNG o WebP de hasta 5 MB.');
      return;
    }

    setSubmitError('');
    setIsUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        const { data } = await api.post('/products/images', {
          fileName: file.name,
          mimeType: file.type,
          data: String(dataUrl),
          alt: file.name.replace(/\.[^.]+$/, '')
        });
        uploaded.push({
          ...data.image,
          order: form.images.length + uploaded.length
        });
      }
      setForm((current) => {
        const nextImages = [...current.images, ...uploaded];
        return {
          ...current,
          images: nextImages,
          imageURL: current.imageURL || nextImages[0]?.url || ''
        };
      });
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'No se pudo subir la imagen. Inténtalo nuevamente.'));
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = async (index) => {
    const image = form.images[index];
    setForm((current) => {
      const images = current.images
        .filter((_, itemIndex) => itemIndex !== index)
        .map((item, itemIndex) => ({ ...item, order: itemIndex }));
      return {
        ...current,
        images,
        imageURL: image?.url === current.imageURL ? (images[0]?.url || '') : current.imageURL
      };
    });
    if (image?.key) {
      try {
        await api.delete('/products/images', { data: { provider: image.provider, key: image.key } });
      } catch {
        // El backend también limpia imágenes huérfanas al guardar/eliminar el producto.
      }
    }
  };

  const moveImage = (index, direction) => {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.images.length) return current;
      const images = [...current.images];
      [images[index], images[target]] = [images[target], images[index]];
      return {
        ...current,
        images: images.map((image, order) => ({ ...image, order }))
      };
    });
  };

  const updateImageAlt = (index, alt) => {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, itemIndex) => (itemIndex === index ? { ...image, alt } : image))
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);
    const orderedImages = form.images.map((image, order) => ({ ...image, order }));
    const payload = {
      name: form.name,
      category: form.category,
      description: form.description,
      price: Number(form.price),
      stock: Number(form.stock),
      imageURL: orderedImages[0]?.url || form.imageURL || '',
      images: orderedImages
    };
    if (form.sku.trim()) payload.sku = form.sku.trim();
    payload.isActive = form.isActive;

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      nav('/products');
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'No se pudo guardar el producto. Inténtalo nuevamente.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="ui-container flex-1 py-10 sm:py-14">
      <Card className="mx-auto max-w-3xl rounded-[1.75rem] border-sand-200 shadow-store">
        <CardContent className="p-6 sm:p-8">
          <p className="ui-eyebrow mb-3">
            {isEdit ? 'Administración' : 'Nuevo ingreso'}
          </p>
          <h1 className="ui-page-heading text-3xl">
            {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
          </h1>
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {submitError && <p role="alert" className="ui-alert-error">{submitError}</p>}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="product-name">Nombre</Label>
                <Input id="product-name" name="name" value={form.name} onChange={handleChange} required maxLength={120} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="product-category">Categoría</Label>
                <Input
                  id="product-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  list="product-category-options"
                  required
                  maxLength={100}
                />
                <datalist id="product-category-options">
                  <option value="Zapatillas" />
                  <option value="Televisores" />
                  <option value="Parlantes" />
                </datalist>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="product-description">Descripción</Label>
              <textarea
                id="product-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                maxLength={2000}
                className="w-full rounded-lg border border-sand-200 bg-white px-4 py-3 text-sm text-graphite-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="product-price">Precio</Label>
                <Input id="product-price" name="price" type="number" min={1} step={1} value={form.price} onChange={handleChange} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="product-stock">Existencias</Label>
                <Input id="product-stock" name="stock" type="number" min={0} step={1} value={form.stock} onChange={handleChange} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="product-sku">SKU (opcional)</Label>
                <Input id="product-sku" name="sku" value={form.sku} onChange={handleChange} maxLength={100} />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
              <div className="space-y-1">
                <Label htmlFor="product-imageURL">URL de imagen principal (opcional)</Label>
                <Input
                  id="product-imageURL"
                  name="imageURL"
                  value={form.imageURL}
                  onChange={handleChange}
                  maxLength={2048}
                  placeholder="https://..."
                />
              </div>
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-graphite-700">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-4 w-4 accent-accent-600"
                />
                Producto publicado en el catálogo
              </label>
            </div>

            <section className="space-y-3 rounded-2xl border border-sand-200 bg-sand-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-graphite-900">Imágenes del producto</p>
                  <p className="text-xs text-graphite-500">Hasta {MAX_IMAGES} imágenes JPEG, PNG o WebP de 5 MB.</p>
                </div>
                <label className={`ui-button-secondary inline-flex cursor-pointer items-center ${isUploading ? 'opacity-60' : ''}`}>
                  {isUploading ? 'Subiendo...' : 'Subir imágenes'}
                  <input
                    type="file"
                    accept={ALLOWED_IMAGE_TYPES.join(',')}
                    multiple
                    className="sr-only"
                    onChange={handleImageUpload}
                    disabled={isUploading || form.images.length >= MAX_IMAGES}
                  />
                </label>
              </div>

              {form.images.length === 0 ? (
                <p className="text-sm text-graphite-500">Todavía no hay imágenes subidas.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {form.images.map((image, index) => (
                    <li key={image.key || image.url || index} className="flex gap-3 rounded-xl border border-sand-200 bg-white p-3">
                      <img src={image.url} alt={image.alt || form.name || 'Imagen del producto'} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input
                          aria-label={`Texto alternativo de la imagen ${index + 1}`}
                          value={image.alt || ''}
                          onChange={(event) => updateImageAlt(index, event.target.value)}
                          placeholder="Texto alternativo"
                          maxLength={200}
                        />
                        <div className="flex flex-wrap gap-1">
                          <button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0} className="rounded border border-sand-200 px-2 py-1 text-xs font-bold text-graphite-700 disabled:opacity-40" aria-label="Mover imagen antes">↑</button>
                          <button type="button" onClick={() => moveImage(index, 1)} disabled={index === form.images.length - 1} className="rounded border border-sand-200 px-2 py-1 text-xs font-bold text-graphite-700 disabled:opacity-40" aria-label="Mover imagen después">↓</button>
                          <button type="button" onClick={() => removeImage(index)} className="rounded border border-red-200 px-2 py-1 text-xs font-bold text-red-700" aria-label="Eliminar imagen">Eliminar</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Button type="submit" disabled={isSubmitting || isUploading} className="w-full">
              {isSubmitting ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Producto'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
