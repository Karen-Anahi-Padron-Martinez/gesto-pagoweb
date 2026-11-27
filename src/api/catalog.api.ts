import { request } from './client';
import { productListSchema } from '../models/catalog';

export const catalogApi = {
  list: () => request(productListSchema, { method: 'GET', url: '/api/pagos/catalogo' }),
};
