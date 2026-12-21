import { mock } from "bun:test";
import { env } from "node:process";
import * as actualCore from "@mikro-orm/core";
import { initMock } from "./FakeOrm.js";

export const DATABASE_URL = "mysql://login:password@127.0.0.1:3306/scoditest";

env.SCODI_MYSQL_DATABASE_URL = DATABASE_URL;

// biome-ignore lint/complexity/noStaticOnlyClass: must be a constructor, @mikro-orm/sql subclasses MikroORM at import time
class FakeMikroORM {
	static init(
		options: Parameters<typeof initMock>[0],
	): ReturnType<typeof initMock> {
		return initMock(options);
	}
}

mock.module("@mikro-orm/core", () => ({
	...actualCore,
	MikroORM: FakeMikroORM,
}));
