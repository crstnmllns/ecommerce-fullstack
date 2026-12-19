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

export const getAdminSummary = (params) =>
  api.get(`/admin/dashboard/summary${toQuery(params)}`).then(({ data }) => data);

export const getAdminOrders = (params) =>
  api.get(`/admin/orders${toQuery(params)}`).then(({ data }) => data);

export const getAdminCustomers = (params) =>
  api.get(`/admin/customers/stats${toQuery(params)}`).then(({ data }) => data);

export const getAdminProducts = (params) =>
  api.get(`/admin/products/performance${toQuery(params)}`).then(({ data }) => data);

export const getAdminPayments = (params) =>
  api.get(`/admin/payments${toQuery(params)}`).then(({ data }) => data);

export const syncHistoricalStripe = () =>
  api.post('/admin/payments/sync-historical').then(({ data }) => data);

export const downloadAdminOrders = async (params) => {
  const response = await api.get(`/admin/reports/orders.csv${toQuery(params)}`, {
    responseType: 'blob'
  });
  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'orders.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};
