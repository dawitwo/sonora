/** Static export: deploys to Cloudflare Pages / GitHub Pages / any CDN, free and commercial-friendly. */
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  webpack: (config) => {
    // transformers.js ships optional Node-only deps that must not be bundled for the browser.
    config.resolve.alias = { ...config.resolve.alias, sharp$: false, "onnxruntime-node$": false };
    return config;
  },
};
export default nextConfig;
