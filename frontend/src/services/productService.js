
import api from "./api";

const productService = {
  getProducts: async (params = {}) => {
    const response = await api.get("/api/products", { params });
    return response.data;
  },

  getLowStockProducts: async () => {
    const response = await api.get("/api/products/low-stock");
    return response.data;
  },

  createProduct: async (productData) => {
    const response = await api.post("/api/products", productData);
    return response.data;
  },

  updateProduct: async (productId, productData) => {
    const response = await api.patch(
      `/api/products/${productId}`,
      productData
    );
    return response.data;
  },

  deleteProduct: async (productId) => {
    const response = await api.delete(`/api/products/${productId}`);
    return response.data;
  },

  adjustStock: async (productId, adjustmentData) => {
    const response = await api.post(
      `/api/products/${productId}/stock-adjustments`,
      adjustmentData
    );
    return response.data;
  },
};

export default productService;
