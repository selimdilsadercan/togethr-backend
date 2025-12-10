import { describe, it, expect } from "vitest"
import { health, ready } from "./healthcheck"

describe("Healthcheck Service", () => {
  describe("health endpoint", () => {
    it("should return ok status", async () => {
      const response = await health()
      
      expect(response.status).toBe("ok")
      expect(response.version).toBe("0.0.1")
      expect(response.timestamp).toBeDefined()
    })

    it("should return valid ISO timestamp", async () => {
      const response = await health()
      
      const timestamp = new Date(response.timestamp)
      expect(timestamp).toBeInstanceOf(Date)
      expect(timestamp.toISOString()).toBe(response.timestamp)
    })
  })

  describe("ready endpoint", () => {
    it("should return ready status", async () => {
      const response = await ready()
      
      expect(response.status).toBe("ready")
      expect(response.version).toBe("0.0.1")
      expect(response.timestamp).toBeDefined()
    })

    it("should return current timestamp", async () => {
      const before = new Date()
      const response = await ready()
      const after = new Date()
      
      const responseTime = new Date(response.timestamp)
      expect(responseTime.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(responseTime.getTime()).toBeLessThanOrEqual(after.getTime())
    })
  })
})
