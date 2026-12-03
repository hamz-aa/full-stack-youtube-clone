import { z } from "zod";
import { httpUrl } from "./common.js";

const name = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[A-Za-z0-9_.-]+$/,
    "Username may only contain letters, numbers, _ . -"
  );

const email = z.string().trim().toLowerCase().email().max(254);

// bcrypt only uses the first 72 bytes, so cap the length.
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const signupBody = z.object({ name, email, password });

// No password rules on sign in: just require a value.
export const signinBody = z.object({
  name: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(72),
});

export const googleBody = z.object({ idToken: z.string().min(10).max(5000) });

export const updateUserBody = z
  .object({
    name: name.optional(),
    about: z.string().trim().max(500).optional(),
    img: httpUrl.optional(),
    imgKey: z.string().trim().max(200).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(72),
  newPassword: password,
});
