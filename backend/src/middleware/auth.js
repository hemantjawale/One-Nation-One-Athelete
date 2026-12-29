import jwt from "jsonwebtoken";
export const safeUser = ({ password: _password, authId: _authId, ...user }) => user;
export const isProd = process.env.NODE_ENV === "production";
export const cookieOptions = {
  httpOnly: true,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  maxAge: 7 * 86400000,
};
export function signIn(res, user, secret) {
  const token = jwt.sign({ id: user.id, authId: user.authId }, secret, { expiresIn: "7d" });
  res.cookie("onona", token, cookieOptions);
  return { ...safeUser(user), token };
}
export function authenticate(db, secret) {
  return async (req, res, next) => {
    try {
      let rawToken = req.cookies?.onona;
      if (req.headers?.authorization?.startsWith("Bearer ")) {
        rawToken = req.headers.authorization.slice(7).trim();
      }
      if (req.method === "GET" && /^\/files\/[^/]+\/content$/.test(req.path) && req.query?.token) {
        rawToken = String(req.query.token).trim();
      }
      if (!rawToken) throw Error("No token provided");
      const { id, authId } = jwt.verify(rawToken, secret);
      req.user = await db.get("users", id);
      if (!req.user || req.user.authId !== authId) throw Error("User not found");
      const expectedOwner = req.get("X-Athlete-Id");
      if (expectedOwner && expectedOwner !== encodeURIComponent(req.user.id))
        return res.status(409).json({ error: "Sign in to the original account to sync these sessions." });
      next();
    } catch {
      res.status(401).json({ error: "Please sign in to continue." });
    }
  };
}
