import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getCartCount } from "@/modules/cart/cart";

/** Announcement bar, header and footer around a page. Shared by the store and the customer account area. */
export async function StoreShell({ children, wrapMain = true }: { children: React.ReactNode; wrapMain?: boolean }) {
  const cartCount = await getCartCount();
  return (
    <>
      <AnnouncementBar />
      <Header cartCount={cartCount} />
      {wrapMain ? <main>{children}</main> : children}
      <Footer />
    </>
  );
}
