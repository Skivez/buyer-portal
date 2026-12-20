import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/orders/*/invoice": ["./data/demo/invoice-demo.pdf"],
  },
};

export default config;
