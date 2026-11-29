export interface PublicUser {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  status: "active" | "inactive" | "archive" | "failure";
  createdAt: Date;
  updatedAt: Date;
}

export default class AuthService {
  /**
   * Maps the Better Auth user record to the fields the API is allowed to
   * expose. Never return the raw record blindly.
   */
  static toPublicUser(user: any): PublicUser {
    return {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      status: user.status ?? "active",
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
