import { production } from "./production";

production().listen(Number(process.env.PORT ?? 3000), "127.0.0.1");
