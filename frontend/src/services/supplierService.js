
import api from "./api";

const supplierService = {
  getSuppliers: async () => {
    const response = await api.get("/api/suppliers");
    return response.data;
  },

  getSupplierById: async (supplierId) => {
    const response = await api.get(`/api/suppliers/${supplierId}`);
    return response.data;
  },

  createSupplier: async (supplierData) => {
    const response = await api.post("/api/suppliers", supplierData);
    return response.data;
  },

  updateSupplier: async (supplierId, supplierData) => {
    const response = await api.patch(
      `/api/suppliers/${supplierId}`,
      supplierData
    );
    return response.data;
  },

  deactivateSupplier: async (supplierId) => {
    const response = await api.delete(`/api/suppliers/${supplierId}`);
    return response.data;
  },
};

export default supplierService;
