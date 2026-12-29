import { useEffect, useState, type ReactNode } from "react";
import { getCurrentUser } from "../api/users";
import UserLayout from "./UserLayout";
import { PlainLayout } from "./UserLayout";

export default function AnnouncementLayout({ children }: { children: ReactNode }) {
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal).then(() => setIsMember(true)).catch(() => setIsMember(false));
    return () => controller.abort();
  }, []);

  const content = <main className="announcement-page">{children}</main>;
  return isMember ? <UserLayout>{content}</UserLayout> : <PlainLayout>{content}</PlainLayout>;
}
