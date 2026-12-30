import { runtimeConfig } from '../config/runtime';

const API_BASE = runtimeConfig.backendBase.replace(/\/$/, '');

const getAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('authToken') || localStorage.getItem('token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (response: Response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
};

export const crudAPI = {
  doAll: async (payload: any) => {
    const response = await fetch(`${API_BASE}/doAll`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  getRecords: async (table: string, where: any = null, order_by: any = null) => {
    return crudAPI.doAll({ action: 'get', table, where, order_by });
  },

  insertRecord: async (table: string, data: any) => {
    return crudAPI.doAll({ action: 'insert', table, data });
  },

  updateRecord: async (table: string, data: any, where: any) => {
    return crudAPI.doAll({ action: 'update', table, data, where });
  },

  softDeleteRecord: async (table: string, where: any) => {
    return crudAPI.doAll({ action: 'soft_delete', table, where });
  },
};

export const websiteAPI = {
  getHeroBanners: async () =>
    crudAPI.getRecords('homepage_sections', { type: 'hero', enabled: 1, is_deleted: 0 }, { order_position: 'ASC' }),

  getFeatureSections: async () =>
    crudAPI.getRecords('homepage_sections', { type: 'feature-section', enabled: 1, is_deleted: 0 }, { order_position: 'ASC' }),

  getCollectionSections: async () =>
    crudAPI.getRecords('homepage_sections', { type: 'collection', enabled: 1, is_deleted: 0 }, { order_position: 'ASC' }),

  getStorySection: async () =>
    crudAPI.getRecords('homepage_sections', { type: 'story-upload', enabled: 1, is_deleted: 0 }, { order_position: 'ASC' }),

  getHomepageSections: async (sectionType: string | null = null) => {
    const where: any = { enabled: 1, is_deleted: 0 };
    if (sectionType) where.type = sectionType;
    return crudAPI.getRecords('homepage_sections', where, { order_position: 'ASC' });
  },
};

export const invoiceAPI = {
  getInvoices: async () => crudAPI.doAll({ action: 'get', table: 'invoice_details' }),
  getInvoiceById: async (id: number | string) =>
    crudAPI.doAll({ action: 'get', table: 'invoice_details', where: { id } }),
};
