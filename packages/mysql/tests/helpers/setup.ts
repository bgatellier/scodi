import { env } from "node:process";
import { vi } from "vitest";

export const DATABASE_URL = "mysql://login:password@127.0.0.1:3306/scoditest";
env.SCODI_MYSQL_DATABASE_URL = DATABASE_URL;

vi.mock("@mikro-orm/core", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mikro-orm/core")>();
	const { initMock } = await import("./FakeOrm.js");

	// biome-ignore lint/complexity/noStaticOnlyClass: must be a constructor, @mikro-orm/sql subclasses MikroORM at import time
	class FakeMikroORM {
		static init(
			options: Parameters<typeof initMock>[0],
		): ReturnType<typeof initMock> {
			return initMock(options);
		}
	}

	return { ...actual, MikroORM: FakeMikroORM };
});
