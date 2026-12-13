import { STORE } from "@/constants/store-info";
import { daysText, feeText, type DeliveryInfo } from "@/modules/shipping/format";

export interface FaqGroup { title: string; items: { q: string; a: string }[] }

/** FAQ text. Delivery fees and times are filled in from the live delivery settings. */
export function buildFaq(d: DeliveryInfo): FaqGroup[] {
  return [
    {
      title: "Orders",
      items: [
        { q: "How do I place an order?", a: "Add products to your cart, go to checkout, enter your delivery details, choose a payment method and place the order. You get an order number straight away." },
        { q: "Do I need an account?", a: "You can check out as a guest. An account (Google sign-in) lets you track orders, save addresses, keep a wishlist and write reviews." },
        { q: "How can I track my order?", a: "Sign in and open My orders to see the progress: Pending, Confirmed, Processing, Shipped and Delivered. Guests can contact us with their order number." },
        { q: "Can I cancel or change my order?", a: "Orders can be cancelled before they ship. Contact us as soon as possible with your order number. Once an order has shipped it can no longer be cancelled, but you may be able to return it (see Returns)." },
      ],
    },
    {
      title: "Payments",
      items: [
        { q: "Which payment methods do you accept?", a: "Cash on Delivery, and bKash, Nagad and Rocket. Which mobile options appear depends on what is available at checkout. We don’t take card payments online at the moment." },
        { q: "How do I pay with bKash, Nagad or Rocket?", a: "Choose the method at checkout. You’ll see our number and the exact amount. Send the money from your own app, then enter the number you paid from and the transaction ID (TrxID) from the confirmation message." },
        { q: "Why does my order say “awaiting verification”?", a: "We check each mobile payment by hand against our account, so it can take a little while. Your order is held for you meanwhile. We confirm the order once the payment is verified." },
        { q: "My payment was rejected. What now?", a: "Sign in, open My orders, and send the correct number and transaction ID on that order. If you’re not sure what went wrong, contact us with your order number." },
        { q: "I paid the wrong amount or to the wrong number.", a: "Contact us right away with your order number and transaction ID. Please don’t pay again until we’ve replied." },
      ],
    },
    {
      title: "Delivery",
      items: [
        { q: "How much is delivery and how long does it take?", a: `Inside Dhaka: ${feeText(d.inside)}, usually ${daysText(d.inside)}. Outside Dhaka: ${feeText(d.outside)}, usually ${daysText(d.outside)}. You see the delivery charge at checkout before you confirm.` },
        { q: "Do you deliver all over Bangladesh?", a: "Yes. Choose Inside Dhaka or Outside Dhaka at checkout. Delivery times outside Dhaka can vary with your location." },
      ],
    },
    {
      title: "Warranty",
      items: [
        { q: "Do products come with a warranty?", a: "The warranty period is shown on every product page before you buy. Some products have none, and the page says so." },
        { q: "How do I make a warranty claim?", a: "Contact us with your order number and a description of the problem. Keep the product and its packaging until we’ve helped you." },
      ],
    },
    {
      title: "Returns",
      items: [
        { q: "Can I return a product?", a: `Yes. You can request a return within ${STORE.returnWindowDays} days of delivery. Read the Return and Refund Policy for the conditions and how refunds work.` },
        { q: "How do refunds work?", a: `Refunds for mobile payments are sent back to the account you paid from. For Cash on Delivery orders we’ll agree a bKash, Nagad or Rocket number with you. Refunds are made ${STORE.refundTime} after we receive and check the item.` },
      ],
    },
    {
      title: "Stock and compatibility",
      items: [
        { q: "What if a product is out of stock?", a: "Stock levels shown on the site are live. If something is out of stock you can save it to your wishlist and check back, or contact us to ask when it may return." },
        { q: "How do I know if a product works with my device?", a: "Check the specifications on the product page, such as connection type and Bluetooth version. If you’re unsure, contact us with your device model before ordering." },
        { q: "Are your reviews real?", a: "Yes. Only customers who have received a product through a delivered order can review it, and each purchase can be reviewed once." },
      ],
    },
  ];
}
