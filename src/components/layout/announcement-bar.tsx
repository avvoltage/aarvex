import { formatPrice } from "@/lib/format";
import { SITE } from "@/constants/site";

export function AnnouncementBar() {
  return (
    <div className="border-b border-border bg-surface px-4 py-2 text-center text-[13px] text-muted">
      Free delivery inside Dhaka on orders over <b className="font-semibold text-accent">{formatPrice(SITE.freeDeliveryOver)}</b>
    </div>
  );
}
