import { getGuestToken, getHeaders, getToken } from "./api";

// Keep access to a completed order if refreshing the empty cart rotates its token.
export function rememberGuestOrder(orderId: string | number): void {
  const token = getGuestToken();
  if (!getToken() && token) {
    sessionStorage.setItem(`guest_order_${orderId}`, token);
  }
}

export function getOrderGuestToken(orderId: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`guest_order_${orderId}`) || getGuestToken();
}

export function getOrderHeaders(orderId: string): HeadersInit {
  const headers = new Headers(getHeaders());
  const token = getOrderGuestToken(orderId);
  if (!getToken() && token) headers.set("X-Guest-Token", token);
  return headers;
}
