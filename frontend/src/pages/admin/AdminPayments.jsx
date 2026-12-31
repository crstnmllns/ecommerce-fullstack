import { useEffect, useState } from 'react';
import {
  getAdminPayments,
  getAdminReconciliation,
  refundAdminOrder,
  resolveAdminOrderInventory
} from '../../services/adminApi';
import { Button } from '../../components/ui/Button';
import AdminFilters from '../../components/admin/AdminFilters';
import AdminTable from '../../components/admin/AdminTable';
import StatusBadge from '../../components/admin/StatusBadge';

const clp = (value) => `$${Number(value || 0).toLocaleString('es-CL')}`;
const formatDate = (value) => value ? new Date(value).toLocaleString('es-CL') : '-';
const requestErrorMessage = (error, fallback) => error?.response?.data?.message || error?.message || fallback;
const createIdempotencyKey = () => {
  const random = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return random.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100).padEnd(8, '0');
};

export default function AdminPayments() {
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [data, setData] = useState({ payments: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conflictsLoading, setConflictsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [refundForm, setRefundForm] = useState(null);
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminPayments(filters, { signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(requestErrorMessage(requestError, 'No se pudieron cargar los pagos.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setConflictsLoading(true);
    getAdminReconciliation({ signal: controller.signal })
      .then((result) => {
        setConflicts(result.inventoryConflicts || result.conflicts || []);
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setActionError(requestErrorMessage(requestError, 'No se pudieron cargar los conflictos de inventario.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setConflictsLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const updateFilters = (patch) => setFilters((current) => ({ ...current, ...patch }));
  const refresh = () => setReloadKey((current) => current + 1);
  const pages = Math.max(data.pagination.pages || 0, 1);

  const handleResolveInventory = async (orderId) => {
    setBusyOrderId(orderId);
    setActionError('');
    setMessage('');
    try {
      await resolveAdminOrderInventory(orderId);
      setMessage(`Inventario del pedido ${orderId} aplicado correctamente.`);
      refresh();
    } catch (requestError) {
      setActionError(requestErrorMessage(requestError, 'No se pudo resolver el conflicto de inventario.'));
    } finally {
      setBusyOrderId(null);
    }
  };

  const openRefundForm = (payment) => {
    const remaining = Math.max(Number(payment.totalAmount || 0) - Number(payment.refundedAmount || 0), 0);
    setActionError('');
    setMessage('');
    setRefundForm({
      orderId: payment._id,
      remaining,
      amount: String(remaining),
      reason: 'requested_by_customer',
      idempotencyKey: createIdempotencyKey()
    });
  };

  const submitRefund = async (event) => {
    event.preventDefault();
    if (!refundForm) return;
    const amount = Number(refundForm.amount);
    if (!Number.isInteger(amount) || amount <= 0 || amount > refundForm.remaining) {
      setActionError(`Ingresa un monto entero entre 1 y ${clp(refundForm.remaining)}.`);
      return;
    }

    setSubmittingRefund(true);
    setActionError('');
    setMessage('');
    try {
      const result = await refundAdminOrder(refundForm.orderId, {
        amount,
        reason: refundForm.reason,
        idempotencyKey: refundForm.idempotencyKey
      });
      setMessage(result.duplicate
        ? `El reembolso del pedido ${refundForm.orderId} ya había sido procesado.`
        : `Reembolso de ${clp(result.amount)} procesado para el pedido ${refundForm.orderId}.`);
      setRefundForm(null);
      refresh();
    } catch (requestError) {
      setActionError(requestErrorMessage(requestError, 'No se pudo procesar el reembolso.'));
    } finally {
      setSubmittingRefund(false);
    }
  };

  const columns = [
    { key: 'stripeSessionId', label: 'Sesión Stripe', className: 'px-5 py-4 font-mono text-xs', render: (payment) => payment.stripeSessionId },
    { key: 'stripePaymentIntentId', label: 'PaymentIntent', className: 'font-mono text-xs', render: (payment) => payment.stripePaymentIntentId || '-' },
    { key: 'status', label: 'Pedido', render: (payment) => <StatusBadge value={payment.status} /> },
    { key: 'paymentStatus', label: 'Pago', render: (payment) => <StatusBadge value={payment.paymentStatus} /> },
    { key: 'refundStatus', label: 'Reembolso', render: (payment) => <StatusBadge value={payment.refundStatus} /> },
    { key: 'totalAmount', label: 'Importe', className: 'font-bold', render: (payment) => clp(payment.totalAmount) },
    { key: 'refundedAmount', label: 'Reembolsado', render: (payment) => clp(payment.refundedAmount) },
    { key: 'netAmount', label: 'Neto', className: 'font-bold', render: (payment) => clp(payment.netAmount ?? payment.totalAmount - payment.refundedAmount) },
    {
      key: 'actions',
      label: 'Acciones',
      render: (payment) => {
        const remaining = Number(payment.totalAmount || 0) - Number(payment.refundedAmount || 0);
        if (payment.status !== 'paid' || payment.refundStatus === 'refunded' || remaining <= 0) {
          return <span className="text-graphite-500">-</span>;
        }
        return (
          <Button variant="outline" type="button" onClick={() => openRefundForm(payment)}>
            Reembolsar
          </Button>
        );
      }
    }
  ];

  const conflictColumns = [
    { key: '_id', label: 'Pedido', className: 'px-5 py-4 font-mono text-xs', render: (order) => order._id },
    { key: 'createdAt', label: 'Fecha', render: (order) => formatDate(order.createdAt) },
    {
      key: 'items',
      label: 'Artículos',
      render: (order) => (order.items || []).map((item) => `${item.name} x${item.quantity}`).join(', ') || '-'
    },
    { key: 'totalAmount', label: 'Total', className: 'font-bold', render: (order) => clp(order.totalAmount) },
    { key: 'paymentStatus', label: 'Pago', render: (order) => <StatusBadge value={order.paymentStatus} /> },
    { key: 'inventoryStatus', label: 'Inventario', render: (order) => <StatusBadge value={order.inventoryStatus} /> },
    {
      key: 'actions',
      label: 'Acciones',
      render: (order) => (
        <Button
          type="button"
          disabled={busyOrderId === order._id}
          onClick={() => handleResolveInventory(order._id)}
        >
          {busyOrderId === order._id ? 'Reintentando...' : 'Reintentar inventario'}
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-700">Administración</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-graphite-900">Pagos y reembolsos</h1>
      </div>

      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
      {actionError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}

      <section aria-labelledby="inventory-conflicts-heading" className="space-y-3">
        <div>
          <h2 id="inventory-conflicts-heading" className="text-xl font-black tracking-tight text-graphite-900">Conflictos de inventario</h2>
          <p className="mt-1 text-sm text-graphite-500">Pedidos pagados a los que aún no se les descontó el stock.</p>
        </div>
        <AdminTable
          columns={conflictColumns}
          rows={conflicts}
          loading={conflictsLoading}
          minWidth="900px"
          emptyMessage="Sin conflictos de inventario pendientes."
        />
      </section>

      {refundForm && (
        <section aria-labelledby="refund-form-heading" className="rounded-card border border-sand-200 bg-white p-5">
          <h2 id="refund-form-heading" className="text-xl font-black tracking-tight text-graphite-900">Reembolsar pedido</h2>
          <p className="mt-1 text-sm text-graphite-500">
            Pedido <span className="font-mono text-xs">{refundForm.orderId}</span> · Saldo reembolsable {clp(refundForm.remaining)}
          </p>
          <form onSubmit={submitRefund} className="mt-4 flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 text-sm font-semibold text-graphite-700">
              Monto (CLP)
              <input
                aria-label="Monto del reembolso"
                type="number"
                min="1"
                max={refundForm.remaining}
                step="1"
                required
                value={refundForm.amount}
                onChange={(event) => setRefundForm((current) => ({ ...current, amount: event.target.value }))}
                className="h-11 w-44 rounded-lg border border-sand-300 bg-white px-3 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-graphite-700">
              Motivo
              <select
                aria-label="Motivo del reembolso"
                value={refundForm.reason}
                onChange={(event) => setRefundForm((current) => ({ ...current, reason: event.target.value }))}
                className="h-11 rounded-lg border border-sand-300 bg-white px-3 text-sm"
              >
                <option value="requested_by_customer">Solicitud del cliente</option>
                <option value="duplicate">Duplicado</option>
                <option value="fraudulent">Fraudulento</option>
              </select>
            </label>
            <div className="flex gap-2">
              <Button type="submit" disabled={submittingRefund}>
                {submittingRefund ? 'Procesando...' : 'Confirmar reembolso'}
              </Button>
              <Button variant="secondary" type="button" disabled={submittingRefund} onClick={() => setRefundForm(null)}>
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}

      <AdminFilters filters={filters} onChange={(patch) => updateFilters({ ...patch, page: 1 })}>
        <select
          aria-label="Reembolso"
          value={filters.refundStatus || ''}
          onChange={(event) => updateFilters({ refundStatus: event.target.value, page: 1 })}
          className="h-11 rounded-lg border border-sand-300 bg-white px-3 text-sm"
        >
          <option value="">Todos los reembolsos</option>
          <option value="none">Sin reembolso</option>
          <option value="partial">Parcial</option>
          <option value="refunded">Total</option>
        </select>
      </AdminFilters>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <AdminTable
        columns={columns}
        rows={data.payments}
        loading={loading}
        minWidth="1100px"
        emptyMessage="Sin pagos registrados."
      />
      <div className="flex items-center justify-between">
        <p className="text-sm text-graphite-500">
          Página {data.pagination.page} de {pages} · {data.pagination.total || 0} pagos
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" type="button" disabled={filters.page <= 1} onClick={() => updateFilters({ page: filters.page - 1 })}>Anterior</Button>
          <Button type="button" disabled={filters.page >= pages} onClick={() => updateFilters({ page: filters.page + 1 })}>Siguiente</Button>
        </div>
      </div>
    </div>
  );
}
