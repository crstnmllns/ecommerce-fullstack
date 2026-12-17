export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export interface LoginResponse {
  token: string;
  user: PublicUser;
}

export interface AuthMeResponse {
  user: PublicUser;
}

export interface CheckoutLine {
  productId: string;
  quantity: number;
}

export interface CheckoutRequest {
  items: CheckoutLine[];
}

export interface CheckoutResponse {
  sessionId: string;
  orderId: string;
}
