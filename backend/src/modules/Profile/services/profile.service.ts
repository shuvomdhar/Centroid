import prisma from "@core/config/prisma";
import AppErrorHandler from "@utils/handlers/appError.handlers";

const profileSelect = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface ProfileDTO {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export default class ProfileService {
  static async getProfile(userId: number): Promise<ProfileDTO> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });

    if (!user) {
      throw new AppErrorHandler("User not found", 404, "USER_NOT_FOUND");
    }

    return user;
  }

  static async updateProfile(
    userId: number,
    input: { name?: string; image?: string | null }
  ): Promise<ProfileDTO> {
    // The acting user comes from the session, never from the request body.
    // Only allow-listed fields are written.
    const data: { name?: string; image?: string | null } = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.image !== undefined) data.image = input.image;

    return prisma.user.update({
      where: { id: userId },
      data,
      select: profileSelect,
    });
  }
}
