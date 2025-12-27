// Config for base path
// This should match the base path in vite.config.ts
export const BASE_URL = import.meta.env.BASE_URL;

// List of CDN URLs for failover (Prioritized for domestic access)
export const CDN_LIST = [
  "https://npm.elemecdn.com/jarvis-models@1.0.0",      // 饿了么 (Alibaba/CNPM official mirror) - Recommended for China
  "https://unpkg.zhimg.com/jarvis-models@1.0.0",      // 知乎 (Very fast in China)
  "https://fastly.jsdelivr.net/npm/jarvis-models@1.0.0", // jsDelivr Fastly node
  "https://cdn.jsdelivr.net/npm/jarvis-models@1.0.0", // jsDelivr
  "https://unpkg.com/jarvis-models@1.0.0"             // Official unpkg (Global)
];

// Helper to get full asset path
export const getAssetPath = (path: string) => {
  // Remove leading slash if present to avoid double slashes
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${BASE_URL}${cleanPath}`;
};

// Helper to construct model URL from a specific base
export const getModelUrl = (baseUrl: string, filename: string) => {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanFile = filename.startsWith('/') ? filename.slice(1) : filename;
  return `${cleanBase}/${cleanFile}`;
};
