import { createBrowserRouter, Navigate } from "react-router";
import LoginPage from "./pages/auth/LoginPage";
import AuthLayout from "./pages/auth/AuthLayout";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPassword from "./pages/auth/ForgotPassword";
import VerifyOTPPage from "./pages/auth/VerifyOTPPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import GoogleCallbackPage from "./pages/auth/GoogleCallbackPage";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import ProfilePage from "./pages/ProfilePage";
import ProfileLecturerPage from "./pages/ProfileLecturerPage";
import CartPage from "./pages/CartPage";
import CourseCreationList from "./pages/content/CourseCreationList";
import LecturerDashboard from "./pages/LecturerDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import DashboardNavigator from "./pages/navigator/DashboardNavigator";
import ContentCreationPage from "./pages/content/ContentCreationPage";
import MyCoursesPage from "./pages/content/MyCoursesPage";
import CourseListNavigator from "./pages/navigator/CourseListNavigator";
import { PaymentHistoryPage } from "./pages/payment/PaymentHistoryPage";
import { PaymentStatusPage } from "./pages/payment/PaymentStatusPage";
import CourseContentPage from "./pages/content/CourseContentPage";
import ChatLecturerPage from "./pages/chat/ChatLecturerPage";
import ChatUserPage from "./pages/chat/ChatUserPage";
import ChatNavigator from "./pages/navigator/ChatNavigator";
import LivestreamBrowsePage from "./pages/livestream/LivestreamBrowsePage";
import LivestreamViewerPage from "./pages/livestream/LivestreamViewerPage";
import StartLivestreamPage from "./pages/livestream/StartLivestreamPage";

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
      {
        path: "google/callback",
        element: <GoogleCallbackPage />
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
            path: "profile/:userId",
            element: <ProfilePage />
          },
          {
            path: "lecturer/profile",
            element: <ProfileLecturerPage />
          },
          {
            path: "lecturer/profile/:lecturerId",
            element: <ProfileLecturerPage />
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
          { 
            path: "/lecturer/courses/:id/preview", 
            element: <CourseContentPage previewMode />
          },
          { 
            path: "/courses/:id", 
            element: <CourseContentPage />
          },
          {
            path: "/chat",
            element: <ChatNavigator />
          },
          {
            path: "/student/chat",
            element: <ChatUserPage />
          },
          {
            path: "/lecturer/chat",
            element: <ChatLecturerPage />
          },
          {
            path: "/livestream",
            element: <LivestreamBrowsePage />
          },
          {
            path: "/livestream/:id",
            element: <LivestreamViewerPage />
          },
          {
            path: "/lecturer/livestream",
            element: <StartLivestreamPage />
          },
        ]
      },
    ]
  },
]);

export default router;