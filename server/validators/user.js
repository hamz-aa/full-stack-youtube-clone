import { z } from "zod";
import { objectId } from "./common.js";

export const videoIdParams = z.object({ videoId: objectId });
