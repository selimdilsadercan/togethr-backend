import { api } from "encore.dev/api"

export interface HealthCheckResponse {
  status: string
  timestamp: string
  version: string
}

// Health check endpoint
export const health = api(
  { method: "GET", path: "/health", expose: true },
  async (): Promise<HealthCheckResponse> => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "0.0.1"
    }
  }
)

// Readiness check endpoint
export const ready = api(
  { method: "GET", path: "/ready", expose: true },
  async (): Promise<HealthCheckResponse> => {
    // Here you can add checks for database connectivity, external services, etc.
    return {
      status: "ready",
      timestamp: new Date().toISOString(),
      version: "0.0.1"
    }
  }
)
