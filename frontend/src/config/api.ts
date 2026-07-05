const API_BASE_URL = import.meta.env.VITE_API_URL;

if (!API_BASE_URL) {
    throw new Error("Missing VITE_API_URL env variable")
}

export default API_BASE_URL;