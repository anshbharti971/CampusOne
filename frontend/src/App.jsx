import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import { Forgot, Reset } from './pages/Recovery';
import Dashboard from './pages/Dashboard';
import ResourcePage from './pages/ResourcePage';
import AttendanceMark from './pages/AttendanceMark';
import StudentQuizzes from './pages/StudentQuizzes';
import AIAssistant from './pages/AIAssistant';
import Profile from './pages/Profile';
export default function App() {
  return (<Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/platform-login" element={<Login mode="platform" />} />
    <Route path="/college-login" element={<Login mode="college" />} />
    <Route path="/forgot-password" element={<Forgot />} />
    <Route path="/reset-password/:token" element={<Reset />} />
    <Route path="/app" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
      <Route index element={<Dashboard />} />
      <Route path="r/:key" element={<ResourcePage />} />
      <Route path="attendance-mark" element={<AttendanceMark />} />
      <Route path="quizzes" element={<StudentQuizzes />} />
      <Route path="ai" element={<AIAssistant />} />
      <Route path="profile" element={<Profile />} />
    </Route>
    <Route path="*" element={<Navigate to="/" />} />
  </Routes>);
}