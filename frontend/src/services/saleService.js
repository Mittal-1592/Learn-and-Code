import api from "./api";

const saleService = {
  createSale: async (saleData) => {
    const response = await api.post("/api/sales", saleData);
    return response.data;
  },

  getSalesHistory: async (limit = 50, skip = 0) => {
    const response = await api.get("/api/sales", {
      params: { limit, skip },
    });

    return response.data;
  },
};

export default saleService;