import { createBrowserRouter, Navigate } from "react-router";
import LoginPage from "./pages/auth/LoginPage";
import AuthLayout from "./pages/auth/AuthLayout";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPassword from "./pages/auth/ForgotPassword";
import VerifyOTPPage from "./pages/auth/VerifyOTPPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import HomePage from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import ProfilePage from "./pages/ProfilePage";
import CartPage from "./pages/CartPage";
import CourseCreationForm from "./pages/CourseCreationForm";
import CourseCreationList from "./pages/CourseCreationList";
import LecturerDashboard from "./pages/LecturerDashboard";
import StudentDashboard from "./pages/StudentDashboard";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/auth/login" replace />,
  },
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        path: "home",
        element: <HomePage />
      },
    ]
  },
  {
    path: "/auth",
    element: <AuthLayout/>,
    children: [
      {
        path: "login",
        element: <LoginPage />
      },
      {
        path: "register",
        element: <RegisterPage />
      },
      {
        path: "verify-otp",
        element: <VerifyOTPPage />
      },
      {
        path: "forgot-password",
        element: <ForgotPassword />
      },
      {
        path: "reset-password/verify-otp",
        element: <VerifyOTPPage />
      },
      {
        path: "reset-password/change",
        element: <ResetPasswordPage />
      },
    ]
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          {
            path: "dashboard",
            element: <Dashboard />
          },
          {
            path: "profile",
            element: <ProfilePage />
          },
          {
            path: "cart",
            element: <CartPage />
          },
          {
            path: "lecturer/courses/new",
            element: <CourseCreationForm />
          },
          {
            path: "lecturer/courses/list",
            element: <CourseCreationList />
          },
          {
            path: "lecturer/dashboard",
            element: <LecturerDashboard />
          },
          {
            path: "student/dashboard",
            element: <StudentDashboard />
          },
        ]
      },
    ]
  },
]);

export default router;