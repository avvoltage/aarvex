import { AccountNav } from "@/components/account/account-nav";
import { StoreShell } from "@/components/layout/store-shell";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreShell wrapMain={false}>
      <AccountNav />
      {children}
    </StoreShell>
  );
}
