import { createBrowserRouter, Navigate } from "react-router";
import LoginPage from "./pages/auth/LoginPage";
import AuthLayout from "./pages/auth/AuthLayout";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPassword from "./pages/auth/ForgotPassword";
import VerifyOTPPage from "./pages/auth/VerifyOTPPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import ProfilePage from "./pages/ProfilePage";
// import CartPage from "./pages/CartPage";
import { CartPage } from "./pages/CartPage1";
import CourseCreationList from "./pages/CourseCreationList";
import LecturerDashboard from "./pages/LecturerDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import DashboardNavigator from "./pages/navigator/DashboardNavigator";
import ContentCreationPage from "./pages/ContentCreationPage";
import MyCoursesPage from "./pages/MyCoursesPage";
import CourseListNavigator from "./pages/navigator/CourseListNavigator";
import { PaymentHistoryPage } from "./pages/PaymentHistoryPage";
import { PaymentStatusPage } from "./pages/PaymentStatusPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/auth/login" replace />,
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
            element: <DashboardNavigator />
          },
          {
            path: "lecturer/dashboard",
            element: <LecturerDashboard />
          },
          {
            path: "student/dashboard",
            element: <StudentDashboard />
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
            path: "/courses/list",
            element: <CourseListNavigator />
          },
          {
            path: "/student/courses/list",
            element: <MyCoursesPage />
          },
          {
            path: "/lecturer/courses/list",
            element: <CourseCreationList />
          },
          {
            path: "/lecturer/courses/:courseID/content",
            element: <ContentCreationPage />
          },
          {
            path: "/payment/history",
            element: <PaymentHistoryPage />
          },
          {
            path: "/payment/status",
            element: <PaymentStatusPage />
          },
        ]
      },
    ]
  },
]);

export default router;