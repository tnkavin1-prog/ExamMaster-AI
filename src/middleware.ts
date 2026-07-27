import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { token } = req.nextauth;
    const path = req.nextUrl.pathname;

    // Admin area requires ADMIN role.
    if (path.startsWith("/admin") && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      // Returning false sends the user to the signIn page (/login).
      authorized: ({ token }) => !!token,
    },
    pages: { signIn: "/login" },
  }
);

// Protect the app shell and admin area. Auth pages and APIs stay public.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/subjects/:path*",
    "/vocabulary/:path*",
    "/quiz/:path*",
    "/revision/:path*",
    "/analytics/:path*",
    "/achievements/:path*",
    "/bookmarks/:path*",
    "/search/:path*",
    "/profile/:path*",
    "/admin/:path*",
  ],
};
