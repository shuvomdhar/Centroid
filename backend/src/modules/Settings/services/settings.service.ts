import prisma from "@core/config/prisma";

export type ThemePreference = "light" | "dark" | "system";

export interface AppearanceDTO {
  theme: ThemePreference;
}

export default class SettingsService {
  static async getAppearance(userId: number): Promise<AppearanceDTO> {
    const settings = await prisma.userSettings.findUnique({
      where: { userId },
      select: { theme: true },
    });

    return { theme: settings?.theme ?? "system" };
  }

  static async updateAppearance(
    userId: number,
    theme: ThemePreference
  ): Promise<AppearanceDTO> {
    const settings = await prisma.userSettings.upsert({
      where: { userId },
      create: { userId, theme },
      update: { theme },
      select: { theme: true },
    });

    return { theme: settings.theme };
  }
}
