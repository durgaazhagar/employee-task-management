import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import EmployeeManagement from "./pages/owner/EmployeeManagement";
import TaskManagement from "./pages/owner/TaskManagement";
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import MyTasks from "./pages/employee/MyTasks";
import PlaceholderPage from "./components/PlaceholderPage";
import ProfilePage from "./pages/ProfilePage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />

          {/* Owner — guarded, OWNER role only */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute allowedRoles={["OWNER"]}>
                <DashboardLayout role="OWNER" title="Owner Dashboard" />
              </ProtectedRoute>
            }
          >
            <Route index element={<OwnerDashboard />} />
            <Route path="employees" element={<EmployeeManagement />} />
            <Route path="tasks" element={<TaskManagement />} />
            <Route path="leaves" element={<PlaceholderPage title="Leave requests" />} />
            <Route
              path="reassignments"
              element={<PlaceholderPage title="Task reassignment" />}
            />
            <Route
              path="notifications"
              element={<PlaceholderPage title="Notifications" />}
            />
            <Route path="reports" element={<PlaceholderPage title="Reports" />} />
          </Route>

          {/* Employee — guarded, EMPLOYEE role only */}
          <Route
            path="/employee"
            element={
              <ProtectedRoute allowedRoles={["EMPLOYEE"]}>
                <DashboardLayout role="EMPLOYEE" title="My Dashboard" />
              </ProtectedRoute>
            }
          >
            <Route index element={<EmployeeDashboard />} />
            <Route path="tasks" element={<MyTasks />} />
            <Route path="leaves" element={<PlaceholderPage title="Leave" />} />
            <Route
              path="notifications"
              element={<PlaceholderPage title="Notifications" />}
            />
          </Route>

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
