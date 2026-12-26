
import api from "./api";

const dashboardService = {
  getOverview: async () => {
    const response = await api.get("/api/dashboard/overview");
    return response.data;
  },
};

export default dashboardService;
