import http from "./client";

// A jobseeker's own services ("My Services")
const myServices = {
  list: () => http.get("/my-services"),
  create: (data) => http.post("/my-services", data),
  update: (id, data) => http.put(`/my-services/${id}`, data),
  remove: (id) => http.delete(`/my-services/${id}`),
};

export default myServices;