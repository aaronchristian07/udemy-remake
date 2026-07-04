import { createBrowserRouter, Navigate } from "react-router";
import LoginPage from "./pages/auth/LoginPage";
import AuthLayout from "./pages/auth/AuthLayout";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOTPPage from "./pages/auth/VerifyOTPPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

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
  }
]);

export default router;