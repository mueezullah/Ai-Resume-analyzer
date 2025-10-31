import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  // below: first is path, and second is file
  route("/auth", "routes/auth.tsx"),
  route("/upload", "routes/upload.tsx"),
] satisfies RouteConfig;
