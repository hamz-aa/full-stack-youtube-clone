import express from "express";
import {
  deleteUser,
  dislike,
  getUser,
  like,
  subscribe,
  unreact,
  unsubscribe,
  update,
  changePassword,
  stats,
} from "../controllers/user.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import { changePasswordBody, updateUserBody } from "../validators/auth.js";
import { videoIdParams } from "../validators/user.js";

const router = express.Router();

router.put(
  "/:id",
  requireAuth,
  validate({ params: idParams, body: updateUserBody }),
  update
);
router.put(
  "/:id/password",
  requireAuth,
  validate({ params: idParams, body: changePasswordBody }),
  changePassword
);
router.delete("/:id", requireAuth, validate({ params: idParams }), deleteUser);
router.get("/stats/:id", validate({ params: idParams }), stats);
router.get("/find/:id", validate({ params: idParams }), getUser);

router.put("/sub/:id", requireAuth, validate({ params: idParams }), subscribe);
router.put(
  "/unsub/:id",
  requireAuth,
  validate({ params: idParams }),
  unsubscribe
);

router.put(
  "/like/:videoId",
  requireAuth,
  validate({ params: videoIdParams }),
  like
);
router.put(
  "/dislike/:videoId",
  requireAuth,
  validate({ params: videoIdParams }),
  dislike
);

router.put(
  "/unreact/:videoId",
  requireAuth,
  validate({ params: videoIdParams }),
  unreact
);

export default router;
