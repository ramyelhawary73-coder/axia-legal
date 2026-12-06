export type PushBinding = {scope: string; deviceId: string; userId: string; organizationId: string; origin: string};
export function sealSubscription(subscription: unknown, binding: PushBinding, key: string): string;
export function endpointHash(subscription: unknown, key: string): string;
