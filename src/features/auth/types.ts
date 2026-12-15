
/*
 * Authentication types.
 * These fields follow the verified Swagger login contract.
 */

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}
