import prisma from "@core/config/prisma";
import SettingsService, {
  type AppearanceDTO,
} from "@modules/Settings/services/settings.service";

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

export interface BootstrapDTO {
  user: PublicUser;
  appearance: AppearanceDTO;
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

  /**
   * One round trip for everything the authenticated shell needs on first load.
   * The client previously called `/api/me` and `/api/settings/appearance`
   * separately, which doubled the network latency on every page load.
   */
  static async bootstrap(userId: number): Promise<BootstrapDTO> {
    const [user, appearance] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      SettingsService.getAppearance(userId),
    ]);

    return { user: this.toPublicUser(user), appearance };
  }
}
