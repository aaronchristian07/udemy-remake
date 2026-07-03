import { createBrowserRouter, Navigate } from "react-router";
import LoginPage from "./pages/LoginPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to={ "/auth/login" } />,
  },
  {
    path: "auth/login",
    element: <LoginPage/>,
  }
]);

export default router;