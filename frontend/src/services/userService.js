
import api from "./api";

const userService = {
  getUsers: async () => {
    const response = await api.get("/api/users");
    return response.data;
  },

  createCashier: async (userData) => {
    const response = await api.post("/api/users", userData);
    return response.data;
  },

  deactivateUser: async (userId) => {
    const response = await api.patch(
      `/api/users/${userId}/deactivate`
    );
    return response.data;
  },

  activateUser: async (userId) => {
    const response = await api.patch(
      `/api/users/${userId}/activate`
    );
    return response.data;
  },
};

export default userService;
