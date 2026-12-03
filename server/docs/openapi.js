// OpenAPI 3 description of the Kinora API. Served at /api/docs (Swagger UI)
// and /api/openapi.json. Keep in step with routes/ and validators/.
const id = {
  type: "string",
  pattern: "^[a-f0-9]{24}$",
  example: "665f1c2e9b1d4c0012ab34cd",
};
const idParam = (name = "id", description = "Document id") => ({
  name,
  in: "path",
  required: true,
  description,
  schema: id,
});
const pageParams = [
  {
    name: "page",
    in: "query",
    schema: { type: "integer", minimum: 1, default: 1 },
  },
  {
    name: "limit",
    in: "query",
    schema: { type: "integer", minimum: 1, maximum: 50, default: 20 },
  },
];
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ "application/json": { schema } });
const reactions = {
  description: "Current reactions on the video",
  content: json({
    type: "object",
    properties: {
      likes: { type: "array", items: id },
      dislikes: { type: "array", items: id },
    },
  }),
};
const videoList = {
  description: "A page of videos",
  content: json({ type: "array", items: ref("Video") }),
};
const err = (description) => ({ description, content: json(ref("Error")) });
const secured = [{ bearerAuth: [] }];

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Kinora API",
    version: "1.0.0",
    description:
      "REST API for Kinora, a video sharing platform.\n\n" +
      "**Auth:** `POST /auth/signin` returns a short-lived access token (15 min). Send it as `Authorization: Bearer <token>`. " +
      "A 7-day refresh token lives in an httpOnly cookie scoped to `/api/auth`; call `POST /auth/refresh` to get a new access token.\n\n" +
      "**Errors** share one shape: `{ success: false, status, message, errors? }`. " +
      "Server errors (5xx) also carry `requestId`, matching the `X-Request-Id` response header and the server logs.\n\n" +
      "**Rate limits:** 300 requests/min per client overall, 30 per 15 min on `/auth/*`, 1 counted view per client and video per 10 min.",
    license: { name: "MIT" },
  },
  servers: [{ url: "/api", description: "This server" }],
  tags: [
    { name: "Auth" },
    { name: "Users" },
    { name: "Videos" },
    { name: "Comments" },
  ],
  paths: {
    "/auth/signup": {
      post: {
        tags: ["Auth"],
        summary: "Create an account",
        requestBody: {
          required: true,
          content: json({
            type: "object",
            required: ["name", "email", "password"],
            properties: {
              name: {
                type: "string",
                minLength: 3,
                maxLength: 30,
                pattern: "^[A-Za-z0-9_.-]+$",
              },
              email: { type: "string", format: "email" },
              password: {
                type: "string",
                minLength: 8,
                maxLength: 72,
                description: "At least one letter and one number",
              },
            },
          }),
        },
        responses: {
          201: {
            description: "Created",
            content: json({
              type: "object",
              properties: { user: ref("User") },
            }),
          },
          400: err("Validation failed"),
          409: err("Username or email already taken"),
        },
      },
    },
    "/auth/signin": {
      post: {
        tags: ["Auth"],
        summary: "Sign in with username and password",
        requestBody: {
          required: true,
          content: json({
            type: "object",
            required: ["name", "password"],
            properties: {
              name: { type: "string" },
              password: { type: "string" },
            },
          }),
        },
        responses: {
          200: {
            description: "Signed in; sets the refresh cookie",
            content: json(ref("Session")),
          },
          401: err("Wrong credentials"),
        },
      },
    },
    "/auth/google": {
      post: {
        tags: ["Auth"],
        summary: "Sign in with a Firebase (Google) ID token",
        description:
          "Answers 503 when Firebase Admin is not configured on the server.",
        requestBody: {
          required: true,
          content: json({
            type: "object",
            required: ["idToken"],
            properties: { idToken: { type: "string" } },
          }),
        },
        responses: {
          200: { description: "Signed in", content: json(ref("Session")) },
          401: err("Invalid token or unverified email"),
          503: err("Google sign-in not configured"),
        },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Exchange the refresh cookie for a new access token",
        responses: {
          200: {
            description: "New session; rotates the cookie",
            content: json(ref("Session")),
          },
          401: err("Missing, invalid or revoked refresh token"),
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Sign out and revoke all refresh tokens of the user",
        responses: { 200: { description: "Logged out" } },
      },
    },
    "/users/find/{id}": {
      get: {
        tags: ["Users"],
        summary: "Public profile of a user",
        parameters: [idParam()],
        responses: {
          200: { description: "User", content: json(ref("PublicUser")) },
          404: err("Not found"),
        },
      },
    },
    "/users/{id}": {
      put: {
        tags: ["Users"],
        summary: "Update your own profile",
        security: secured,
        parameters: [idParam()],
        requestBody: {
          required: true,
          content: json({
            type: "object",
            properties: {
              name: { type: "string" },
              img: { type: "string", format: "uri" },
            },
          }),
        },
        responses: {
          200: { description: "Updated user", content: json(ref("User")) },
          403: err("Not your account"),
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Delete your own account, videos and comments",
        security: secured,
        parameters: [idParam()],
        responses: {
          200: { description: "Deleted" },
          403: err("Not your account"),
        },
      },
    },
    "/users/sub/{id}": {
      put: {
        tags: ["Users"],
        summary: "Subscribe to a channel",
        security: secured,
        parameters: [idParam("id", "Channel (user) id")],
        responses: {
          200: { description: "Subscribed" },
          400: err("Cannot subscribe to yourself"),
          404: err("Not found"),
        },
      },
    },
    "/users/unsub/{id}": {
      put: {
        tags: ["Users"],
        summary: "Unsubscribe from a channel",
        security: secured,
        parameters: [idParam("id", "Channel (user) id")],
        responses: { 200: { description: "Unsubscribed" } },
      },
    },
    "/users/like/{videoId}": {
      put: {
        tags: ["Users"],
        summary: "Like a video",
        security: secured,
        parameters: [idParam("videoId", "Video id")],
        responses: {
          200: reactions,
          404: err("Not found"),
        },
      },
    },
    "/users/dislike/{videoId}": {
      put: {
        tags: ["Users"],
        summary: "Dislike a video",
        security: secured,
        parameters: [idParam("videoId", "Video id")],
        responses: {
          200: reactions,
        },
      },
    },
    "/users/unreact/{videoId}": {
      put: {
        tags: ["Users"],
        summary: "Remove your like or dislike",
        security: secured,
        parameters: [idParam("videoId", "Video id")],
        responses: {
          200: reactions,
        },
      },
    },
    "/videos": {
      post: {
        tags: ["Videos"],
        summary:
          "Publish a video (media is hosted elsewhere, e.g. Firebase Storage)",
        security: secured,
        requestBody: { required: true, content: json(ref("VideoInput")) },
        responses: {
          201: { description: "Created", content: json(ref("Video")) },
          400: err("Validation failed"),
          401: err("Not signed in"),
        },
      },
    },
    "/videos/{id}": {
      put: {
        tags: ["Videos"],
        summary: "Update your video",
        security: secured,
        parameters: [idParam()],
        requestBody: { required: true, content: json(ref("VideoInput")) },
        responses: {
          200: { description: "Updated", content: json(ref("Video")) },
          403: err("Not your video"),
          404: err("Not found"),
        },
      },
      delete: {
        tags: ["Videos"],
        summary: "Delete your video and its comments",
        security: secured,
        parameters: [idParam()],
        responses: {
          200: { description: "Deleted" },
          403: err("Not your video"),
          404: err("Not found"),
        },
      },
    },
    "/videos/find/{id}": {
      get: {
        tags: ["Videos"],
        summary: "Get one video",
        parameters: [idParam()],
        responses: {
          200: { description: "Video", content: json(ref("Video")) },
          404: err("Not found"),
        },
      },
    },
    "/videos/view/{id}": {
      put: {
        tags: ["Videos"],
        summary:
          "Count a view (limited to one per client and video per 10 minutes)",
        parameters: [idParam()],
        responses: {
          200: {
            description: "New view count",
            content: json({
              type: "object",
              properties: { views: { type: "integer" } },
            }),
          },
          429: err("Already counted recently"),
        },
      },
    },
    "/videos/trend": {
      get: {
        tags: ["Videos"],
        summary: "Most viewed videos",
        parameters: pageParams,
        responses: { 200: videoList },
      },
    },
    "/videos/latest": {
      get: {
        tags: ["Videos"],
        summary: "Newest videos",
        parameters: pageParams,
        responses: { 200: videoList },
      },
    },
    "/videos/random": {
      get: {
        tags: ["Videos"],
        summary: "Random videos",
        parameters: pageParams,
        responses: { 200: videoList },
      },
    },
    "/videos/sub": {
      get: {
        tags: ["Videos"],
        summary: "Newest videos from channels you subscribe to",
        security: secured,
        parameters: pageParams,
        responses: { 200: videoList, 401: err("Not signed in") },
      },
    },
    "/videos/tags": {
      get: {
        tags: ["Videos"],
        summary: "Videos matching any of the tags, most viewed first",
        parameters: [
          {
            name: "tags",
            in: "query",
            required: true,
            description: "Comma-separated tags",
            schema: { type: "string", example: "music,film" },
          },
          ...pageParams,
        ],
        responses: { 200: videoList },
      },
    },
    "/videos/search": {
      get: {
        tags: ["Videos"],
        summary: "Search titles (case-insensitive substring), newest first",
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
          ...pageParams,
        ],
        responses: { 200: videoList },
      },
    },
    "/comments": {
      post: {
        tags: ["Comments"],
        summary: "Comment on a video",
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: "object",
            required: ["videoId", "desc"],
            properties: {
              videoId: id,
              desc: { type: "string", maxLength: 1000 },
            },
          }),
        },
        responses: {
          201: { description: "Created", content: json(ref("Comment")) },
          404: err("Video not found"),
        },
      },
    },
    "/comments/{videoId}": {
      get: {
        tags: ["Comments"],
        summary: "Comments of a video, newest first",
        parameters: [idParam("videoId", "Video id"), ...pageParams],
        responses: {
          200: {
            description: "A page of comments",
            content: json({ type: "array", items: ref("Comment") }),
          },
        },
      },
    },
    "/comments/{id}": {
      delete: {
        tags: ["Comments"],
        summary: "Delete a comment (its author or the video owner)",
        security: secured,
        parameters: [idParam()],
        responses: {
          200: { description: "Deleted" },
          403: err("Not allowed"),
          404: err("Not found"),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          status: { type: "integer", example: 400 },
          message: { type: "string" },
          errors: { type: "array", items: { type: "object" } },
          requestId: { type: "string", description: "Only on 5xx" },
        },
      },
      User: {
        type: "object",
        properties: {
          _id: id,
          name: { type: "string" },
          email: { type: "string", format: "email" },
          img: { type: "string" },
          subscribers: { type: "integer" },
          subscribedUsers: { type: "array", items: id },
          fromGoogle: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      PublicUser: {
        type: "object",
        properties: {
          _id: id,
          name: { type: "string" },
          img: { type: "string" },
          subscribers: { type: "integer" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      Session: {
        type: "object",
        properties: { user: ref("User"), accessToken: { type: "string" } },
      },
      VideoInput: {
        type: "object",
        required: ["title", "description", "imgUrl", "videoUrl"],
        properties: {
          title: { type: "string", maxLength: 150 },
          description: { type: "string", maxLength: 5000 },
          imgUrl: {
            type: "string",
            format: "uri",
            description: "Thumbnail URL",
          },
          videoUrl: { type: "string", format: "uri" },
          duration: { type: "number", description: "Seconds" },
          tags: { type: "array", items: { type: "string" } },
        },
      },
      Video: {
        type: "object",
        properties: {
          _id: id,
          userId: id,
          title: { type: "string" },
          description: { type: "string" },
          imgUrl: { type: "string" },
          videoUrl: { type: "string" },
          duration: { type: "number" },
          views: { type: "integer" },
          tags: { type: "array", items: { type: "string" } },
          likes: { type: "array", items: id },
          dislikes: { type: "array", items: id },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Comment: {
        type: "object",
        properties: {
          _id: id,
          userId: id,
          videoId: id,
          desc: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
    },
  },
};
