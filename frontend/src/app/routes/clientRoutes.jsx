import { Route, Navigate } from "react-router-dom";
import ClientLayout from "../../components/layout/ClientLayout";
import RoleRoute from "../guards/RoleRoute";

// Import Client Pages
import ClientDashboard from "../../pages/client/ClientDashboard";
import FindJobseekers from "../../pages/client/FindJobseekers";
import HiringRequests from "../../pages/client/HiringRequests";
import ClientTransactions from "../../pages/client/ClientTransactions";
import ClientReviews from "../../pages/client/ClientReviews";
import ClientSettings from "../../pages/client/ClientSettings";
import ClientHelp from "../../pages/client/ClientHelp";
import ClientNotifications from "../../pages/client/ClientNotifications";
import JobseekerProfile from "../../pages/client/JobseekerProfile";
import RequestService from "../../pages/client/RequestService";

export default function ClientRoutes() {
  return [
    <Route path="/client" key="client" element={<RoleRoute role="client" />}>
      <Route element={<ClientLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ClientDashboard />} />
        <Route path="search" element={<FindJobseekers />} />
        <Route path="hiring-requests" element={<HiringRequests />} />
        <Route path="transactions" element={<ClientTransactions />} />
        <Route path="reviews" element={<ClientReviews />} />
        <Route path="notifications" element={<ClientNotifications />} />
        <Route path="settings" element={<ClientSettings />} />
        <Route path="help" element={<ClientHelp />} />

        {/* Jobseeker profile + the 3-step request flow */}
        <Route path="jobseekers/:id" element={<JobseekerProfile />} />
        <Route path="requests/new" element={<RequestService />} />
      </Route>
    </Route>
  ];
}