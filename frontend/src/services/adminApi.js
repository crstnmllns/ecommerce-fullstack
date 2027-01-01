import api from './api';

const toQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

const withSignal = (options = {}) => (options.signal ? { signal: options.signal } : {});

export const getAdminSummary = (params, options) =>
  api.get(`/admin/dashboard/summary${toQuery(params)}`, withSignal(options)).then(({ data }) => data);

export const getAdminOrders = (params, options) =>
  api.get(`/admin/orders${toQuery(params)}`, withSignal(options)).then(({ data }) => data);

export const getAdminCustomers = (params, options) =>
  api.get(`/admin/customers/stats${toQuery(params)}`, withSignal(options)).then(({ data }) => data);

export const getAdminProducts = (params, options) =>
  api.get(`/admin/products/performance${toQuery(params)}`, withSignal(options)).then(({ data }) => data);

export const getAdminPayments = (params, options) =>
  api.get(`/admin/payments${toQuery(params)}`, withSignal(options)).then(({ data }) => data);

export const syncHistoricalStripe = () =>
  api.post('/admin/payments/sync-historical').then(({ data }) => data);

export const getAdminReconciliation = (options) =>
  api.get('/admin/payments/reconciliation', withSignal(options)).then(({ data }) => data);

export const resolveAdminOrderInventory = (orderId) =>
  api.post(`/admin/orders/${orderId}/resolve-inventory`).then(({ data }) => data);

export const refundAdminOrder = (orderId, payload) =>
  api.post(`/admin/orders/${orderId}/refund`, payload).then(({ data }) => data);

export const downloadAdminOrders = async (params) => {
  const response = await api.get(`/admin/reports/export${toQuery(params)}`, {
    responseType: 'blob'
  });

  const contentType = response.headers?.['content-type'] || '';
  if (contentType.includes('application/json')) {
    const text = await response.data.text();
    let message = 'No se pudo exportar el reporte.';
    try {
      message = JSON.parse(text).message || message;
    } catch {
      // Se conserva el mensaje genérico si el cuerpo no es JSON.
    }
    throw new Error(message);
  }

  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'orders.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);

  return {
    total: Number(response.headers?.['x-export-total'] || 0),
    truncated: response.headers?.['x-export-truncated'] === 'true'
  };
};
