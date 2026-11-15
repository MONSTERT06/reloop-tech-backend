/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const configuredBackend = process.env.API_PROXY_TARGET?.trim();
    if (process.env.VERCEL && !configuredBackend) {
      throw new Error("Set API_PROXY_TARGET to the public HTTPS origin of the Laravel backend before deploying ReLoop to Vercel.");
    }
    const backend = (configuredBackend || "http://127.0.0.1:8000").replace(/\/$/, "");
    const backendUrl = new URL(backend);
    if (process.env.VERCEL && (backendUrl.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(backendUrl.hostname))) {
      throw new Error("API_PROXY_TARGET must use a public HTTPS backend on Vercel; localhost only works during local development.");
    }
    if (backendUrl.username || backendUrl.password || backendUrl.search || backendUrl.hash || backendUrl.pathname !== "/") {
      throw new Error("API_PROXY_TARGET must be a backend origin without credentials, a path, query parameters or a fragment.");
    }
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/storage/product-photos/:path*", destination: `${backend}/storage/product-photos/:path*` },
    ];
  },
};

export default nextConfig;
