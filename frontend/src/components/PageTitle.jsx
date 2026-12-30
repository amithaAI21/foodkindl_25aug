import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const PAGE_TITLES = {
  "/": "Discover Food. Meet People.",
  "/login": "Login",
  "/register": "Create Account",
  "/register/restaurant": "Restaurant Registration",
  "/dashboard": "Dashboard",
  "/food-walk": "Food Walk",
  "/dine-out": "Dine & Connect",
  "/cook-together": "Cook Together",
  "/discover": "Discover",
  "/connect": "Connect",
  "/connect-dashboard": "Connect Dashboard",
  "/ai-kitchen": "AI Kitchen",
  "/investors": "Investors",
  "/community-experiences": "Community Reviews",
  "/profile": "My Profile",
  "/settings": "Settings",
  "/safety": "Safety",
  "/privacy": "Privacy Policy",
  "/terms": "Terms and Conditions",
  "/partners": "Restaurant Partners",
  "/contact": "Contact Us",
  "/careers": "Careers",
  "/forgot-password": "Forgot Password",
  "/reset-password": "Reset Password",
  "/notifications": "Notifications",
  "/calendar": "Calendar",
  "/partner/dashboard": "Restaurant Dashboard",
};

export default function PageTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";

    let title = PAGE_TITLES[path];

    if (!title) {
      if (path.startsWith("/connect/member/")) {
        title = "Member Profile";
      } else if (path.startsWith("/community/post/")) {
        title = "Community Story";
      } else if (path.startsWith("/dine-out/")) {
        title = "Dine Out Details";
      } else {
        title = "Connect Through Food";
      }
    }

    document.title = `${title} — FoodKindl`;
  }, [pathname]);

  return null;
}