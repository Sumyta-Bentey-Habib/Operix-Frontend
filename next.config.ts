import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // Public registration is consolidated on /request-portal-access.
        // Keep /signup as a safe HTTP alias so existing links never 404.
        source: "/signup",
        destination: "/request-portal-access",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
