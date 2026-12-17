import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/store/text-page";

/* Draft wording: TODO(owner) review before launch. */
export const metadata: Metadata = {
  title: "Privacy",
  description: "What KUKO ALMA collects when you order and why.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy">
      <h2>What we collect</h2>
      <ul>
        <li>
          Your name, mobile number, address and, if you give it, your email, to deliver your order.
        </li>
        <li>What you ordered, the amount and how you chose to pay.</li>
        <li>Your email address if you join our newsletter.</li>
        <li>Your message and contact details if you use the contact form.</li>
      </ul>
      <p>We never ask for card details. Your cart is kept in your own browser.</p>
      <h2>Who processes it</h2>
      <p>
        The store runs on Cloudflare, which also checks forms for automated abuse. Order emails are
        sent through Resend. The courier receives what is needed to deliver your parcel.
      </p>
      <p>
        To see or delete your data,{" "}
        <Link href="/contact" className="underline">
          contact us
        </Link>
        .
      </p>
    </TextPage>
  );
}
