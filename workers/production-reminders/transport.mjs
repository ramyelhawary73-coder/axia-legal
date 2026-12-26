import { createHash } from "node:crypto";
import { openSubscription, pinnedAgent } from "../../supabase/functions/_shared/axia-production-push.mjs";

export function createCanaryTransport({ key, vapid, sendNotification, agentFactory = pinnedAgent }) {
  return async ({ job, ciphertext, currentCiphertext }) => {
    const subscription = openSubscription(ciphertext, {
      scope: "axia-push-production-v1", deviceId: job.device_id, userId: job.recipient_id,
      organizationId: job.organization_id, origin: "https://axialegal.app",
    }, key);
    const agent = await agentFactory(new URL(subscription.endpoint).hostname);
    try {
      if (await currentCiphertext() !== ciphertext) return false;
      const topic = createHash("sha256").update(JSON.stringify([
        job.device_id, job.record_kind, job.record_id, job.event_at,
      ])).digest("base64url").slice(0, 32);
      const response = await sendNotification(subscription, null, {
        vapidDetails: vapid, TTL: job.record_kind === "test" ? 300 : 90, urgency: "high", topic, timeout: 10000, agent, contentEncoding: "aes128gcm",
      });
      if (response.statusCode < 200 || response.statusCode >= 300) throw new Error("provider_rejected");
      return true;
    } catch {
      // A provider error may include subscription credentials or the response body.
      throw new Error("reminder_transport_failed");
    } finally {
      agent.destroy();
    }
  };
}
